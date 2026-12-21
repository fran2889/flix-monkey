/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { isValidImdbId } from '../parse-utils';

/**
 * Options for building an IMDb URL.
 */
export interface BuildImdbUrlOptions {
    imdbId?: string | undefined;
    displayTitle: string;
}

/**
 * Builds the IMDb URL for a title, falling back to an IMDb search when no
 * valid IMDb ID is known.
 *
 * @param params - URL building options
 * @returns IMDb title URL, or an IMDb search URL.
 */
export function buildImdbUrl({ imdbId, displayTitle }: BuildImdbUrlOptions): string {
    return imdbId && isValidImdbId(imdbId)
        ? `https://www.imdb.com/title/${imdbId}/`
        : `https://www.imdb.com/find/?q=${encodeURIComponent(displayTitle)}`;
}
