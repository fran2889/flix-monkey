/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { DEFAULT_FETCH_TIMEOUT } from '../../core/constants';
import { validateDomain } from '../../core/domains';
import type { HttpFetchOptions } from '../../platform/adapter';
import type { FetchProxyResponse } from '../../types/extension';

/**
 * Fetches an allowlisted external URL for content scripts. URL validation and
 * fetch/request failures return the error branch. Options are expected to be
 * pre-validated by the caller (`parseExtensionMessage` in the extension
 * targets); this function does not re-validate them.
 *
 * @param url - Requested URL, validated against ALLOWED_DOMAINS.
 * @param options - Requested response format and timeout.
 * @returns Relay result for the runtime message response.
 */
export async function handleFetchMessage(url: string, options: HttpFetchOptions): Promise<FetchProxyResponse> {
    const validation = validateDomain(url);
    if (!validation.valid) {
        return { ok: false, error: validation.error };
    }

    const { responseType = 'json', timeout = DEFAULT_FETCH_TIMEOUT } = options;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            headers: { 'Accept-Language': 'en-US,en;q=0.9' },
        });
        clearTimeout(timeoutId);
        if (!res.ok) {
            const body = await res.text().catch(() => undefined);
            const retryAfter = readHeader(res.headers, 'retry-after');
            return {
                ok: false,
                error: `HTTP ${res.status}`,
                status: res.status,
                body: body ? body.slice(0, 200) : undefined,
                ...(retryAfter === undefined ? {} : { retryAfter }),
            };
        }
        const data = responseType === 'json' ? await res.json() : await res.text();
        return { ok: true, data };
    } catch (err) {
        clearTimeout(timeoutId);
        const errorMessage = err instanceof Error ? err.message : String(err);
        return { ok: false, error: errorMessage };
    }
}

function readHeader(headers: Headers | undefined, name: string): string | undefined {
    const value = headers?.get(name);
    return value === null || value === undefined || value === '' ? undefined : value;
}
