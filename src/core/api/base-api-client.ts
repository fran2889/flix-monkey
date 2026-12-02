/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import type { PlatformAdapter } from '../../platform/adapter';
import type { ClientStatus } from '../../types/api';
import type { ConfigManager } from '../config/config-manager';
import { type ApiSourceType, CLIENT_DISABLE_DURATION } from '../constants';
import type { DisabledClientsManager } from '../disabled-clients';
import type { IdOverrideManager } from '../id-override-manager';
import type { Logger } from '../logger';
import { ParseError } from '../parse-utils';
import { PROVIDER_RATE_LIMITS } from '../rate-limits';
import { RequestQueue } from '../request-queue';
import { Title } from '../title';

/**
 * Dependencies shared by every API client.
 */
export interface ApiClientDeps {
    adapter: PlatformAdapter;
    config: ConfigManager;
    disabledManager: DisabledClientsManager;
    logger: Logger;
    overrideManager: IdOverrideManager;
}

/**
 * API client operations required by consumers such as ApiClientManager.
 */
export interface ApiClient {
    readonly source: ApiSourceType;

    /**
     * Reports whether this client can be selected for requests.
     *
     * @returns Health result used for provider selection.
     */
    getStatus(): Promise<ClientStatus>;

    /**
     * Fetches a hydrated title through the search then details pipeline.
     *
     * Callers must gate through `getStatus` before invoking: the client performs
     * no disabled check, so an ungated call proceeds even while the provider is
     * disabled. A supplied IMDb ID or a stored ID override skips the search step.
     *
     * @param displayTitle - Title as shown by the streaming service.
     * @param imdbId - Optional IMDb ID that skips search.
     * @returns Hydrated title, or undefined when no match is found.
     */
    fetch(displayTitle: string, imdbId?: string): Promise<Title | undefined>;

    /**
     * Disables this client for the cooldown defined by `CLIENT_DISABLE_DURATION`.
     *
     * @returns Promise that resolves when the client is disabled.
     */
    disable(): Promise<void>;
}

/**
 * Abstract base class for API clients.
 *
 * Implements the template-method pattern: fetch orchestrates the
 * lookup by calling search (find a candidate) then getDetails
 * (hydrate ratings). Subclasses override those two methods for each provider.
 */
export abstract class BaseApiClient implements ApiClient {
    readonly #queue: RequestQueue;
    readonly #source: ApiSourceType;
    readonly #disabledManager: DisabledClientsManager;
    readonly #adapter: PlatformAdapter;
    readonly #config: ConfigManager;
    readonly #logger: Logger;
    readonly #overrideManager: IdOverrideManager;

    constructor(deps: ApiClientDeps, source: ApiSourceType, queue?: RequestQueue) {
        const { minIntervalMs, syncKey } = PROVIDER_RATE_LIMITS[source];
        this.#adapter = deps.adapter;
        this.#config = deps.config;
        this.#disabledManager = deps.disabledManager;
        this.#logger = deps.logger;
        this.#overrideManager = deps.overrideManager;
        this.#queue = queue ?? new RequestQueue(deps.adapter, deps.logger, minIntervalMs, syncKey);
        this.#source = source;
    }

    /**
     * Applies the ID override short circuit around the search then details
     * pipeline described by `ApiClient.fetch`.
     *
     * This client performs no disabled check of its own. Callers must gate
     * through `getStatus` first.
     *
     * @param displayTitle - Title as shown by the streaming service.
     * @param imdbId - Optional IMDb ID that skips search.
     * @returns Hydrated title, or undefined when no match is found.
     */
    async fetch(displayTitle: string, imdbId?: string): Promise<Title | undefined> {
        const overrideId = await this.#overrideManager.getImdbId(displayTitle);
        if (overrideId) {
            this.#logger.debug(`Using override IMDb ID ${overrideId} for "${displayTitle}"`);
        }

        const resolvedId = overrideId ?? imdbId;
        if (resolvedId) {
            const minimalTitle = new Title({ displayTitle, imdbId: resolvedId });
            const detailedTitle = await this.getDetails(minimalTitle);
            if (detailedTitle) {
                return detailedTitle.withSource(this.#source);
            }
            return overrideId ? minimalTitle.withSource(this.#source) : undefined;
        }

        const searchTitle = await this.search(displayTitle);
        if (!searchTitle) return undefined;
        if (!searchTitle.imdbId) return searchTitle.withSource(this.#source);
        const detailedTitle = await this.getDetails(searchTitle);
        if (!detailedTitle) return undefined;
        return detailedTitle.withSource(this.#source);
    }

    async getStatus(): Promise<ClientStatus> {
        if (await this.#isDisabled()) {
            return { healthy: false, reason: 'Temporarily disabled due to errors' };
        }
        return { healthy: true };
    }

    async #isDisabled(): Promise<boolean> {
        return this.#disabledManager.isDisabled(this.#source);
    }

    /**
     * Purges queued requests and logs a warning before the cooldown starts.
     *
     * @returns Promise that resolves when the client is disabled.
     * @note Requests still waiting in this client's queue are removed. An HTTP request already
     *   executing at the network level cannot be aborted and may still resolve after disable().
     */
    async disable(): Promise<void> {
        const count = this.#queue.clear();
        await this.#disabledManager.disable(this.#source, CLIENT_DISABLE_DURATION);
        this.#logger.warn(
            `${this.source} disabled for ${CLIENT_DISABLE_DURATION / 60000} min, purging ${count} queued request${count !== 1 ? 's' : ''}`
        );
    }

    /**
     * Fetches through the rate-limited queue and parses the raw response body.
     *
     * When the parser throws `ParseError`, the response is malformed: one warning
     * is logged and `undefined` is returned. Any other error type propagates to
     * the caller so a bug is not silently swallowed.
     *
     * @param url - Request URL.
     * @param priority - Higher values are processed first.
     * @param parse - Synchronous parser that turns the raw body into the response type.
     * @param label - Human-readable request label for the malformed warning.
     * @returns The parsed response, or undefined when parsing fails with ParseError.
     */
    async fetchParsed<T>(
        url: string,
        priority: number,
        parse: (raw: unknown) => T,
        label: string
    ): Promise<T | undefined> {
        const raw = await this.#queuedFetch(url, priority);
        try {
            return parse(raw);
        } catch (error: unknown) {
            if (!(error instanceof ParseError)) throw error;
            this.logger.warn(`Malformed ${label}`, { response: raw, error: error.message });
            return undefined;
        }
    }

    async #queuedFetch(url: string, priority: number): Promise<unknown> {
        return this.#queue.enqueue(url, priority, async (requestUrl: string) => this.#adapter.httpFetch(requestUrl));
    }

    /**
     * Searches the API for a title matching the streaming-service display name.
     * Subclasses must override this method.
     *
     * @param _displayTitle - Title to search for.
     * @returns A Title with available metadata from search results, or undefined.
     */
    abstract search(_displayTitle: string): Promise<Title | undefined>;

    /**
     * Fetches ratings and additional details for a title returned by search().
     * Subclasses must override this method.
     *
     * Implementations take identity fields from the details response when it
     * carries them. A provider that cannot look up details without an IMDb ID,
     * or that reports the ID as unknown, returns undefined; callers treat that
     * as no match. Other request failures propagate to the caller, which decides
     * whether to disable the provider. OMDb may return the search title
     * unchanged when it already has full details.
     *
     * @param _searchTitle - Title returned by search().
     * @returns A Title with ratings and details populated, or undefined.
     */
    abstract getDetails(_searchTitle: Title): Promise<Title | undefined>;

    get source(): ApiSourceType {
        return this.#source;
    }

    get config(): ConfigManager {
        return this.#config;
    }

    get logger(): Logger {
        return this.#logger;
    }
}
