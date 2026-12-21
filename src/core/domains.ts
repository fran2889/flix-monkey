/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */

/**
 * Result of domain validation.
 */
export type DomainValidationResult = { valid: true } | { valid: false; error: string };

/** External API hosts that targets may fetch. */
export const ALLOWED_DOMAINS: ReadonlySet<string> = new Set([
    'www.omdbapi.com',
    'xmdbapi.com',
    'api.agregarr.org',
    'v3.sg.media-imdb.com',
]);

/**
 * Validates an untrusted URL without throwing. Only an https URL whose exact
 * hostname is in ALLOWED_DOMAINS is accepted.
 *
 * @param url - Candidate external request URL.
 * @returns Domain validation result
 */
export function validateDomain(url: string): DomainValidationResult {
    try {
        const urlObj = new URL(url);
        if (urlObj.protocol !== 'https:') {
            return { valid: false, error: 'Invalid URL' };
        }
        if (!ALLOWED_DOMAINS.has(urlObj.hostname)) {
            return { valid: false, error: 'Domain not allowed' };
        }
        return { valid: true };
    } catch {
        return { valid: false, error: 'Invalid URL' };
    }
}
