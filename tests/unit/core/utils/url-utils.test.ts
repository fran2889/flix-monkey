/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { describe, expect, it } from 'vitest';

import { buildImdbUrl } from '../../../../src/core/utils/index';

describe('buildImdbUrl', () => {
    it.each(['m1', 'nm123', 'tt', 'tt123abc', 'tt-123', ''])(
        'falls back to the IMDb search URL for the invalid IMDb ID %s',
        imdbId => {
            expect(buildImdbUrl({ imdbId, displayTitle: 'Movie Name' })).toBe(
                'https://www.imdb.com/find/?q=Movie%20Name'
            );
        }
    );
});
