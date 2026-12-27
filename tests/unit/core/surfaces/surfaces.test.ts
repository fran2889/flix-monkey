/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { describe, expect, it } from 'vitest';

import {
    DISNEY_PLUS_SURFACES,
    extractDisneyPlusTitle,
    extractHboMaxTitle,
    extractNetflixMoreLikeThisTitle,
    HBO_MAX_SURFACES,
    NETFLIX_SURFACES,
    SurfaceManager,
} from '../../../../src/core/surfaces/index';
import { buildLogger } from '../../../mocks/logger';

describe('surfaces', () => {
    describe('SurfaceManager', () => {
        function discover(html: string) {
            const sm = new SurfaceManager(buildLogger().build(), NETFLIX_SURFACES);
            document.body.innerHTML = html;
            return sm.discover(document.body);
        }

        it('returns an empty array when no matching elements exist', () => {
            expect(discover('<div>nothing</div>')).toEqual([]);
        });

        it('does not discover preview modal surfaces without the scoped wrapper', () => {
            expect(
                discover(`
                <div class="previewModal--player_container">
                    <img class="previewModal--boxart" alt="No wrapper">
                </div>
            `)
            ).toHaveLength(0);
        });

        it('skips an element with an empty title', () => {
            expect(discover('<div class="title-card"><a aria-label="   "></a></div>')).toHaveLength(0);
        });

        it('skips an element with a missing title attribute', () => {
            expect(discover('<div data-uia="standard-card"></div>')).toHaveLength(0);
        });

        it('skips a surface whose getTitle returns undefined', () => {
            const sm = new SurfaceManager(buildLogger().build(), {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: () => undefined,
                    getContainer: () => document.body,
                },
            });
            document.body.innerHTML = '<div data-title></div>';

            expect(sm.discover(document.body)).toHaveLength(0);
        });

        it('skips a title element that is not an HTMLElement', () => {
            document.body.innerHTML = '<svg data-title="Vector"></svg>';
            const sm = new SurfaceManager(buildLogger().build(), {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: () => 'Vector',
                    getContainer: () => document.body,
                },
            });

            expect(sm.discover(document.body)).toHaveLength(0);
        });

        it('deduplicates title elements that share the same container', () => {
            const results = discover(`
                <div class="title-card">
                    <a aria-label="First"></a>
                    <a aria-label="Second"></a>
                </div>
            `);
            expect(results).toHaveLength(1);
            expect(results[0]?.title).toBe('First');
        });

        it('falls back to parentElement when the container resolver finds nothing', () => {
            const logger = buildLogger().build();
            const sm = new SurfaceManager(logger, {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: element => element.dataset.title,
                    getContainer: () => undefined,
                },
            });
            document.body.innerHTML = '<section data-container><div data-title="Orphan"></div></section>';
            const results = sm.discover(document.body);
            expect(results).toHaveLength(1);
            expect(results[0]?.title).toBe('Orphan');
            expect(results[0]?.container).toBe(document.querySelector('[data-container]'));
            expect(logger.warn).toHaveBeenCalledWith(
                'Surface container resolver failed for Orphan, falling back to parentElement'
            );
        });

        it('skips a title whose closest container is not an HTML element', () => {
            document.body.innerHTML =
                '<svg><g class="title-card"><foreignObject><a aria-label="Vector" href="#"></a></foreignObject></g></svg>';
            const logger = buildLogger().build();

            const results = new SurfaceManager(logger, NETFLIX_SURFACES).discover(document.body);

            expect(results).toHaveLength(0);
            expect(logger.warn).toHaveBeenCalledWith(
                'Surface container resolver failed for Vector, falling back to parentElement'
            );
        });

        it('returns an empty array when querySelectorAll throws', () => {
            const sm = new SurfaceManager(buildLogger().build(), NETFLIX_SURFACES);
            expect(
                sm.discover({
                    querySelectorAll: () => {
                        throw new Error('fail');
                    },
                } as unknown as Element)
            ).toEqual([]);
        });

        it('discovers the title returned by a surface definition', () => {
            const sm = new SurfaceManager(buildLogger().build(), {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: (element: HTMLElement) => element.dataset.title ?? '',
                    getContainer: (element: HTMLElement) => element,
                },
            });
            document.body.innerHTML = '<div data-title="Callback Title"></div>';
            expect(sm.discover(document.body)[0]?.title).toBe('Callback Title');
        });

        it('defaults optional surface display flags to false', () => {
            const sm = new SurfaceManager(buildLogger().build(), {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: (element: HTMLElement) => element.dataset.title ?? '',
                    getContainer: (element: HTMLElement) => element,
                },
            });
            document.body.innerHTML = '<div data-title="Default Flags"></div>';

            expect(sm.discover(document.body)[0]).toMatchObject({ fadeable: false, showFadeToggle: false });
        });

        it('returns the container resolved by a surface definition', () => {
            const resolvedContainer = document.createElement('div');
            resolvedContainer.innerHTML = '<span data-title="Resolver Title"></span>';
            const selectorContainer = document.createElement('section');
            selectorContainer.dataset.selectorContainer = '';
            selectorContainer.appendChild(resolvedContainer);
            document.body.replaceChildren(selectorContainer);
            const sm = new SurfaceManager(buildLogger().build(), {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: (element: HTMLElement) => element.dataset.title ?? '',
                    getContainer: (element: HTMLElement) => element.parentElement ?? undefined,
                },
            });

            expect(sm.discover(document.body)[0]?.container).toBe(resolvedContainer);
        });

        it('decorates a resolved container through the optional surface hook', () => {
            document.body.innerHTML = '<div data-container><span data-title="Decorated Title"></span></div>';
            const sm = new SurfaceManager(buildLogger().build(), {
                card: {
                    titleSelector: '[data-title]',
                    getTitle: (element: HTMLElement) => element.dataset.title ?? '',
                    getContainer: (element: HTMLElement) => element.parentElement ?? undefined,
                    decorateContainer: (container: HTMLElement) => container.classList.add('decorated'),
                },
            });

            const [surface] = sm.discover(document.body);
            expect(surface?.container).toHaveClass('decorated');
        });

        it.each([
            {
                description: 'title cards',
                html: `
                    <div class="title-card"><a aria-label="Movie"></a></div>
                `,
                expected: false,
            },
            {
                description: 'search cards',
                html: `
                    <div data-uia="standard-card" aria-label="Movie"></div>
                `,
                expected: false,
            },
            {
                description: 'mini-modal surfaces',
                html: `
                    <div class="previewModal--wrapper mini-modal">
                        <div class="previewModal--player_container">
                            <img alt="Movie Title">
                        </div>
                    </div>
                `,
                expected: true,
            },
            {
                description: 'detail-modal surfaces',
                html: `
                    <div class="previewModal--wrapper detail-modal">
                        <div class="previewModal--player_container">
                            <img alt="Movie Title">
                        </div>
                    </div>
                `,
                expected: false,
            },
        ])('sets showFadeToggle to $expected for $description', ({ html, expected }) => {
            expect(discover(html)[0]?.showFadeToggle).toBe(expected);
        });
    });

    describe('Netflix More Like This title extraction', () => {
        function extract(html: string): string | undefined {
            document.body.innerHTML = html;
            const tile = document.querySelector<HTMLElement>('.titleCard--container');
            if (!tile) throw new Error('fixture tile missing');
            return extractNetflixMoreLikeThisTitle(tile);
        }

        it('prefers the tile aria-label over the artwork alt', () => {
            expect(
                extract(`
                    <div class="titleCard--container" aria-label="Caramelo">
                        <div class="titleCard-imageWrapper"><img alt="Wrong"></div>
                    </div>
                `)
            ).toBe('Caramelo');
        });

        it('falls back to the artwork alt when the label is missing', () => {
            expect(
                extract(`
                    <div class="titleCard--container">
                        <div class="titleCard-imageWrapper"><img alt="Alt Only Title"></div>
                    </div>
                `)
            ).toBe('Alt Only Title');
        });

        it('falls back to the artwork alt when the label is whitespace-only', () => {
            expect(
                extract(`
                    <div class="titleCard--container" aria-label="   ">
                        <div class="titleCard-imageWrapper"><img alt="Alt Only Title"></div>
                    </div>
                `)
            ).toBe('Alt Only Title');
        });

        it('trims the aria-label and artwork alt', () => {
            expect(
                extract(`
                    <div class="titleCard--container" aria-label="  Caramelo  ">
                        <div class="titleCard-imageWrapper"><img alt="Other"></div>
                    </div>
                `)
            ).toBe('Caramelo');
            expect(
                extract(`
                    <div class="titleCard--container">
                        <div class="titleCard-imageWrapper"><img alt="  Alt Only Title  "></div>
                    </div>
                `)
            ).toBe('Alt Only Title');
        });

        it('returns undefined when neither the label nor the artwork alt is usable', () => {
            expect(
                extract(`
                    <div class="titleCard--container" aria-label="   ">
                        <div class="titleCard-imageWrapper"><img alt="   "></div>
                    </div>
                `)
            ).toBeUndefined();
            expect(extract('<div class="titleCard--container"></div>')).toBeUndefined();
        });
    });

    describe('Netflix More Like This surfaces', () => {
        function discoverMoreLikeThis(html: string) {
            document.body.innerHTML = html;
            return new SurfaceManager(buildLogger().build(), NETFLIX_SURFACES).discover(document.body);
        }

        it('discovers a tile with browse-card flags and the artwork container', () => {
            const [surface] = discoverMoreLikeThis(`
                <div class="moreLikeThis--wrapper">
                    <div class="titleCard--container" aria-label="Caramelo">
                        <div class="titleCard-imageWrapper"><img alt="Caramelo"></div>
                    </div>
                </div>
            `);
            expect(surface).toMatchObject({ title: 'Caramelo', fadeable: true, showFadeToggle: false });
            expect(surface?.container).toBe(document.querySelector('.titleCard-imageWrapper'));
        });

        it('discovers a tile from the artwork alt when the label is missing', () => {
            const [surface] = discoverMoreLikeThis(`
                <div class="moreLikeThis--wrapper">
                    <div class="titleCard--container">
                        <div class="titleCard-imageWrapper"><img alt="Alt Only Title"></div>
                    </div>
                </div>
            `);
            expect(surface?.title).toBe('Alt Only Title');
        });

        it('anchors to the tile itself when the image wrapper is missing', () => {
            const [surface] = discoverMoreLikeThis(`
                <div class="moreLikeThis--wrapper">
                    <div class="titleCard--container" aria-label="No Wrapper">
                        <img alt="No Wrapper">
                    </div>
                </div>
            `);
            expect(surface?.container).toBe(document.querySelector('.titleCard--container'));
        });

        it('does not discover a tile without a usable label or alt', () => {
            expect(
                discoverMoreLikeThis(`
                    <div class="moreLikeThis--wrapper">
                        <div class="titleCard--container" aria-label="   ">
                            <div class="titleCard-imageWrapper"><img alt="   "></div>
                        </div>
                    </div>
                `)
            ).toEqual([]);
        });

        it('does not discover titleCard--container markup outside the More Like This wrapper', () => {
            expect(
                discoverMoreLikeThis(`
                    <div class="previewModal--wrapper detail-modal">
                        <div class="titleCard--container" aria-label="Hero">
                            <div class="titleCard-imageWrapper"><img alt="Hero"></div>
                        </div>
                    </div>
                `)
            ).toEqual([]);
        });
    });

    describe('HBO Max surfaces', () => {
        it('marks show tiles as fadeable toggle surfaces', () => {
            document.body.innerHTML = `
                <div class="hbo-card">
                    <a data-testid="movie_tile" data-sonic-type="show" aria-label="Movie. 1 of 20."></a>
                </div>
            `;

            const [surface] = new SurfaceManager(buildLogger().build(), HBO_MAX_SURFACES).discover(document.body);
            expect(surface).toMatchObject({ title: 'Movie', fadeable: true, showFadeToggle: true });
        });

        it.each([
            ['\u2066\u2068Peacemaker\u2069\u2069. \u20682 of 20\u2069\u2069', 'Peacemaker'],
            ['Mr. & Mrs. Smith. 1 of 20.', 'Mr. & Mrs. Smith'],
            ['Outcry. 8 of 20. Just Added', 'Outcry'],
            ['Dune: Part Two. 1 of 20. Top Ten', 'Dune: Part Two'],
            ['Signal. 8 of 20. New Episodes. Top Ten', 'Signal'],
            ['The Pitt. 12 of 20. S3 Coming Soon', 'The Pitt'],
            ['The Gilded Age. 16 of 20. New Episode. Season Finale', 'The Gilded Age'],
            ['Rooster. Row 1 of 8, Column 1 of 4', 'Rooster'],
            ['Watch Peacemaker. Season 1, Episode 2: Best Friends for Never. 1 of 2.', 'Peacemaker'],
            ['Watch Mel Brooks: The 99 Year Old Man!, Episode 2. 2 of 2.', 'Mel Brooks: The 99 Year Old Man!'],
            ['Number 1: House of the Dragon. 1 of 10.', 'House of the Dragon'],
            ['Number 1: House of the Dragon. 1 of 10. Top Ten', 'House of the Dragon'],
        ])('extracts a title from a supported HBO Max label: "%s"', (ariaLabel, expected) => {
            const tile = document.createElement('a');
            tile.dataset.sonicType = ariaLabel.startsWith('Watch ') ? 'video' : 'show';
            tile.setAttribute('aria-label', ariaLabel);
            expect(extractHboMaxTitle(tile)).toBe(expected);
        });

        it('applies the HBO Top 10 positioning class to a ranked tile container', () => {
            document.body.innerHTML = `
                <div class="hbo-card">
                    <a data-testid="ranked_tile" data-sonic-type="show" aria-label="Number 1: House of the Dragon. 1 of 10."></a>
                </div>
            `;

            const [surface] = new SurfaceManager(buildLogger().build(), HBO_MAX_SURFACES).discover(document.body);
            expect(surface?.title).toBe('House of the Dragon');
            expect(surface?.container.classList.contains('fm-hbo-top-10')).toBe(true);
        });

        it.each(['video', 'sport', 'topical'])('ignores unsupported HBO Max tile types: %s', (type: string) => {
            document.body.innerHTML = `<a data-testid="id_tile" data-sonic-type="${type}" aria-label="Title. 1 of 20."></a>`;
            expect(new SurfaceManager(buildLogger().build(), HBO_MAX_SURFACES).discover(document.body)).toEqual([]);
        });

        it('extracts no HBO Max title when the tile has no sonic-type', () => {
            // The manager selector requires data-sonic-type, but extractHboMaxTitle is also
            // called directly, where a missing attribute must not read as a supported type.
            const tile = document.createElement('a');
            tile.setAttribute('aria-label', 'Title. 1 of 20.');

            expect(extractHboMaxTitle(tile)).toBeUndefined();
        });

        it.each([
            ['a missing aria-label', undefined],
            ['a label without card-position metadata', 'Title'],
            ['incomplete card-position metadata', 'Title. 1 of'],
            ['a malformed Continue Watching season label', 'Watch Promo. Season 1st Look. 1 of 2.'],
            ['a decimal Continue Watching season label', 'Watch Promo. Season 1.5. 1 of 2.'],
            ['a malformed Continue Watching episode label', 'Watch Promo. Episode 2nd Look. 1 of 2.'],
            ['a time-like Continue Watching episode label', 'Watch Promo. Episode 2:30. 1 of 2.'],
        ])('does not discover HBO Max tiles with unparseable labels: %s', (_description, ariaLabel) => {
            const tile = document.createElement('a');
            tile.dataset.testid = 'id_tile';
            tile.dataset.sonicType = ariaLabel?.startsWith('Watch ') ? 'video' : 'movie';
            if (ariaLabel !== undefined) tile.setAttribute('aria-label', ariaLabel);
            document.body.replaceChildren(tile);

            expect(extractHboMaxTitle(tile)).toBeUndefined();
            expect(new SurfaceManager(buildLogger().build(), HBO_MAX_SURFACES).discover(document.body)).toEqual([]);
        });
    });

    describe('Disney+ surfaces', () => {
        it('ignores a maturity-rating image alt when extracting a Disney+ title', () => {
            const tile = document.createElement('a');
            tile.setAttribute(
                'aria-label',
                'Subtitles Available Badge The Artful Dodger Hulu Original Series Rated 16+ Released 2023. Drama, Action and Adventure genre. Select for details on this title.'
            );
            tile.innerHTML = `
                <img alt="">
                <div data-testid="set-item-rating"><img alt="16+"></div>
            `;

            expect(extractDisneyPlusTitle(tile)).toBe('The Artful Dodger');
        });

        it.each([
            [
                'A Marvel Television Special Presentation \u2014 The Punisher: One Last Kill',
                'The Punisher: One Last Kill',
            ],
            ["Marvel Studios' The Avengers", 'The Avengers'],
            ['Star Wars: The Phantom Menace (Episode I)', 'Star Wars: Episode I - The Phantom Menace'],
            ['Star Wars: Attack of the Clones (Episode II)', 'Star Wars: Episode II - Attack of the Clones'],
        ])('canonicalizes the Disney+ title %s', (input, expected) => {
            const tile = document.createElement('a');
            tile.innerHTML = `<img alt="${input}">`;

            expect(extractDisneyPlusTitle(tile)).toBe(expected);
        });

        it.each([
            ['The Avengers', "New Movie Badge Marvel Studios' The Avengers Rated 12+"],
            ['The Devil Wears Prada 2', 'New Movie Badge The Devil Wears Prada 2 Rated 12+'],
            ['Furious', 'Hulu Original Series New Episode Badge Furious Rated 18+'],
            ['BLEACH: Thousand-Year Blood War', 'New Episode Badge BLEACH: Thousand-Year Blood War Rated 16+'],
            ['The Bear', 'Hulu Original Series Subtitles Available Badge The Bear'],
        ])('extracts the clean Disney+ title for %s', (title, ariaLabel) => {
            const tile = document.createElement('a');
            tile.setAttribute('aria-label', ariaLabel);
            tile.innerHTML = `<img alt=""><img alt="${title}">`;

            expect(extractDisneyPlusTitle(tile)).toBe(title);
        });

        it.each([
            [
                'Subtitles Available Badge Avatar: Fire and Ash Rated 12+ Released 2025. Action and Adventure Select for details on this title.',
                'Avatar: Fire and Ash',
            ],
            ['New Movie Badge The Devil Wears Prada 2 Select for details on this title.', 'The Devil Wears Prada 2'],
            ['New Movie The Movie Select for details on this title.', 'New Movie The Movie'],
            ['New Series The Series Select for details on this title.', 'New Series The Series'],
            ['New Episode Badge Furious Hulu Original Series Select for details on this title.', 'Furious'],
            ['New Season Peppa Pig Select for details on this title.', 'Peppa Pig'],
            ['New Season Badge The Bear Select for details on this title.', 'The Bear'],
            ['New Episode Abbott Elementary Select for details on this title.', 'Abbott Elementary'],
            [
                "New Badge Mickey Mouse Clubhouse+: Mickey's Country Farm Select for details on this title.",
                "Mickey Mouse Clubhouse+: Mickey's Country Farm",
            ],
            [
                'Disney+ Original Subtitles Available Badge Moon Knight Rated 16+ Released 2022. Super Heroes, Action and Adventure Select for details on this title.',
                'Moon Knight',
            ],
            ['The Doomies Disney+ Original Select for details on this title.', 'The Doomies'],
            ['Adults Hulu Original Series Select for details on this title.', 'Adults'],
            ['Moana Action and Adventure Select for details on this title.', 'Moana'],
            ['Lilo & Stitch Kids and Family Select for details on this title.', 'Lilo & Stitch'],
        ])('parses a Disney+ title from an accessible-name fallback: "%s"', (ariaLabel, expected) => {
            const tile = document.createElement('a');
            tile.setAttribute('aria-label', ariaLabel);
            tile.innerHTML = '<img alt="">';

            expect(extractDisneyPlusTitle(tile)).toBe(expected);
        });

        it.each([
            undefined,
            'LIVE Started 47 minutes ago Senior League Baseball Choose Feed Entry',
            'Upcoming 09/08 | 8:00pm New York XIST vs. Michigan Hybrid',
            'Avatar: Fire and Ash',
            'Select for details on this title.',
        ])('rejects unsupported Disney+ accessible-name fallbacks: "%s"', (ariaLabel: string | undefined) => {
            const tile = document.createElement('a');
            if (ariaLabel !== undefined) tile.setAttribute('aria-label', ariaLabel);
            tile.innerHTML = '<img alt="">';

            expect(extractDisneyPlusTitle(tile)).toBeUndefined();
        });

        it('uses the shelf-card parent as the fadeable Disney+ overlay container', () => {
            document.body.innerHTML = `
                <div data-testid="set-shelf-item">
                    <a data-testid="set-item" data-item-id="id" href="//en-gb/browse/entity-id"
                       aria-label="Loki Disney+ Original Select for details on this title.">
                        <img alt="Loki">
                    </a>
                </div>
            `;

            const [surface] = new SurfaceManager(buildLogger().build(), DISNEY_PLUS_SURFACES).discover(document.body);
            expect(surface).toMatchObject({ title: 'Loki', fadeable: true, showFadeToggle: true });
            expect(surface?.container).toBe(document.querySelector('[data-testid="set-shelf-item"]'));
        });

        it.each([
            {
                description: 'the shelf pagination spy container',
                containerHtml: `
                    <div data-testid="set-shelf-item-shelf-pagination-spy">
                        <span data-testid="cw-set-item-wrapper">
                            <a data-testid="set-item" href="/play/title-id"><img alt=""></a>
                            <a data-testid="cw-set-item-metadata" href="/browse/entity-title-id">
                                <div>9m remaining</div><div>How I Met Your Mother</div>
                            </a>
                        </span>
                    </div>
                `,
                containerSelector: '[data-testid="set-shelf-item-shelf-pagination-spy"]',
            },
            {
                description: 'the standard shelf container',
                containerHtml: `
                    <div data-testid="set-shelf-item">
                        <span data-testid="cw-set-item-wrapper">
                            <a data-testid="set-item" href="/play/title-id"><img alt=""></a>
                            <a data-testid="cw-set-item-metadata" href="/browse/entity-title-id">
                                <div>9m remaining</div><div>How I Met Your Mother</div>
                            </a>
                        </span>
                    </div>
                `,
                containerSelector: '[data-testid="set-shelf-item"]',
            },
        ])('discovers a Continue Watching title from $description', ({ containerHtml, containerSelector }) => {
            document.body.innerHTML = `
                <section data-testid="set-section" data-set-style="continue_watching">
                    ${containerHtml}
                </section>
            `;

            const logger = buildLogger().build();
            const [surface] = new SurfaceManager(logger, DISNEY_PLUS_SURFACES).discover(document.body);
            expect(surface).toMatchObject({ title: 'How I Met Your Mother', fadeable: true, showFadeToggle: true });
            expect(surface?.container).toBe(document.querySelector(containerSelector));
            expect(logger.warn).not.toHaveBeenCalled();
        });
    });
});
