import { describe, expect, it } from 'vitest';
import { validateLlpin, type LlpinValidationResult } from './llpin';

function summary(result: LlpinValidationResult) {
  return result.errors.map(({ code, field }) => ({ code, field }));
}

describe('validateLlpin - valid identifiers', () => {
  it('accepts and decodes a canonical LLPIN', () => {
    expect(validateLlpin('AAB-1234')).toEqual({
      kind: 'LLPIN',
      raw: 'AAB-1234',
      normalized: 'AAB-1234',
      valid: true,
      errors: [],
      details: {
        series: 'AAB',
        serialNumber: '1234',
        formatted: 'AAB-1234',
      },
    });
  });

  it('accepts lowercase input with surrounding whitespace', () => {
    expect(validateLlpin('  aab-1234  ')).toEqual({
      kind: 'LLPIN',
      raw: '  aab-1234  ',
      normalized: 'AAB-1234',
      valid: true,
      errors: [],
      details: {
        series: 'AAB',
        serialNumber: '1234',
        formatted: 'AAB-1234',
      },
    });
  });

  it.each([
    ['AAA-0000', 'AAA', '0000'],
    ['ZZZ-0001', 'ZZZ', '0001'],
    ['ZZZ-9999', 'ZZZ', '9999'],
  ])('treats any four digits of %s as a serial number', (input, series, serialNumber) => {
    const result = validateLlpin(input);

    expect(result).toMatchObject({
      valid: true,
      errors: [],
      details: { series, serialNumber, formatted: input },
    });
  });
});

describe('validateLlpin - input problems', () => {
  it('rejects an empty input', () => {
    expect(validateLlpin('')).toEqual({
      kind: 'LLPIN',
      raw: '',
      normalized: '',
      valid: false,
      errors: [{ code: 'EMPTY_INPUT', field: 'input', message: 'Enter an LLPIN.' }],
      details: null,
    });
  });

  it('treats whitespace-only input as empty', () => {
    const result = validateLlpin(' \t ');

    expect(result).toMatchObject({ raw: ' \t ', normalized: '', valid: false, details: null });
    expect(summary(result)).toEqual([{ code: 'EMPTY_INPUT', field: 'input' }]);
  });

  it('reports unexpected characters and stops before format checks', () => {
    const result = validateLlpin('AA@-1234');

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe('AA@-1234');
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([{ code: 'INVALID_CHARACTERS', field: 'input' }]);
    expect(result.errors[0].message).toContain('"@"');
  });

  it('rejects an internal space instead of trimming or removing it', () => {
    const result = validateLlpin('AAB -1234');

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe('AAB -1234');
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([{ code: 'INVALID_CHARACTERS', field: 'input' }]);
    expect(result.errors[0].message).toContain('" "');
  });
});

describe('validateLlpin - hyphen rules', () => {
  it('reports a missing hyphen with the corrected format', () => {
    const result = validateLlpin('AAB1234');

    expect(result).toEqual({
      kind: 'LLPIN',
      raw: 'AAB1234',
      normalized: 'AAB1234',
      valid: false,
      errors: [
        {
          code: 'LLPIN_MISSING_HYPHEN',
          field: 'hyphen',
          message: 'LLPIN must include a hyphen after the 3-letter series: "AAB-1234".',
        },
      ],
      details: null,
    });
  });

  it('suggests the canonical hyphenated form for lowercase missing-hyphen input', () => {
    const result = validateLlpin('  aab1234  ');

    expect(result.normalized).toBe('AAB1234');
    expect(summary(result)).toEqual([{ code: 'LLPIN_MISSING_HYPHEN', field: 'hyphen' }]);
    expect(result.errors[0].message).toContain('"AAB-1234"');
  });

  it('also reports invalid parts when the hyphen is missing from a 7-character input', () => {
    const result = validateLlpin('AAB12B4');

    expect(result.valid).toBe(false);
    expect(summary(result)).toEqual([
      { code: 'LLPIN_MISSING_HYPHEN', field: 'hyphen' },
      { code: 'LLPIN_INVALID_SERIAL_NUMBER', field: 'serialNumber' },
    ]);
    expect(result.errors[1].message).toContain('"12B4"');
  });

  it('reports a missing hyphen plus a length error when no hyphenated form has 8 characters', () => {
    const result = validateLlpin('AAB123');

    expect(result.valid).toBe(false);
    expect(summary(result)).toEqual([
      { code: 'LLPIN_MISSING_HYPHEN', field: 'hyphen' },
      { code: 'LLPIN_INVALID_LENGTH', field: 'length' },
    ]);
    expect(result.errors[1].message).toContain('8');
    expect(result.errors[1].message).toContain('6');
  });

  it.each([
    ['AA-B1234', ['LLPIN_INVALID_HYPHEN']],
    ['AAB--1234', ['LLPIN_INVALID_HYPHEN', 'LLPIN_INVALID_LENGTH']],
    ['AAB-12-34', ['LLPIN_INVALID_HYPHEN', 'LLPIN_INVALID_LENGTH']],
    ['-AAB1234', ['LLPIN_INVALID_HYPHEN']],
  ])('rejects misplaced or repeated hyphens in %s', (input, codes) => {
    const result = validateLlpin(input);

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe(input);
    expect(result.details).toBeNull();
    expect(result.errors.map((error) => error.code)).toEqual(codes);
    expect(result.errors[0].field).toBe('hyphen');
  });

  it.each([
    ['AAB-123', '7'],
    ['AAB-12345', '9'],
  ])('rejects %s because a hyphenated LLPIN must have 8 characters', (input, length) => {
    const result = validateLlpin(input);

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe(input);
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([{ code: 'LLPIN_INVALID_LENGTH', field: 'length' }]);
    expect(result.errors[0].message).toContain('8');
    expect(result.errors[0].message).toContain(length);
    expect(result.errors[0].message).toContain('AAA-1234');
  });
});

describe('validateLlpin - segment errors', () => {
  it.each(['1AB-1234', 'A1B-1234', 'AB1-1234'])(
    'rejects %s because the series is not three letters',
    (input) => {
      const result = validateLlpin(input);

      expect(result.valid).toBe(false);
      expect(result.normalized).toBe(input);
      expect(result.details).toBeNull();
      expect(summary(result)).toEqual([{ code: 'LLPIN_INVALID_SERIES', field: 'series' }]);
      expect(result.errors[0].message).toContain(`"${input.slice(0, 3)}"`);
    },
  );

  it('rejects a serial number that is not four digits', () => {
    const result = validateLlpin('AAB-12B4');

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe('AAB-12B4');
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([
      { code: 'LLPIN_INVALID_SERIAL_NUMBER', field: 'serialNumber' },
    ]);
    expect(result.errors[0].message).toContain('"12B4"');
  });

  it('reports both failing segments in a single pass', () => {
    const result = validateLlpin('12A-34B6');

    expect(result.valid).toBe(false);
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([
      { code: 'LLPIN_INVALID_SERIES', field: 'series' },
      { code: 'LLPIN_INVALID_SERIAL_NUMBER', field: 'serialNumber' },
    ]);
  });
});
