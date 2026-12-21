/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { describe, expect, it, vi } from 'vitest';

import { type ApiClientDeps, XmdbApiClient } from '../../../../src/core/api/index';
import type { ConfigManager } from '../../../../src/core/config/config-manager';
import type { DisabledClientsManager } from '../../../../src/core/disabled-clients';
import type { IdOverrideManager } from '../../../../src/core/id-override-manager';
import type { Logger } from '../../../../src/core/logger';
import type { PlatformAdapter } from '../../../../src/platform/adapter';
import { buildMockAdapter } from '../../../mocks/adapter';
import { buildLogger } from '../../../mocks/logger';
import { buildTitle } from '../../../mocks/title';

const mockOverrideManager: IdOverrideManager = {
    getImdbId: vi.fn().mockResolvedValue(undefined),
    setImdbId: vi.fn().mockResolvedValue(undefined),
} as unknown as IdOverrideManager;

const mockAdapter: PlatformAdapter = buildMockAdapter().build();
const mockConfig: ConfigManager = {
    get: (_k: string) => 'key',
} as unknown as ConfigManager;
const mockDisabledManager: DisabledClientsManager = {
    isDisabled: vi.fn().mockResolvedValue(false),
    disable: vi.fn().mockResolvedValue(undefined),
    resetAll: vi.fn().mockResolvedValue([]),
} as unknown as DisabledClientsManager;
const mockLogger: Logger = buildLogger().build();

const deps: ApiClientDeps = {
    adapter: mockAdapter,
    config: mockConfig,
    disabledManager: mockDisabledManager,
    logger: mockLogger,
    overrideManager: mockOverrideManager,
};

describe('XmdbApiClient', () => {
    describe('search', () => {
        it('returns the matching title from a search response', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingTo({
                    results: [{ type: 'title', id: 'tt1000001', name: 'Movie 1', year: 2020 }],
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });
            const result = await client.search('Movie 1');
            expect(result!.imdbId).toBe('tt1000001');
            expect(result!.apiTitle).toBe('Movie 1');
            expect(result!.year).toBe(2020);
            expect(result!.imdbRating).toBeUndefined();
        });
        it('returns undefined and logs info when no search results are found', async () => {
            const mockAdapterForTest = buildMockAdapter().withHttpFetchResolvingTo({ results: [] }).build();
            const mockLoggerForTest = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest, logger: mockLoggerForTest });

            expect(await client.search('Movie 1')).toBeUndefined();

            expect(mockLoggerForTest.info).toHaveBeenCalledWith('No search results found in XMDb for "Movie 1"');
            expect(mockLoggerForTest.warn).not.toHaveBeenCalled();
        });
        it('returns undefined and logs info when search results contain no titles', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingTo({ results: [{ type: 'person', id: 'nm1', name: 'Someone' }] })
                .build();
            const mockLoggerForTest = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest, logger: mockLoggerForTest });

            expect(await client.search('Movie 1')).toBeUndefined();

            expect(mockLoggerForTest.info).toHaveBeenCalledWith(
                'No supported title-type results found in XMDb for "Movie 1"'
            );
            expect(mockLoggerForTest.warn).not.toHaveBeenCalled();
        });
    });

    describe('details', () => {
        it('reads metascore from a details response', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingToOnce({ results: [{ type: 'title', id: 'tt1000001', name: 'Movie 1' }] })
                .withHttpFetchResolvingToOnce({
                    id: 'tt1000001',
                    title: 'Movie 1',
                    release_year: 2020,
                    metascore: 88,
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });
            const result = await client.fetch('Movie 1');
            expect(result!.year).toBe(2020);
            expect(result!.mcRating).toBe(88);
        });
        it('maps title_type in the details response to a title type', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingToOnce({ results: [{ type: 'title', id: 'tt1', name: 'Movie 1' }] })
                .withHttpFetchResolvingToOnce({
                    id: 'tt1',
                    title: 'Movie 1',
                    title_type: 'Movie',
                    release_year: 2020,
                    rating: 8.0,
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });
            const result = await client.fetch('Movie 1');
            expect(result!.type).toBe('movie');
        });
        it('maps a TV Series title_type to series', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingToOnce({ results: [{ type: 'title', id: 'tt2', name: 'Show 1' }] })
                .withHttpFetchResolvingToOnce({
                    id: 'tt2',
                    title: 'Show 1',
                    title_type: 'TV Series',
                    release_year: 2020,
                    rating: 8.0,
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });
            const result = await client.fetch('Show 1');
            expect(result!.type).toBe('series');
        });
        it('returns undefined for an unknown title_type', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingToOnce({ results: [{ type: 'title', id: 'tt3', name: 'Short 1' }] })
                .withHttpFetchResolvingToOnce({
                    id: 'tt3',
                    title: 'Short 1',
                    title_type: 'Short Film',
                    release_year: 2020,
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });
            const result = await client.fetch('Short 1');
            expect(result!.type).toBeUndefined();
        });
        it('returns undefined and logs info when the details response has a null title', async () => {
            const adapter = buildMockAdapter()
                .withHttpFetchResolvingToOnce({
                    id: 'tt0000000',
                    title: null,
                    title_type: null,
                    release_year: null,
                    rating: null,
                })
                .build();
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter, logger });
            const result = await client.getDetails(
                buildTitle().withImdbId('tt0000000').withDisplayTitle('nonexistent').build()
            );
            expect(result).toBeUndefined();
            expect(logger.info).toHaveBeenCalledTimes(1);
            expect(logger.info).toHaveBeenCalledWith('No XMDb details found for "nonexistent" (ID: tt0000000)');
            expect(logger.warn).not.toHaveBeenCalled();
        });
        it('returns undefined and logs info when the details request returns 404', async () => {
            const adapter = buildMockAdapter.withHttpError(404, 'HTTP 404');
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter, logger });

            const result = await client.getDetails(
                buildTitle().withImdbId('tt0000000').withDisplayTitle('nonexistent').build()
            );

            expect(result).toBeUndefined();
            expect(logger.info).toHaveBeenCalledTimes(1);
            expect(logger.info).toHaveBeenCalledWith('No XMDb details found for "nonexistent" (ID: tt0000000)');
            expect(logger.warn).not.toHaveBeenCalled();
        });
        it.each([400, 401, 403, 429, 500])('rethrows when the details request fails with HTTP %i', async status => {
            const adapter = buildMockAdapter.withHttpError(status, `HTTP ${status}`);
            const client = new XmdbApiClient({ ...deps, adapter });

            await expect(
                client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build())
            ).rejects.toThrow(`HTTP ${status}`);
        });
        it('returns undefined without fetching when the title has no IMDb ID', async () => {
            const adapter = buildMockAdapter().build();
            const client = new XmdbApiClient({ ...deps, adapter });
            const searchTitle = buildTitle().withDisplayTitle('Test').build();

            expect(await client.getDetails(searchTitle)).toBeUndefined();
            expect(adapter.httpFetch).not.toHaveBeenCalled();
        });
        it('reads vote_count from the XMDB response as imdbVotes', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingTo({
                    id: 'tt1',
                    title: 'Test',
                    rating: 8.8,
                    vote_count: 2500000,
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });
            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());
            expect(result!.imdbVotes).toBe(2500000);
        });
        it('uses the id from the XMDb details response', async () => {
            const adapter = buildMockAdapter()
                .withHttpFetchResolvingTo({ id: 'tt2', title: 'Movie 1', release_year: 2020 })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter });

            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());

            expect(result!.imdbId).toBe('tt2');
        });
        it('returns undefined and logs info with the provider message for an error payload', async () => {
            const adapter = buildMockAdapter().withHttpFetchResolvingTo({ error: 'Movie not found' }).build();
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter, logger });

            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());

            expect(result).toBeUndefined();
            expect(logger.info).toHaveBeenCalledTimes(1);
            expect(logger.info).toHaveBeenCalledWith('No XMDb details found for "Test" (ID: tt1): Movie not found');
            expect(logger.warn).not.toHaveBeenCalled();
        });
        it('logs the provider message when the details response has both an error and a null title', async () => {
            const adapter = buildMockAdapter()
                .withHttpFetchResolvingTo({ id: 'tt1', title: null, error: 'Movie not found' })
                .build();
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter, logger });

            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());

            expect(result).toBeUndefined();
            expect(logger.info).toHaveBeenCalledTimes(1);
            expect(logger.info).toHaveBeenCalledWith('No XMDb details found for "Test" (ID: tt1): Movie not found');
            expect(logger.warn).not.toHaveBeenCalled();
        });
        it.each([
            ['a missing title', { id: 'tt1', rating: 8.8 }],
            ['a wrong-typed title', { id: 'tt1', title: 42 }],
            ['an empty title', { id: 'tt1', title: '' }],
            ['an invalid id', { id: 'm1', title: 'Movie 1' }],
            ['a non-string error field', { error: 42 }],
            ['a null response', null],
            ['an undefined response', undefined],
        ])('warns once and returns undefined when the details response has %s', async (_label, response) => {
            const adapter = buildMockAdapter().withHttpFetchResolvingTo(response).build();
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter, logger });

            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());

            expect(result).toBeUndefined();
            expect(logger.info).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledTimes(1);
            expect(logger.warn).toHaveBeenCalledWith(
                expect.stringContaining('Malformed XMDb details for "Test"'),
                expect.anything()
            );
        });
    });

    it('returns an unhealthy status when the API key is missing', async () => {
        const mockConfigForTest: ConfigManager = {
            get: () => '',
        } as unknown as ConfigManager;
        const client = new XmdbApiClient({ ...deps, config: mockConfigForTest });
        const status = await client.getStatus();
        expect(status.healthy).toBe(false);
    });

    it('reports the base disabled status when an API key is configured', async () => {
        const disabledManagerForTest: DisabledClientsManager = {
            isDisabled: vi.fn().mockResolvedValue(true),
            disable: vi.fn().mockResolvedValue(undefined),
            resetAll: vi.fn().mockResolvedValue([]),
        } as unknown as DisabledClientsManager;
        const client = new XmdbApiClient({ ...deps, disabledManager: disabledManagerForTest });

        expect(await client.getStatus()).toEqual({
            healthy: false,
            reason: 'Temporarily disabled due to errors',
        });
    });

    describe('response parsing', () => {
        it.each([
            ['a null body', null],
            ['an empty body', ''],
            ['an array body', []],
        ])('returns undefined when search receives %s', async (_label, response) => {
            const mockAdapterForTest = buildMockAdapter().withHttpFetchResolvingTo(response).build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });

            expect(await client.search('Movie 1')).toBeUndefined();
        });

        it.each([
            ['a string results field', { results: 'nope' }],
            ['a result without a type', { results: [{ id: 'tt1000001', name: 'Movie 1' }] }],
            ['a result without an id', { results: [{ type: 'title', name: 'Movie 1' }] }],
            ['a result without a name', { results: [{ type: 'title', id: 'tt1000001' }] }],
            ['a result with an empty type', { results: [{ type: '', id: 'tt1000001', name: 'Movie 1' }] }],
            ['a result with an empty id', { results: [{ type: 'title', id: '', name: 'Movie 1' }] }],
            ['a result with an empty name', { results: [{ type: 'title', id: 'tt1000001', name: '' }] }],
            ['a result with a numeric id', { results: [{ type: 'title', id: 42, name: 'Movie 1' }] }],
            ['a result with a numeric name', { results: [{ type: 'title', id: 'tt1000001', name: 42 }] }],
            [
                'a result with a string year',
                { results: [{ type: 'title', id: 'tt1000001', name: 'Movie 1', year: '2020' }] },
            ],
        ])('returns undefined when the search response has %s', async (_label, response) => {
            const mockAdapterForTest = buildMockAdapter().withHttpFetchResolvingTo(response).build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });

            expect(await client.search('Movie 1')).toBeUndefined();
        });

        it('drops invalid search results and keeps valid ones', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingTo({
                    results: [
                        { type: 'title', id: '', name: 'Empty ID' },
                        { type: 'title', id: 'm1', name: 'Invalid ID' },
                        { type: 'title', id: 'tt1000002', name: 'Movie 2', year: 2021 },
                    ],
                })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });

            const result = await client.search('Movie 2');

            expect(result!.imdbId).toBe('tt1000002');
            expect(result!.apiTitle).toBe('Movie 2');
            expect(result!.year).toBe(2021);
        });

        it('keeps a valid search result that has no year', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingTo({ results: [{ type: 'title', id: 'tt1000001', name: 'Movie 1' }] })
                .build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });

            const result = await client.search('Movie 1');

            expect(result!.apiTitle).toBe('Movie 1');
            expect(result!.year).toBeUndefined();
        });

        it('warns once and returns undefined when every title search result has an invalid IMDb ID', async () => {
            const response = { results: [{ type: 'title', id: 'm1', name: 'Movie 1' }] };
            const adapter = buildMockAdapter().withHttpFetchResolvingTo(response).build();
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter, logger });

            expect(await client.search('Movie 1')).toBeUndefined();
            expect(logger.warn).toHaveBeenCalledTimes(1);
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Malformed XMDb search for "Movie 1"'), {
                response,
                error: 'no valid items in the "results" array',
            });
        });

        it.each([
            ['an empty body', ''],
            ['a non-string id', { id: 42, title: 'Movie 1' }],
            ['a missing id', { title: 'Movie 1' }],
            ['an empty id', { id: '', title: 'Movie 1' }],
            ['a string rating', { id: 'tt1', title: 'Movie 1', rating: '8.8' }],
            ['a string metascore', { id: 'tt1', title: 'Movie 1', metascore: '88' }],
        ])('returns undefined when the details lookup receives %s', async (_label, response) => {
            const mockAdapterForTest = buildMockAdapter().withHttpFetchResolvingTo(response).build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest });

            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());

            expect(result).toBeUndefined();
        });

        it('keeps a valid details response that has no rating', async () => {
            const mockAdapterForTest = buildMockAdapter()
                .withHttpFetchResolvingTo({ id: 'tt1', title: 'Movie 1', release_year: 2020 })
                .build();
            const logger = buildLogger().build();
            const client = new XmdbApiClient({ ...deps, adapter: mockAdapterForTest, logger });

            const result = await client.getDetails(buildTitle().withImdbId('tt1').withDisplayTitle('Test').build());

            expect(result!.apiTitle).toBe('Movie 1');
            expect(result!.imdbRating).toBeUndefined();
            expect(logger.info).not.toHaveBeenCalled();
        });
    });
});
