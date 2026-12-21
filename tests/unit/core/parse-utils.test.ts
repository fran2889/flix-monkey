/**
 * SPDX-FileCopyrightText: 2026 Fran
 * SPDX-License-Identifier: GPL-3.0-only
 */
import { describe, expect, it } from 'vitest';

import {
    assertRecord,
    isRecord,
    isValidImdbId,
    optionalArray,
    optionalImdbId,
    optionalNumber,
    optionalString,
    ParseError,
    parseRequiredItems,
    parseValidItems,
    requiredImdbId,
    requiredString,
} from '../../../src/core/parse-utils';

function parseTitle(raw: unknown): string {
    assertRecord(raw);
    return requiredString(raw, 'title');
}

describe('parse utilities', () => {
    it('is an Error named ParseError', () => {
        const error = new ParseError('expected an object');
        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe('ParseError');
        expect(error.message).toBe('expected an object');
    });

    describe('assertRecord', () => {
        it('accepts a plain object', () => {
            expect(() => assertRecord({ id: 'tt1' })).not.toThrow();
        });

        it.each([
            ['null', null],
            ['an array', []],
            ['a string', 'x'],
            ['a number', 1],
        ])('throws for %s', (_label, value) => {
            expect(() => assertRecord(value)).toThrow(ParseError);
            expect(() => assertRecord(value)).toThrow('expected an object');
        });
    });

    describe('isRecord', () => {
        it('accepts a plain object', () => expect(isRecord({ a: 1 })).toBe(true));
        it('accepts any non-array object', () => expect(isRecord(new Map())).toBe(true));
        it('rejects null', () => expect(isRecord(null)).toBe(false));
        it('rejects an array', () => expect(isRecord([])).toBe(false));
        it('rejects a primitive', () => expect(isRecord('text')).toBe(false));
    });

    describe('isValidImdbId', () => {
        it.each(['tt1', 'tt0133093', 'tt1234567890'])('accepts %s', imdbId => {
            expect(isValidImdbId(imdbId)).toBe(true);
        });

        it.each(['', 'tt', 'ttabc', 'm1', 'nm123', 'tt123abc', 'tt-123', 'TT123'])('rejects %s', imdbId => {
            expect(isValidImdbId(imdbId)).toBe(false);
        });
    });

    describe('requiredString', () => {
        it('returns a non-empty string', () => {
            expect(requiredString({ id: 'tt1' }, 'id')).toBe('tt1');
        });

        it.each([
            ['a missing field', {}],
            ['an empty string', { id: '' }],
            ['a whitespace string', { id: '   ' }],
            ['a number', { id: 1 }],
            ['null', { id: null }],
        ])('throws for %s', (_label, record) => {
            expect(() => requiredString(record, 'id')).toThrow('expected string at "id"');
        });
    });

    describe('requiredImdbId', () => {
        it('returns a valid IMDb ID', () => {
            expect(requiredImdbId({ id: 'tt0133093' }, 'id')).toBe('tt0133093');
        });

        it.each([
            ['a missing field', {}],
            ['an empty string', { id: '' }],
            ['an invalid ID', { id: 'm1' }],
            ['a person ID', { id: 'nm123' }],
            ['a trailing suffix', { id: 'tt123abc' }],
            ['a number', { id: 1 }],
            ['null', { id: null }],
        ])('throws for %s', (_label, record) => {
            expect(() => requiredImdbId(record, 'id')).toThrow(ParseError);
            expect(() => requiredImdbId(record, 'id')).toThrow('expected IMDb ID at "id"');
        });
    });

    describe('optionalString', () => {
        it('returns the string', () => expect(optionalString({ id: 'tt1' }, 'id')).toBe('tt1'));
        it('returns undefined for a missing field', () => expect(optionalString({}, 'id')).toBeUndefined());
        it('returns undefined for null', () => expect(optionalString({ id: null }, 'id')).toBeUndefined());
        it('throws for a number', () =>
            expect(() => optionalString({ id: 1 }, 'id')).toThrow('expected string at "id"'));
    });

    describe('optionalImdbId', () => {
        it('returns a valid IMDb ID', () => expect(optionalImdbId({ id: 'tt0133093' }, 'id')).toBe('tt0133093'));
        it('returns undefined for a missing field', () => expect(optionalImdbId({}, 'id')).toBeUndefined());
        it('returns undefined for null', () => expect(optionalImdbId({ id: null }, 'id')).toBeUndefined());
        it.each([
            ['an invalid ID', { id: 'm1' }],
            ['an empty string', { id: '' }],
            ['a number', { id: 1 }],
        ])('throws for %s', (_label, record) => {
            expect(() => optionalImdbId(record, 'id')).toThrow(ParseError);
            expect(() => optionalImdbId(record, 'id')).toThrow('expected IMDb ID at "id"');
        });
    });

    describe('optionalNumber', () => {
        it('returns the number', () => expect(optionalNumber({ year: 2020 }, 'year')).toBe(2020));
        it('returns undefined for a missing field', () => expect(optionalNumber({}, 'year')).toBeUndefined());
        it('returns undefined for null', () => expect(optionalNumber({ year: null }, 'year')).toBeUndefined());
        it('throws for a string', () =>
            expect(() => optionalNumber({ year: '2020' }, 'year')).toThrow('expected number at "year"'));
        it.each([Infinity, -Infinity, NaN])('throws for the non-finite number %s', value => {
            expect(() => optionalNumber({ number: value }, 'number')).toThrow('expected number at "number"');
        });
    });

    describe('optionalArray', () => {
        it('returns the array', () => expect(optionalArray({ values: [1] }, 'values')).toEqual([1]));
        it('returns undefined for a missing field', () => expect(optionalArray({}, 'values')).toBeUndefined());
        it('returns undefined for null', () => expect(optionalArray({ values: null }, 'values')).toBeUndefined());
        it('throws for a string', () =>
            expect(() => optionalArray({ values: 'x' }, 'values')).toThrow('expected array at "values"'));
    });

    describe('parseValidItems', () => {
        it('keeps parsed items and drops items whose parser throws ParseError', () => {
            expect(parseValidItems([{ title: 'A' }, null, { title: '' }, { title: 'B' }], parseTitle)).toEqual([
                'A',
                'B',
            ]);
        });

        it('returns an empty array when every item is invalid', () => {
            expect(parseValidItems([null, { title: '' }], parseTitle)).toEqual([]);
        });

        it('returns an empty array for an empty input', () => {
            expect(parseValidItems([], parseTitle)).toEqual([]);
        });

        it('rethrows a non-ParseError', () => {
            const boom = new Error('boom');
            expect(() =>
                parseValidItems([1], () => {
                    throw boom;
                })
            ).toThrow(boom);
        });
    });

    describe('parseRequiredItems', () => {
        it('keeps parsed items and drops items whose parser throws ParseError', () => {
            expect(
                parseRequiredItems([{ title: 'A' }, null, { title: 'B' }], parseTitle, 'the "titles" array')
            ).toEqual(['A', 'B']);
        });

        it('throws when every item is invalid', () => {
            expect(() => parseRequiredItems([null, { title: '' }], parseTitle, 'the "titles" array')).toThrow(
                'no valid items in the "titles" array'
            );
        });

        it('returns an empty array for an empty input', () => {
            expect(parseRequiredItems([], parseTitle, 'the "titles" array')).toEqual([]);
        });
    });
});
