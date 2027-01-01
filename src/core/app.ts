/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import type { PlatformAdapter } from '../platform/adapter';
import type { BaseApiClient } from './api/base-api-client';
import { AgregarrApiClient, type ApiClientDeps, OmdbApiClient, XmdbApiClient } from './api/index';
import { ApiClientManager, type ApiClientManager as ApiClientManagerType } from './api-manager';
import { CacheManager, type CacheManager as CacheManagerType } from './cache/index';
import { ConfigManager } from './config/index';
import { ApiSource, type ApiSourceType, DECORATION_DEBOUNCE_MS, LOOKUP_TIMEOUT_MS } from './constants';
import { DisabledClientsManager, type DisabledClientsManager as DisabledClientsManagerType } from './disabled-clients';
import {
    FadeManager,
    type FadeManager as FadeManagerType,
    type FadeOverrideState,
    nextFadeState,
} from './fade-manager';
import { IdOverrideManager, type IdOverrideManager as IdOverrideManagerType } from './id-override-manager';
import { Logger } from './logger';
import { OverlayRenderer, type OverlayRenderer as OverlayRendererType } from './overlay';
import { isValidImdbId } from './parse-utils';
import { ServiceRegistry } from './services/index';
import { SurfaceManager } from './surfaces/index';
import { Title } from './title';
import { applyFadeToggleState } from './ui/overlay-elements';
import { debounce, runIdle, slugify } from './utils/index';

type HistoryMethod = (data: unknown, unused: string, url?: string | URL | null) => void;
type DecorationIntent = 'get' | 'refresh';

interface DecorationTarget {
    container: HTMLElement;
    fadeable: boolean;
    showFadeToggle: boolean;
}

interface ContainerMetadata {
    fadeable: boolean;
    showFadeToggle: boolean;
}

/**
 * Dependencies required by FlixMonkeyApp.
 */
export interface AppDeps {
    api: ApiClientManagerType;
    cache: CacheManagerType;
    fadeManager: FadeManagerType;
    logger: Logger;
    overrideManager: IdOverrideManagerType;
    renderer: OverlayRendererType;
    surfaces: SurfaceManager;
}

/** Main application class coordinating rating overlay functionality. */
export class FlixMonkeyApp {
    readonly #api: ApiClientManagerType;
    readonly #cache: CacheManagerType;
    readonly #renderer: OverlayRendererType;
    readonly #surfaces: SurfaceManager;
    readonly #logger: Logger;
    readonly #pendingRoots = new Set<Element | Document>();
    readonly #debouncedDecorate: () => void;
    #observer: MutationObserver | undefined;
    #initialised = false;
    #boundDisconnect: (() => void) | undefined;
    #navigationPatched = false;
    #originalPushState: HistoryMethod | undefined;
    #originalReplaceState: HistoryMethod | undefined;
    #popstateHandler: (() => void) | undefined;
    readonly #fadeManager: FadeManagerType;
    readonly #overrideManager: IdOverrideManagerType;
    readonly #containerMetadata = new WeakMap<HTMLElement, ContainerMetadata>();

    constructor(deps: AppDeps) {
        this.#api = deps.api;
        this.#cache = deps.cache;
        this.#fadeManager = deps.fadeManager;
        this.#logger = deps.logger;
        this.#overrideManager = deps.overrideManager;
        this.#renderer = deps.renderer;
        this.#surfaces = deps.surfaces;
        this.#debouncedDecorate = debounce(() => {
            const roots = this.#pendingRoots.size > 0 ? [...this.#pendingRoots] : [document];
            this.#pendingRoots.clear();
            runIdle(() => roots.forEach(root => this.#decorateRoot(root)));
        }, DECORATION_DEBOUNCE_MS);
    }

    /** Bootstraps styling, navigation observers, initial decoration, and teardown wiring. */
    init(): void {
        // Never reset: a second init must fail, not stack observers and listeners.
        if (this.#initialised) throw new Error('FlixMonkeyApp already initialised');
        this.#initialised = true;
        this.#renderer.injectStyles();
        this.#initNavigationObservers();
        this.#decorateRoot(document);
        this.#boundDisconnect = (): void => this.#disconnect();
        window.addEventListener('beforeunload', this.#boundDisconnect);
    }

    #initNavigationObservers(): void {
        if (this.#navigationPatched) return;
        this.#navigationPatched = true;

        this.#originalPushState = history.pushState;
        this.#originalReplaceState = history.replaceState;

        history.pushState = (data: unknown, unused: string, url?: string | URL | null): void => {
            this.#originalPushState?.call(history, data, unused, url);
            this.#debouncedDecorate();
        };
        history.replaceState = (data: unknown, unused: string, url?: string | URL | null): void => {
            this.#originalReplaceState?.call(history, data, unused, url);
            this.#debouncedDecorate();
        };

        this.#popstateHandler = (): void => this.#debouncedDecorate();
        window.addEventListener('popstate', this.#popstateHandler);

        this.#observer = new MutationObserver(mutations => this.#handleMutations(mutations));
        this.#observer.observe(document.body, { childList: true, subtree: true });
    }

    #handleMutations(mutations: MutationRecord[]): void {
        try {
            let hasElements = false;
            for (const mutation of mutations) {
                if (this.#collectPendingRoot(mutation)) hasElements = true;
            }
            if (hasElements) this.#debouncedDecorate();
        } catch (err) {
            this.#logger.error('Mutation observer error', err);
        }
    }

    #collectPendingRoot(mutation: MutationRecord): boolean {
        for (const node of mutation.addedNodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;
            if (mutation.target instanceof Element) this.#pendingRoots.add(mutation.target);
            return true;
        }
        return false;
    }

    #decorateRoot(root: Element | Document): void {
        const groups = new Map<string, DecorationTarget[]>();
        for (const surface of this.#surfaces.discover(root)) {
            const { container, title, fadeable, showFadeToggle } = surface;
            if (this.#renderer.hasOverlay(container) || this.#renderer.isLoading(container)) continue;
            const targets = groups.get(title) ?? [];
            targets.push({ container, fadeable, showFadeToggle });
            groups.set(title, targets);
        }
        groups.forEach((targets, displayTitle) => {
            this.#decorateTargets(displayTitle, targets, 'get').catch(err =>
                this.#logger.error(`Failed to decorate "${displayTitle}"`, err)
            );
        });
    }

    async #decorateTargets(displayTitle: string, targets: DecorationTarget[], intent: DecorationIntent): Promise<void> {
        const dedupKey = slugify(displayTitle);
        const errors: unknown[] = [];
        const preparedTargets = this.#prepareTargets(displayTitle, targets, errors);
        if (preparedTargets.length === 0 && errors.length > 0) throw errors[0];

        const request = intent === 'refresh' ? this.#api.refreshData(displayTitle) : undefined;
        // Attach a handler now so an early refresh rejection is not reported unhandled
        // while the loading overlay paint yield is pending.
        if (request) void request.catch(() => undefined);

        /*
         * Yield to the event loop so the browser can paint the loading overlay
         * before executing potentially synchronous microtasks. GM storage APIs
         * (like GM_getValue) can be synchronously blocking in some userscript managers,
         * which is the reason for the explicit yield before ordinary cache reads.
         * An explicit refresh starts before the yield so its eviction is immediate.
         */
        await new Promise(resolve => setTimeout(resolve, 0));

        const fadeOverrides = await Promise.all(
            preparedTargets.map(async target =>
                target.fadeable || target.showFadeToggle
                    ? this.#fadeManager.getOverride(dedupKey)
                    : Promise.resolve(undefined)
            )
        );
        const resolved = await this.#resolveTargets(displayTitle, intent, request ?? this.#api.getData(displayTitle));
        this.#renderTargets({
            data: resolved.data,
            dedupKey,
            errors,
            fadeOverrides,
            targets: preparedTargets,
        });
        if (errors.length > 0) throw errors[0];
        if (resolved.error !== undefined) throw resolved.error;
    }

    #prepareTargets(displayTitle: string, targets: DecorationTarget[], errors: unknown[]): DecorationTarget[] {
        const preparedTargets: DecorationTarget[] = [];
        for (const target of targets) {
            try {
                this.#containerMetadata.set(target.container, {
                    fadeable: target.fadeable,
                    showFadeToggle: target.showFadeToggle,
                });
                this.#renderer.ensureRelative(target.container);
                this.#renderer.injectLoadingOverlay(target.container, displayTitle);
                preparedTargets.push(target);
            } catch (err) {
                errors.push(err);
            }
        }
        return preparedTargets;
    }

    async #resolveTargets(
        displayTitle: string,
        intent: DecorationIntent,
        request: Promise<Title>
    ): Promise<{ data: Title; error: unknown }> {
        try {
            return { data: await this.#raceWithTimeout(request), error: undefined };
        } catch (err) {
            /*
             * A failed or timed-out lookup renders an uncached not-found title so the
             * card keeps a usable IMDb search badge instead of going blank. Nothing is
             * cached here, so a refresh or a redecorate retries the lookup; until then
             * the fallback overlay marks the card as decorated. A failed explicit
             * refresh still propagates to its caller for the refresh-specific log.
             */
            if (intent === 'refresh' && !(err instanceof LookupTimeoutError)) {
                return { data: Title.notFound(displayTitle), error: err };
            }
            this.#logger.error(`Failed to decorate "${displayTitle}"`, err);
            return { data: Title.notFound(displayTitle), error: undefined };
        }
    }

    #renderTargets({
        data,
        dedupKey,
        errors,
        fadeOverrides,
        targets,
    }: {
        data: Title;
        dedupKey: string;
        errors: unknown[];
        fadeOverrides: FadeOverrideState[];
        targets: DecorationTarget[];
    }): void {
        for (const [index, target] of targets.entries()) {
            try {
                this.#renderTitle(target.container, data, {
                    dedupKey,
                    fadeable: target.fadeable,
                    showFadeToggle: target.showFadeToggle,
                    fadeOverride: fadeOverrides[index],
                });
            } catch (err) {
                errors.push(err);
            }
            try {
                this.#renderer.removeLoadingOverlay(target.container);
            } catch (err) {
                errors.push(err);
            }
        }
    }

    async #raceWithTimeout(promise: Promise<Title>): Promise<Title> {
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        const timeout = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => reject(new LookupTimeoutError('lookup timeout')), LOOKUP_TIMEOUT_MS);
        });
        try {
            return await Promise.race([promise, timeout]);
        } finally {
            clearTimeout(timeoutId);
        }
    }

    #renderTitle(
        container: HTMLElement,
        data: Title,
        {
            dedupKey,
            fadeable,
            showFadeToggle,
            fadeOverride,
        }: {
            dedupKey: string;
            fadeable: boolean;
            showFadeToggle: boolean;
            fadeOverride: FadeOverrideState;
        }
    ): void {
        if (this.#renderer.hasOverlay(container) || !document.contains(container)) return;

        const shouldFade = fadeable && this.#fadeManager.shouldFade(fadeOverride, data.imdbRating);
        this.#renderer.applyFade(container, shouldFade);
        container.dataset.fmKey = dedupKey;
        this.#renderer.injectOverlay(container, data, {
            displayTitle: data.displayTitle,
            onEditClick: (dt: string): void => {
                this.#handleEditClick(dt, data.imdbId).catch(err =>
                    this.#logger.error(`Failed to edit IMDb ID for "${dt}"`, err)
                );
            },
            onRefreshClick: (dt: string): void => {
                this.#handleRefreshClick(dt).catch(err =>
                    this.#logger.error(`Failed to refresh ratings for "${dt}"`, err)
                );
            },
            fadeToggleState: showFadeToggle ? fadeOverride : undefined,
            onFadeToggleClick: showFadeToggle
                ? (el: HTMLElement): void => {
                      this.#handleFadeToggleClick(dedupKey, data.imdbRating, el).catch(
                          /* istanbul ignore next */ () => undefined
                      );
                  }
                : undefined,
        });
    }

    /**
     * Sets or updates the IMDb ID override for a title from user input.
     * @param displayTitle - The title to set override for
     * @param imdbId - Current IMDb ID from API, used as the prompt default when no override exists.
     */
    async #handleEditClick(displayTitle: string, imdbId?: string): Promise<void> {
        const currentOverride = await this.#overrideManager.getImdbId(displayTitle);
        const userInput = prompt(`IMDb ID for ${displayTitle}:`, currentOverride ?? imdbId ?? '');
        if (userInput === null) return;

        const extracted = this.#extractImdbId(userInput);
        if (!extracted) {
            alert('Invalid IMDb ID. Must be tt followed by numbers (e.g., tt0133093)');
            return;
        }

        const dedupKey = slugify(displayTitle);
        await this.#overrideManager.setImdbId(displayTitle, extracted);
        await this.#redecorateTitle(dedupKey, displayTitle);
    }

    /**
     * Extract IMDb ID from user input (direct ID or URL).
     * @param input - User input
     * @returns Extracted IMDb ID or undefined if invalid
     */
    #extractImdbId(input: string): string | undefined {
        if (!input) return undefined;
        const trimmed = input.trim();
        if (isValidImdbId(trimmed)) {
            return trimmed;
        }
        const imdbUrlRegex = /(?:www\.)?imdb\.com\/title\/tt(\d+)/;
        const match = imdbUrlRegex.exec(trimmed);
        if (match) {
            return `tt${match[1]}`;
        }
        return undefined;
    }

    /**
     * Re-decorate all containers for a specific title.
     * @param dedupKey - The slugified title key
     * @param displayTitle - The original display title (used for consistent API calls)
     */
    async #redecorateTitle(dedupKey: string, displayTitle: string): Promise<void> {
        const targets: DecorationTarget[] = [];
        // querySelectorAll only yields nodes inside the document, so no containment check is needed.
        document.querySelectorAll(`[data-fm-key="${dedupKey}"]`).forEach(container => {
            if (!(container instanceof HTMLElement)) return;
            const metadata = this.#containerMetadata.get(container);
            targets.push({
                container,
                fadeable: metadata?.fadeable ?? false,
                showFadeToggle: metadata?.showFadeToggle ?? false,
            });
            delete container.dataset.fmInjected;
            this.#renderer.removeLoadingOverlay(container);
        });
        await this.#decorateTargets(displayTitle, targets, 'refresh');
    }

    /**
     * Clears the single cache entry for a title and re-decorates it.
     * @param displayTitle - The title to refresh
     */
    async #handleRefreshClick(displayTitle: string): Promise<void> {
        const dedupKey = slugify(displayTitle);
        await this.#redecorateTitle(dedupKey, displayTitle);
    }

    async #handleFadeToggleClick(
        dedupKey: string,
        imdbRating: number | undefined,
        toggleBadgeEl: HTMLElement
    ): Promise<void> {
        const domState = toggleBadgeEl.dataset.state;
        const currentState: FadeOverrideState = domState === 'always' || domState === 'never' ? domState : undefined;
        const nextState = nextFadeState(currentState);
        await this.#fadeManager.setOverride(dedupKey, nextState);
        applyFadeToggleState(toggleBadgeEl, nextState);
        const shouldFade = this.#fadeManager.shouldFade(nextState, imdbRating);
        document.querySelectorAll(`[data-fm-key="${dedupKey}"]`).forEach(c => {
            if (!(c instanceof HTMLElement)) return;
            this.#renderer.applyFade(c, shouldFade);
        });
    }

    /**
     * Forces re-decoration of all titles on the current page.
     */
    redecorate(): void {
        this.#renderer.injectStyles();
        this.#renderer.clearAllOverlays();
        this.#decorateRoot(document);
    }

    #disconnect(): void {
        this.#observer?.disconnect();
        this.#observer = undefined;
        if (this.#boundDisconnect) {
            window.removeEventListener('beforeunload', this.#boundDisconnect);
            this.#boundDisconnect = undefined;
        }
        if (this.#navigationPatched) {
            if (this.#originalPushState) {
                history.pushState = this.#originalPushState;
            }
            if (this.#originalReplaceState) {
                history.replaceState = this.#originalReplaceState;
            }
            if (this.#popstateHandler) {
                window.removeEventListener('popstate', this.#popstateHandler);
            }
            this.#navigationPatched = false;
        }
    }

    get cacheManager(): CacheManagerType {
        return this.#cache;
    }

    get disabledManager(): DisabledClientsManagerType {
        return this.#api.disabledManager;
    }
}

class LookupTimeoutError extends Error {}

/**
 * Builds the API client for the provider selected in config.
 *
 * @param deps - Dependencies shared by every API client.
 * @returns Client for the configured provider, defaulting to Agregarr.
 */
function createApiClient(deps: ApiClientDeps): BaseApiClient {
    const provider = deps.config.get('apiClient').trim().toLowerCase();
    const clientMap: Record<ApiSourceType, new (_deps: ApiClientDeps) => BaseApiClient> = {
        [ApiSource.AGREGARR]: AgregarrApiClient,
        [ApiSource.XMDB]: XmdbApiClient,
        [ApiSource.OMDB]: OmdbApiClient,
    };
    const ClientClass = isApiSource(provider) ? clientMap[provider] : AgregarrApiClient;
    return new ClientClass(deps);
}

function isApiSource(value: string): value is ApiSourceType {
    return Object.values(ApiSource).some(source => source === value);
}

/**
 * Starts the application for the detected streaming service.
 *
 * @param adapter - Platform adapter
 * @returns FlixMonkeyApp or undefined if service not detected or not enabled
 */
export function startApp(adapter: PlatformAdapter): FlixMonkeyApp | undefined {
    const currentService = ServiceRegistry.detect();
    if (!currentService) {
        return undefined;
    }

    const logger = new Logger(adapter);
    const configManager = new ConfigManager(adapter, logger);
    if (!currentService.isEnabled(configManager)) {
        return undefined;
    }
    const overrideManager = new IdOverrideManager(adapter);
    const cache = new CacheManager(adapter, configManager, logger, overrideManager);
    const disabledManager = new DisabledClientsManager(adapter);
    const clientDeps: ApiClientDeps = {
        adapter,
        config: configManager,
        disabledManager,
        logger,
        overrideManager,
    };
    const client = createApiClient(clientDeps);
    const api = new ApiClientManager(logger, cache, disabledManager, client);
    const surfaces = new SurfaceManager(logger, currentService.surfaceDefinitions);
    const renderer = new OverlayRenderer(configManager, currentService.constants);
    const fadeManager = new FadeManager(adapter, configManager);
    const appDeps: AppDeps = { api, cache, fadeManager, logger, overrideManager, renderer, surfaces };
    const app = new FlixMonkeyApp(appDeps);
    app.init();
    return app;
}
