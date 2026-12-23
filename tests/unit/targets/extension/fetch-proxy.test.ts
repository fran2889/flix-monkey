/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_FETCH_TIMEOUT } from '../../../../src/core/constants';
import { handleFetchMessage } from '../../../../src/targets/extension/fetch-proxy';

const ALLOWED_URL = 'https://www.omdbapi.com/?apikey=k&i=tt0133093';

describe('handleFetchMessage', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn());
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    function stubFetch(response: Partial<Response> & { json?: () => Promise<unknown> }): ReturnType<typeof vi.fn> {
        const mock = vi.fn().mockResolvedValue(response);
        vi.stubGlobal('fetch', mock);
        return mock;
    }

    it('returns a validation error without fetching a disallowed domain', async () => {
        const fetchMock = stubFetch({ ok: true, json: () => Promise.resolve({}) });

        const result = await handleFetchMessage('https://evil.example.com/?steal=1', { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'Domain not allowed' });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns a validation error for an http URL with an allowlisted host', async () => {
        const fetchMock = stubFetch({ ok: true, json: () => Promise.resolve({}) });

        const result = await handleFetchMessage('http://www.omdbapi.com/?apikey=k', { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'Invalid URL' });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns a validation error for an unparseable URL', async () => {
        const fetchMock = stubFetch({ ok: true, json: () => Promise.resolve({}) });

        const result = await handleFetchMessage('not a url', { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'Invalid URL' });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns parsed JSON for a successful response', async () => {
        stubFetch({ ok: true, status: 200, json: () => Promise.resolve({ Title: 'The Matrix' }) });

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(result).toEqual({ ok: true, data: { Title: 'The Matrix' } });
    });

    it('returns text for a successful response when responseType is text', async () => {
        stubFetch({ ok: true, status: 200, text: () => Promise.resolve('plain body') });

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'text' });

        expect(result).toEqual({ ok: true, data: 'plain body' });
    });

    it('reports an HTTP error with the status and truncated body', async () => {
        stubFetch({
            ok: false,
            status: 401,
            text: () => Promise.resolve('x'.repeat(500)),
        });

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect('error' in result).toBe(true);
        if (!('error' in result)) throw new Error('expected an error response');
        expect(result.ok).toBe(false);
        expect(result.error).toBe('HTTP 401');
        expect(result.status).toBe(401);
        expect(result.body).toHaveLength(200);
    });

    it('includes the Retry-After header on an HTTP error', async () => {
        stubFetch({
            ok: false,
            status: 429,
            headers: new Headers({ 'Retry-After': '30' }),
            text: () => Promise.resolve('slow down'),
        });

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(result).toEqual({
            ok: false,
            error: 'HTTP 429',
            status: 429,
            body: 'slow down',
            retryAfter: '30',
        });
    });

    it('omits the body when an error response has none', async () => {
        stubFetch({ ok: false, status: 500, text: () => Promise.resolve('') });

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'HTTP 500', status: 500, body: undefined });
    });

    it('omits the body when reading the error body rejects', async () => {
        stubFetch({
            ok: false,
            status: 502,
            text: () => Promise.reject(new Error('stream closed')),
        });

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'HTTP 502', status: 502, body: undefined });
    });

    it('returns the message of a thrown Error', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'network down' });
    });

    it('stringifies a non-Error rejection', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue('offline'));

        const result = await handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(result).toEqual({ ok: false, error: 'offline' });
    });

    it('uses the requested timeout', async () => {
        vi.useFakeTimers();
        const setTimeoutSpy = vi.spyOn(global, 'setTimeout');
        stubFetch({ ok: true, status: 200, json: () => Promise.resolve({}) });

        const request = handleFetchMessage(ALLOWED_URL, { responseType: 'json', timeout: 1234 });

        expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 1234);
        await request;
    });

    it('falls back to DEFAULT_FETCH_TIMEOUT', async () => {
        vi.useFakeTimers();
        const setTimeoutSpy = vi.spyOn(global, 'setTimeout');
        stubFetch({ ok: true, status: 200, json: () => Promise.resolve({}) });

        const request = handleFetchMessage(ALLOWED_URL, { responseType: 'json' });

        expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), DEFAULT_FETCH_TIMEOUT);
        await request;
    });

    it('aborts the request when the timeout fires', async () => {
        vi.useFakeTimers();
        const fetchMock = vi.fn(
            (_url: string, init?: RequestInit) =>
                new Promise<Response>((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
                })
        );
        vi.stubGlobal('fetch', fetchMock);

        const request = handleFetchMessage(ALLOWED_URL, { responseType: 'json', timeout: 500 });
        const init = fetchMock.mock.calls[0]?.[1];
        expect(init?.signal?.aborted).toBe(false);

        await vi.advanceTimersByTimeAsync(500);

        await expect(request).resolves.toEqual({ ok: false, error: 'aborted' });
        expect(init?.signal?.aborted).toBe(true);
    });
});
