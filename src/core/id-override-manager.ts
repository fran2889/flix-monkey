/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import type { PlatformAdapter } from '../platform/adapter';
import { isRecord, isValidImdbId, optionalImdbId, ParseError } from './parse-utils';
import { slugify } from './utils/index';

/**
 * Manages per-title ID overrides stored persistently.
 * Overrides allow users to correct search mismatches by specifying
 * the correct ID for a streaming service title.
 */
export class IdOverrideManager {
    readonly #adapter: PlatformAdapter;
    readonly #prefix = 'fm-idoverride:';

    constructor(adapter: PlatformAdapter) {
        this.#adapter = adapter;
    }

    /**
     * Retrieve stored ID override for a title. An invalid stored ID is ignored.
     *
     * @param displayTitle - The streaming service display title
     * @returns The IMDb ID if a valid override exists, undefined otherwise
     */
    async getImdbId(displayTitle: string): Promise<string | undefined> {
        const key = this.#getKey(displayTitle);
        const raw = await this.#adapter.storageGet(key);
        if (typeof raw !== 'string') return undefined;
        try {
            const data: unknown = JSON.parse(raw);
            if (!isRecord(data)) return undefined;
            return optionalImdbId(data, 'imdbId');
        } catch {
            return undefined;
        }
    }

    #getKey(displayTitle: string): string {
        return `${this.#prefix}${slugify(displayTitle)}`;
    }

    /**
     * Store ID override for a title.
     *
     * @param displayTitle - The streaming service display title
     * @param imdbId - The IMDb ID to store (e.g., "tt0133093")
     * @throws ParseError when the IMDb ID is invalid; storage is not touched.
     */
    async setImdbId(displayTitle: string, imdbId: string): Promise<void> {
        if (!isValidImdbId(imdbId)) {
            throw new ParseError(`invalid IMDb ID "${imdbId}"`);
        }
        const key = this.#getKey(displayTitle);
        await this.#adapter.storageSet(key, JSON.stringify({ imdbId }));
    }
}
