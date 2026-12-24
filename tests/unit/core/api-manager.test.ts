/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ApiClient } from '../../../src/core/api/base-api-client';
import { ApiClientManager } from '../../../src/core/api-manager';
import { CLIENT_BACKOFF_DURATION } from '../../../src/core/constants';
import { DisabledClientsManager } from '../../../src/core/disabled-clients';
import type { Logger } from '../../../src/core/logger';
import { FlixMonkeyError } from '../../../src/core/utils/index';
import { buildMockAdapter } from '../../mocks/adapter';
import { buildCacheEntry } from '../../mocks/cache';
import { buildLogger } from '../../mocks/logger';
import { buildTitle, emptyTitleData } from '../../mocks/title';

const disabledManager = new DisabledClientsManager(buildMockAdapter().build());

describe('ApiClientManager', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    describe('fetching', () => {
        it('fetches and returns the client result on a cache miss', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi
                    .fn()
                    .mockResolvedValue(buildTitle().withApiTitle('Fetched Movie').withSource('agregarr').build()),
                disable: vi.fn(),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);
            const result = await manager.getData('Some Title');
            expect(result.apiTitle).toBe('Fetched Movie');
            expect(mockLogger.debug).toHaveBeenCalledWith(
                expect.stringContaining('Successfully retrieved ratings for "Some Title" from agregarr')
            );
        });
        it('checks provider health once per lookup', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(buildTitle().withSource('agregarr').build()),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            await manager.getData('Some Title');

            expect(mockClient.getStatus).toHaveBeenCalledOnce();
        });
        it('returns a not-found title with no rating when the client returns nothing', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const client: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(undefined),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, client);
            const result = await manager.getData('Some Title');
            expect(result).not.toBeUndefined();
            expect(result.hasRating).toBe(false);
            expect(result.displayTitle).toBe('Some Title');
            expect(client.fetch).toHaveBeenCalled();
        });
        it('caches a not-found result with its source', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const client: ApiClient = {
                source: 'omdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(undefined),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, client);
            const result = await manager.getData('Unknown Movie');
            expect(result.hasRating).toBe(false);
            expect(result.source).toBe('omdb');
            expect(mockCache.write).toHaveBeenCalledWith(
                'Unknown Movie',
                expect.objectContaining({ source: 'omdb', imdbRating: undefined })
            );
        });
    });

    describe('failure handling', () => {
        it('skips an unhealthy client and does not cache the result', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const unhealthyClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: false }),
                fetch: vi.fn(),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, unhealthyClient);
            const result = await manager.getData('Test Movie');
            expect(result.hasRating).toBe(false);
            expect(result.source).toBe('agregarr');
            expect(unhealthyClient.fetch).not.toHaveBeenCalled();
            expect(mockCache.write).not.toHaveBeenCalled();
        });
        it('does not cache the result and warns when the fetch throws', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue(new Error('API error')),
                disable: vi.fn(),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);
            const result = await manager.getData('Error Movie');
            expect(result.hasRating).toBe(false);
            expect(result.displayTitle).toBe('Error Movie');
            expect(result.source).toBe('agregarr');
            expect(mockCache.write).not.toHaveBeenCalled();
            expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('Error Movie'), {
                url: undefined,
                status: undefined,
                body: undefined,
            });
            expect(mockLogger.error).not.toHaveBeenCalled();
        });
        it.each([
            [401, 'Unauthorized'],
            [403, 'Forbidden'],
        ])('disables the client on HTTP %i', async (status, body) => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const error = new FlixMonkeyError(`HTTP ${status}`, 'https://api.example.com', status, body);
            const mockClient: ApiClient = {
                source: 'xmdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue(error),
                disable: vi.fn().mockResolvedValue(undefined),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);
            const result = await manager.getData('Test Movie');
            expect(mockClient.disable).toHaveBeenCalled();
            expect(result.hasRating).toBe(false);
            expect(mockCache.write).not.toHaveBeenCalled();
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('Test Movie'), {
                url: 'https://api.example.com',
                status,
                body,
            });
        });
        it.each([
            [400, 'Bad Request'],
            [402, 'Payment Required'],
            [404, 'Not Found'],
            [405, 'Method Not Allowed'],
            [410, 'Gone'],
            [422, 'Unprocessable Entity'],
        ])('keeps the client healthy and returns a per-title miss on HTTP %i', async (status, body) => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const error = new FlixMonkeyError(`HTTP ${status}`, 'https://api.example.com', status, body);
            const mockClient: ApiClient = {
                source: 'xmdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue(error),
                disable: vi.fn().mockResolvedValue(undefined),
            };
            const disableProvider = vi.fn().mockResolvedValue(undefined);
            const mockDisabledManager = { disable: disableProvider } as unknown as DisabledClientsManager;
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, mockDisabledManager, mockClient);
            const result = await manager.getData('Test Movie');
            expect(result.hasRating).toBe(false);
            expect(result.displayTitle).toBe('Test Movie');
            expect(result.source).toBe('xmdb');
            expect(mockCache.write).not.toHaveBeenCalled();
            expect(mockClient.disable).not.toHaveBeenCalled();
            expect(disableProvider).not.toHaveBeenCalled();
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining(`HTTP ${status}`), {
                url: 'https://api.example.com',
                status,
                body,
            });
        });
        it.each([
            ['query string', 'https://xmdbapi.com/api/v1/search?apiKey=super-secret&q=Test'],
            ['fragment', 'https://xmdbapi.com/api/v1/search#apiKey=super-secret&q=Test'],
        ])('redacts the request URL %s from the logged error metadata', async (_label, requestUrl) => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const error = new FlixMonkeyError('HTTP 401', requestUrl, 401, 'Unauthorized');
            const mockClient: ApiClient = {
                source: 'xmdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue(error),
                disable: vi.fn().mockResolvedValue(undefined),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);

            const result = await manager.getData('Test Movie');

            expect(mockClient.disable).toHaveBeenCalled();
            expect(result.hasRating).toBe(false);
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('HTTP 401'), {
                url: 'https://xmdbapi.com/api/v1/search',
                status: 401,
                body: 'Unauthorized',
            });
            const logged = vi.mocked(mockLogger.error).mock.calls.flat();
            expect(JSON.stringify(logged)).not.toContain('super-secret');
        });
        it('does not disable the client on a 5xx HTTP error', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const error = new FlixMonkeyError('HTTP 500', 'https://api.example.com', 500, 'Internal Server Error');
            const mockClient: ApiClient = {
                source: 'xmdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue(error),
                disable: vi.fn().mockResolvedValue(undefined),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);
            const result = await manager.getData('Test Movie');
            expect(result.hasRating).toBe(false);
            expect(mockClient.disable).not.toHaveBeenCalled();
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('HTTP 500'), {
                url: 'https://api.example.com',
                status: 500,
                body: 'Internal Server Error',
            });
        });
        it('returns a not-found title and warns without metadata when the fetch rejects with a non-Error', async () => {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'xmdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue('boom'),
                disable: vi.fn(),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);

            const result = await manager.getData('Broken Movie');

            expect(result.hasRating).toBe(false);
            expect(mockLogger.warn).toHaveBeenCalledWith(expect.stringContaining('Broken Movie'), {
                url: undefined,
                status: undefined,
                body: undefined,
            });
        });
    });

    describe('rate limiting', () => {
        function buildRateLimitedLookup(retryAfter?: string): {
            manager: ApiClientManager;
            mockCache: {
                read: ReturnType<typeof vi.fn>;
                delete: ReturnType<typeof vi.fn>;
                write: ReturnType<typeof vi.fn>;
            };
            disableClient: ReturnType<typeof vi.fn>;
            disableProvider: ReturnType<typeof vi.fn>;
            mockLogger: Logger;
        } {
            const mockCache = { read: vi.fn().mockResolvedValue(undefined), delete: vi.fn(), write: vi.fn() };
            const error = new FlixMonkeyError('HTTP 429', 'https://api.example.com', 429, 'Too Many Requests');
            error.retryAfter = retryAfter;
            const disableClient = vi.fn().mockResolvedValue(undefined);
            const mockClient: ApiClient = {
                source: 'xmdb',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockRejectedValue(error),
                disable: disableClient,
            };
            const disableProvider = vi.fn().mockResolvedValue(undefined);
            const mockDisabledManager = { disable: disableProvider } as unknown as DisabledClientsManager;
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, mockDisabledManager, mockClient);
            return { manager, mockCache, disableClient, disableProvider, mockLogger };
        }

        it('applies a short backoff on HTTP 429 without disabling the client or clearing the queue', async () => {
            const { manager, mockCache, disableClient, disableProvider, mockLogger } = buildRateLimitedLookup();

            const result = await manager.getData('Rate Limited Movie');

            expect(result.hasRating).toBe(false);
            expect(result.displayTitle).toBe('Rate Limited Movie');
            expect(result.source).toBe('xmdb');
            expect(mockCache.write).not.toHaveBeenCalled();
            expect(disableClient).not.toHaveBeenCalled();
            expect(disableProvider).toHaveBeenCalledWith('xmdb', CLIENT_BACKOFF_DURATION);
            expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('HTTP 429'), {
                url: 'https://api.example.com',
                status: 429,
                body: 'Too Many Requests',
            });
        });

        it('honors a Retry-After delay in seconds on HTTP 429', async () => {
            const { manager, disableProvider } = buildRateLimitedLookup('12');

            await manager.getData('Rate Limited Movie');

            expect(disableProvider).toHaveBeenCalledWith('xmdb', 12_000);
        });

        it('honors an HTTP-date Retry-After value on HTTP 429', async () => {
            vi.useFakeTimers();
            const now = new Date('2026-12-23T00:00:00Z');
            vi.setSystemTime(now);
            const retryAfter = new Date(now.getTime() + 90_000).toUTCString();
            const { manager, disableProvider } = buildRateLimitedLookup(retryAfter);

            await manager.getData('Rate Limited Movie');

            expect(disableProvider).toHaveBeenCalledWith('xmdb', 90_000);
        });

        it.each([
            ['an empty Retry-After value', ''],
            ['a non-date Retry-After value', 'soon'],
            ['a negative Retry-After value', '-5'],
            ['a decimal Retry-After value', '1.5'],
        ])('falls back to the short backoff for %s on HTTP 429', async (_label, retryAfter) => {
            const { manager, disableProvider } = buildRateLimitedLookup(retryAfter);

            await manager.getData('Rate Limited Movie');

            expect(disableProvider).toHaveBeenCalledWith('xmdb', CLIENT_BACKOFF_DURATION);
        });
    });

    describe('cache reads', () => {
        it('returns cached data when the cache has an entry', async () => {
            const titleObj = buildTitle()
                .withApiTitle('Cached Movie')
                .withImdbRating(8.0)
                .withSource('agregarr')
                .build();
            const entry = buildCacheEntry()
                .withDisplayTitle('Some Title')
                .withImdbId(undefined)
                .withData(titleObj.toCacheJSON())
                .withExpiry(Date.now() + 100000)
                .build();
            const mockCache = { read: vi.fn().mockResolvedValue(entry), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn(),
                fetch: vi.fn(),
                disable: vi.fn(),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);
            const result = await manager.getData('Some Title');
            expect(result.apiTitle).toBe('Cached Movie');
            expect(mockCache.read).toHaveBeenCalledWith('Some Title');
            expect(mockClient.fetch).not.toHaveBeenCalled();
            expect(mockLogger.debug).toHaveBeenCalledWith(
                expect.stringContaining('Cache hit for "Some Title" from agregarr')
            );
        });
        it('fetches with the cached IMDb ID when the entry is expired', async () => {
            const expiredEntry = {
                displayTitle: 'Cached Movie',
                imdbId: 'tt123',
                data: emptyTitleData,
                expires: Date.now() - 1000,
            };
            const entry = buildCacheEntry()
                .withDisplayTitle(expiredEntry.displayTitle)
                .withImdbId(expiredEntry.imdbId)
                .withData(expiredEntry.data)
                .withExpiry(expiredEntry.expires)
                .build();
            const mockCache = { read: vi.fn().mockResolvedValue(entry), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(buildTitle().withApiTitle('Cached Movie').withImdbId('tt123').build()),
                disable: vi.fn(),
            };
            const mockLogger = buildLogger().build();
            const manager = new ApiClientManager(mockLogger, mockCache, disabledManager, mockClient);
            await manager.getData('Cached Movie');
            expect(mockClient.fetch).toHaveBeenCalledWith('Cached Movie', 'tt123');
            expect(mockLogger.debug).toHaveBeenCalledWith('Using cached IMDb ID tt123 for "Cached Movie"');
        });
        it('fetches by title when an expired entry has no IMDb ID', async () => {
            const expiredEntry = {
                displayTitle: 'No ID Movie',
                imdbId: undefined,
                data: emptyTitleData,
                expires: Date.now() - 1000,
            };
            const entry = buildCacheEntry()
                .withDisplayTitle(expiredEntry.displayTitle)
                .withImdbId(expiredEntry.imdbId)
                .withData(expiredEntry.data)
                .withExpiry(expiredEntry.expires)
                .build();
            const mockCache = { read: vi.fn().mockResolvedValue(entry), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(buildTitle().withApiTitle('No ID Movie').build()),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);
            await manager.getData('No ID Movie');
            expect(mockClient.fetch).toHaveBeenCalledWith('No ID Movie', undefined);
        });
        it('fetches with the cached IMDb ID when the entry has empty title data', async () => {
            const emptyEntry = {
                displayTitle: 'Stale Movie',
                imdbId: 'tt789',
                data: emptyTitleData,
                expires: Date.now() + 100000,
            };
            const entry = buildCacheEntry()
                .withDisplayTitle(emptyEntry.displayTitle)
                .withImdbId(emptyEntry.imdbId)
                .withData(emptyEntry.data)
                .withExpiry(emptyEntry.expires)
                .build();
            const mockCache = { read: vi.fn().mockResolvedValue(entry), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(buildTitle().withApiTitle('Stale Movie').withImdbId('tt789').build()),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);
            await manager.getData('Stale Movie');
            expect(mockClient.fetch).toHaveBeenCalledWith('Stale Movie', 'tt789');
        });
        it('retries with the cached IMDb ID when the provider changed and the cached title has no rating', async () => {
            const cachedTitle = buildTitle()
                .withDisplayTitle('Provider Switch Movie')
                .withImdbId('tt1234567')
                .withImdbRating(undefined)
                .withSource('omdb')
                .build();
            const entry = buildCacheEntry()
                .withDisplayTitle('Provider Switch Movie')
                .withImdbId('tt1234567')
                .withData(cachedTitle.toCacheJSON())
                .withExpiry(Date.now() + 100000)
                .build();
            const mockCache = { read: vi.fn().mockResolvedValue(entry), delete: vi.fn(), write: vi.fn() };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi
                    .fn()
                    .mockResolvedValue(
                        buildTitle()
                            .withApiTitle('Provider Switch Movie')
                            .withImdbId('tt1234567')
                            .withImdbRating(7.5)
                            .withSource('agregarr')
                            .build()
                    ),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);
            const result = await manager.getData('Provider Switch Movie');
            expect(mockClient.fetch).toHaveBeenCalledWith('Provider Switch Movie', 'tt1234567');
            expect(result.imdbRating).toBe(7.5);
            expect(result.source).toBe('agregarr');
        });
    });

    describe('same-title operations', () => {
        it('shares one cache read, fetch, and write across simultaneous getData calls', async () => {
            let resolveRead: (_value: undefined) => void = () => {};
            const readPromise = new Promise<undefined>(resolve => {
                resolveRead = resolve;
            });
            const mockCache = {
                read: vi.fn().mockReturnValue(readPromise),
                delete: vi.fn(),
                write: vi.fn().mockResolvedValue(undefined),
            };
            const fetched = buildTitle()
                .withDisplayTitle('Shared Movie')
                .withApiTitle('Shared Movie')
                .withImdbId('tt1')
                .withImdbRating(8)
                .withSource('agregarr')
                .build();
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(fetched),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const first = manager.getData('Shared Movie');
            const second = manager.getData('Shared Movie');
            expect(mockCache.read).toHaveBeenCalledTimes(1);

            resolveRead(undefined);
            const [firstResult, secondResult] = await Promise.all([first, second]);

            expect(mockClient.fetch).toHaveBeenCalledTimes(1);
            expect(mockCache.write).toHaveBeenCalledTimes(1);
            expect(firstResult).toBe(fetched);
            expect(secondResult).toBe(fetched);
        });

        it('keeps simultaneous lookups for different titles independent', async () => {
            const mockCache = {
                read: vi.fn().mockResolvedValue(undefined),
                delete: vi.fn(),
                write: vi.fn().mockResolvedValue(undefined),
            };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi
                    .fn()
                    .mockImplementation(async (title: string) =>
                        buildTitle().withDisplayTitle(title).withImdbId(`tt-${title}`).withSource('agregarr').build()
                    ),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const [first, second] = await Promise.all([manager.getData('First'), manager.getData('Second')]);

            expect(first.displayTitle).toBe('First');
            expect(second.displayTitle).toBe('Second');
            expect(mockCache.read).toHaveBeenCalledTimes(2);
            expect(mockClient.fetch).toHaveBeenCalledTimes(2);
        });
    });

    describe('refresh intent', () => {
        it('evicts the cached entry and fetches fresh data without reading the cache', async () => {
            const mockCache = {
                read: vi.fn(),
                delete: vi.fn().mockResolvedValue(undefined),
                write: vi.fn().mockResolvedValue(undefined),
            };
            const fresh = buildTitle()
                .withDisplayTitle('Fresh Movie')
                .withImdbId('tt2')
                .withImdbRating(9)
                .withSource('agregarr')
                .build();
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(fresh),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const result = await manager.refreshData('Fresh Movie');

            expect(result).toBe(fresh);
            expect(mockCache.read).not.toHaveBeenCalled();
            expect(mockCache.delete).toHaveBeenCalledWith('Fresh Movie');
            expect(mockClient.fetch).toHaveBeenCalledTimes(1);
            expect(mockCache.write).toHaveBeenCalledWith('Fresh Movie', fresh);
        });

        it('waits for an in-flight getData before evicting and fetching again', async () => {
            const order: string[] = [];
            const oldTitle = buildTitle()
                .withDisplayTitle('Race Movie')
                .withImdbId('tt1')
                .withImdbRating(3)
                .withSource('agregarr')
                .build();
            const freshTitle = buildTitle()
                .withDisplayTitle('Race Movie')
                .withImdbId('tt2')
                .withImdbRating(9)
                .withSource('agregarr')
                .build();
            const mockCache = {
                read: vi.fn().mockImplementation(async () => {
                    order.push('read');
                    return undefined;
                }),
                delete: vi.fn().mockImplementation(async (title: string) => {
                    order.push(`delete:${title}`);
                }),
                write: vi.fn().mockImplementation(async (_title: string, titleObj: { imdbRating?: number }) => {
                    order.push(`write:${titleObj.imdbRating}`);
                }),
            };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi
                    .fn()
                    .mockImplementationOnce(async () => {
                        order.push('fetch:old');
                        return oldTitle;
                    })
                    .mockImplementationOnce(async () => {
                        order.push('fetch:new');
                        return freshTitle;
                    }),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const oldRequest = manager.getData('Race Movie');
            const refreshRequest = manager.refreshData('Race Movie');
            const [oldResult, refreshResult] = await Promise.all([oldRequest, refreshRequest]);

            expect(order).toEqual(['read', 'fetch:old', 'write:3', 'delete:Race Movie', 'fetch:new', 'write:9']);
            expect(oldResult).toBe(oldTitle);
            expect(refreshResult).toBe(freshTitle);
            expect(mockClient.fetch).toHaveBeenCalledTimes(2);
        });

        it('returns the queued refresh result to getData calls made while it waits', async () => {
            const oldTitle = buildTitle().withDisplayTitle('Queued Movie').withImdbRating(3).build();
            const freshTitle = buildTitle().withDisplayTitle('Queued Movie').withImdbRating(9).build();
            const mockCache = {
                read: vi.fn().mockResolvedValue(undefined),
                delete: vi.fn().mockResolvedValue(undefined),
                write: vi.fn().mockResolvedValue(undefined),
            };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValueOnce(oldTitle).mockResolvedValueOnce(freshTitle),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const oldRequest = manager.getData('Queued Movie');
            const refreshRequest = manager.refreshData('Queued Movie');
            const joinedRequest = manager.getData('Queued Movie');
            const [oldResult, refreshResult, joinedResult] = await Promise.all([
                oldRequest,
                refreshRequest,
                joinedRequest,
            ]);

            expect(oldResult).toBe(oldTitle);
            expect(refreshResult).toBe(freshTitle);
            expect(joinedResult).toBe(freshTitle);
            expect(mockCache.read).toHaveBeenCalledTimes(1);
            expect(mockClient.fetch).toHaveBeenCalledTimes(2);
        });

        it('queues a second refresh behind an in-flight refresh', async () => {
            const order: string[] = [];
            const firstTitle = buildTitle().withDisplayTitle('Double Refresh').withImdbRating(1).build();
            const secondTitle = buildTitle().withDisplayTitle('Double Refresh').withImdbRating(2).build();
            const mockCache = {
                read: vi.fn(),
                delete: vi.fn().mockImplementation(async () => {
                    order.push('delete');
                }),
                write: vi.fn().mockImplementation(async (_title: string, titleObj: { imdbRating?: number }) => {
                    order.push(`write:${titleObj.imdbRating}`);
                }),
            };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi
                    .fn()
                    .mockImplementationOnce(async () => {
                        order.push('fetch:first');
                        return firstTitle;
                    })
                    .mockImplementationOnce(async () => {
                        order.push('fetch:second');
                        return secondTitle;
                    }),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const first = manager.refreshData('Double Refresh');
            const second = manager.refreshData('Double Refresh');
            const [firstResult, secondResult] = await Promise.all([first, second]);

            expect(order).toEqual(['delete', 'fetch:first', 'write:1', 'delete', 'fetch:second', 'write:2']);
            expect(firstResult).toBe(firstTitle);
            expect(secondResult).toBe(secondTitle);
            expect(mockClient.fetch).toHaveBeenCalledTimes(2);
        });

        it('runs a queued refresh after an earlier operation rejects', async () => {
            const freshTitle = buildTitle().withDisplayTitle('Recovered Movie').withImdbRating(8).build();
            const mockCache = {
                read: vi.fn().mockRejectedValue(new Error('storage failure')),
                delete: vi.fn().mockResolvedValue(undefined),
                write: vi.fn().mockResolvedValue(undefined),
            };
            const mockClient: ApiClient = {
                source: 'agregarr',
                getStatus: vi.fn().mockResolvedValue({ healthy: true }),
                fetch: vi.fn().mockResolvedValue(freshTitle),
                disable: vi.fn(),
            };
            const manager = new ApiClientManager(buildLogger().build(), mockCache, disabledManager, mockClient);

            const getRequest = manager.getData('Recovered Movie');
            const refreshRequest = manager.refreshData('Recovered Movie');

            await expect(getRequest).rejects.toThrow('storage failure');
            await expect(refreshRequest).resolves.toBe(freshTitle);
        });
    });
});
