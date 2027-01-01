/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { describe, expect, it } from 'vitest';

import { CONFIG_FIELDS } from '../../../../../src/core/config/index';
import { buildOverlayStyles, isOverlayCorner, OVERLAY_CORNERS } from '../../../../../src/core/ui/overlay-styles';

describe('buildOverlayStyles', () => {
    it('recognizes only the four overlay corners', () => {
        expect(isOverlayCorner('top-left')).toBe(true);
        expect(isOverlayCorner('top-right')).toBe(true);
        expect(isOverlayCorner('bottom-left')).toBe(true);
        expect(isOverlayCorner('bottom-right')).toBe(true);
        expect(isOverlayCorner('middle')).toBe(false);
    });

    it('matches the overlay corner select options', () => {
        const field = CONFIG_FIELDS.find(entry => entry.key === 'overlayCorner');
        if (field?.type !== 'select') throw new Error('Missing overlayCorner select field');

        expect(field.options.map(option => (typeof option === 'string' ? option : option[0]))).toEqual(OVERLAY_CORNERS);
    });

    it('builds bottom-corner positioning and direction', () => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: 'bottom-right',
            top10Selectors: [],
            top10Offset: '50%',
        });

        expect(css).toContain('bottom:6px;right:6px;');
        expect(css).toContain('flex-direction: column-reverse');
    });

    it('offsets configured Top 10 selectors on left corners', () => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: 'top-left',
            top10Selectors: ['.ranked'],
            top10Offset: '30%',
        });

        expect(css).toContain('.ranked .fm-rating-overlay');
        expect(css).toContain('left: calc(30% + 6px)');
    });

    it('treats an absent Top 10 selector list as an empty list', () => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: 'top-left',
            top10Selectors: undefined,
        });

        expect(css).not.toContain('left: calc(');
    });

    it('uses the default Top 10 offset when the configured offset is absent', () => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: 'top-left',
            top10Selectors: ['.ranked'],
            top10Offset: undefined,
        });

        expect(css).toContain('left: calc(50% + 6px)');
    });

    it.each([
        ['top-left', '50%'],
        ['bottom-left', '50%'],
        ['top-left', '30%'],
        ['bottom-left', '30%'],
    ])('offsets Top 10 selectors for %s corners', (corner: string, top10Offset: string) => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: corner as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right',
            top10Selectors: ['.custom-top-10', '[data-uia="custom-ranked-card"]'],
            top10Offset,
        });

        expect(css).toContain('.custom-top-10 .fm-rating-overlay');
        expect(css).toContain('[data-uia="custom-ranked-card"] .fm-rating-overlay');
        expect(css).toContain(`left: calc(${top10Offset} + 6px)`);
    });

    it.each(['top-right', 'bottom-right'])('does not offset Top 10 selectors for %s corners', (corner: string) => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: corner as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right',
            top10Selectors: ['.custom-top-10', '[data-uia="custom-ranked-card"]'],
        });

        expect(css).not.toContain('.custom-top-10 .fm-rating-overlay');
        expect(css).not.toContain('[data-uia="custom-ranked-card"] .fm-rating-overlay');
    });

    it.each(['top-right', 'bottom-right'])('right-aligns the ratings wrapper for %s corners', (corner: string) => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: corner as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right',
        });

        expect(css).toMatch(
            new RegExp(`\\.fm-rating-overlay\\.fm-${corner}\\s+\\.fm-ratings-wrapper[^}]*align-items:\\s*flex-end;`)
        );
    });

    it.each(['top-left', 'bottom-left'])('left-aligns the ratings wrapper for %s corners', (corner: string) => {
        const css = buildOverlayStyles({
            overlayClass: 'fm-rating-overlay',
            corner: corner as 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right',
        });

        expect(css).toMatch(/\.fm-rating-overlay \.fm-ratings-wrapper\s*\{[^}]*align-items:\s*flex-start;/);
        expect(css).not.toMatch(
            new RegExp(`\\.fm-rating-overlay\\.fm-${corner}\\s+\\.fm-ratings-wrapper[^}]*align-items:\\s*flex-end;`)
        );
    });

    it('includes base overlay and fade toggle styles', () => {
        const css = buildOverlayStyles({ overlayClass: 'fm-rating-overlay', corner: 'top-left' });

        expect(css).toContain('.fm-rating-overlay > *');
        expect(css).toContain('.fm-faded { opacity: 0.30; transition: opacity 0.2s; }');
        expect(css).toContain('.fm-rating-overlay .fm-fade-toggle');
        expect(css).toContain('.fm-rating-overlay:hover .fm-fade-toggle');
    });

    it('keeps the overlay noninteractive while direct badges and links remain interactive', () => {
        const css = buildOverlayStyles({ overlayClass: 'fm-rating-overlay', corner: 'top-left' });

        expect(css).toMatch(/\.fm-rating-overlay\s*\{[^}]*pointer-events: none;/);
        expect(css).toMatch(/\.fm-rating-overlay > \*\s*\{[^}]*pointer-events: auto;/);
        expect(css).toMatch(/\.fm-rating-overlay\s+\.fm-rating-badge[^}]*cursor:\s*default;/);
    });
});
