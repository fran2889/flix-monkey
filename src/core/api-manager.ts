/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import type { ApiClient } from './api/base-api-client';
import type { CacheEntry, CacheStore } from './cache/index';
import { CLIENT_BACKOFF_DURATION } from './constants';
import type { DisabledClientsManager } from './disabled-clients';
import type { Logger } from './logger';
import { Title } from './title';
import { FlixMonkeyError } from './utils/index';

/**
 * Manages API clients, caching, and coordinates fetching rating data.
 */
export class ApiClientManager {
    readonly #cache: CacheStore;
    readonly #client: ApiClient;
    readonly #disabledManager: DisabledClientsManager;
    readonly #logger: Logger;
    readonly #operations = new Map<string, Promise<Title>>();

    constructor(logger: Logger, cache: CacheStore, disabledManager: DisabledClientsManager, client: ApiClient) {
        this.#cache = cache;
        this.#disabledManager = disabledManager;
        this.#client = client;
        this.#logger = logger;
    }

    /**
     * Resolves rating data from cache or the configured client. Failed lookups return a
     * not-found Title. HTTP 401 and 403 responses disable that client; HTTP 429 applies a
     * short backoff without clearing the queue; other 4xx responses keep the client healthy.
     * Concurrent calls for the same display title share one cache-read, fetch, and cache-write
     * operation, including any refresh queued for that title.
     *
     * @param displayTitle - Title to look up
     * @returns Promise resolving to the Title object
     */
    async getData(displayTitle: string): Promise<Title> {
        const operation = this.#operations.get(displayTitle);
        if (operation) return operation;
        return this.#track(displayTitle, this.#resolve(displayTitle));
    }

    /**
     * Fetches fresh rating data for a title, replacing cached data. When an operation is
     * already in flight for the title, the refresh waits for it to settle, evicts the
     * cached entry, then fetches once.
     *
     * @param displayTitle - Title to refresh
     * @returns Promise resolving to the fresh Title object
     */
    async refreshData(displayTitle: string): Promise<Title> {
        const operation = this.#operations.get(displayTitle);
        if (!operation) return this.#track(displayTitle, this.#refresh(displayTitle));
        const settled = operation.then(
            () => undefined,
            () => undefined
        );
        return this.#track(
            displayTitle,
            settled.then(async () => this.#refresh(displayTitle))
        );
    }

    async #track(displayTitle: string, promise: Promise<Title>): Promise<Title> {
        const tracked = promise.finally(() => {
            if (this.#operations.get(displayTitle) === tracked) this.#operations.delete(displayTitle);
        });
        this.#operations.set(displayTitle, tracked);
        return tracked;
    }

    async #resolve(displayTitle: string): Promise<Title> {
        const source: string = this.#client.source;
        const entry: CacheEntry | undefined = await this.#cache.read(displayTitle);

        if (entry && !entry.isExpired) {
            const titleObj: Title = entry.getTitle();
            if (titleObj.hasRating || titleObj.source === source) {
                this.#logger.debug(`Cache hit for "${displayTitle}" from ${titleObj.source}`);
                return titleObj;
            }
        }

        if (entry?.imdbId) {
            this.#logger.debug(`Using cached IMDb ID ${entry.imdbId} for "${displayTitle}"`);
            return this.#fetch(displayTitle, entry.imdbId);
        }

        return this.#fetch(displayTitle);
    }

    async #refresh(displayTitle: string): Promise<Title> {
        await this.#cache.delete(displayTitle);
        return this.#fetch(displayTitle);
    }

    async #fetch(displayTitle: string, imdbId?: string): Promise<Title> {
        const status = await this.#client.getStatus();
        if (!status.healthy) {
            return Title.notFound(displayTitle, this.#client.source);
        }

        try {
            const data: Title | undefined = await this.#client.fetch(displayTitle, imdbId);
            if (!data) {
                const notFound: Title = Title.notFound(displayTitle, this.#client.source);
                await this.#cache.write(displayTitle, notFound);
                return notFound;
            }
            await this.#cache.write(displayTitle, data);
            this.#logger.debug(`Successfully retrieved ratings for "${displayTitle}" from ${data.source}`);
            return data;
        } catch (err: unknown) {
            await this.#handleError(displayTitle, err);
            return Title.notFound(displayTitle, this.#client.source);
        }
    }

    async #handleError(displayTitle: string, error: unknown): Promise<void> {
        const { message, url, status, body, retryAfter } = getErrorDetails(error);
        const isHttpError = isHttpErrorStatus(status);
        if (isHttpError) {
            if (status === 401 || status === 403) {
                await this.#client.disable();
            } else if (status === 429) {
                await this.#backoff(retryAfter);
            }
        }
        this.#logger[isHttpError ? 'error' : 'warn'](`Failed to fetch ratings for "${displayTitle}": ${message}`, {
            url,
            status,
            body,
        });
    }

    async #backoff(retryAfter: string | undefined): Promise<void> {
        const durationMs = parseRetryAfter(retryAfter) ?? CLIENT_BACKOFF_DURATION;
        await this.#disabledManager.disable(this.#client.source, durationMs);
    }

    get disabledManager(): DisabledClientsManager {
        return this.#disabledManager;
    }
}

function getErrorDetails(error: unknown): {
    message: string;
    url: string | undefined;
    status: number | undefined;
    body: string | undefined;
    retryAfter: string | undefined;
} {
    const flixError = error instanceof FlixMonkeyError ? error : undefined;
    return {
        message: error instanceof Error ? error.message : '',
        url: redactUrl(flixError?.url),
        status: flixError?.status,
        body: flixError?.body,
        retryAfter: flixError?.retryAfter,
    };
}

function redactUrl(url: string | undefined): string | undefined {
    if (url === undefined) return undefined;
    const queryIndex = url.search(/[?#]/);
    return queryIndex === -1 ? url : url.slice(0, queryIndex);
}

function isHttpErrorStatus(status: number | undefined): boolean {
    return status !== undefined && Number.isInteger(status) && status >= 400;
}

function parseRetryAfter(value: string | undefined): number | undefined {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    if (trimmed === '') return undefined;
    if (/^\d+$/.test(trimmed)) {
        const seconds = Number(trimmed);
        return Number.isFinite(seconds) ? seconds * 1000 : undefined;
    }
    if (!/[a-z]/i.test(trimmed)) return undefined;
    const timestamp = Date.parse(trimmed);
    if (Number.isNaN(timestamp)) return undefined;
    return Math.max(0, timestamp - Date.now());
}
