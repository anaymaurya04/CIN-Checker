import { describe, expect, it } from 'vitest';
import { checkIdentifier, type CheckResult } from './check';

const CURRENT_YEAR = 2026;

function codes(result: CheckResult) {
  return result.errors.map((error) => error.code);
}

describe('checkIdentifier - automatic detection', () => {
  it('routes a 21-character identifier to CIN validation', () => {
    expect(checkIdentifier('L17110MH1973PLC019786', { currentYear: CURRENT_YEAR })).toEqual({
      kind: 'CIN',
      raw: 'L17110MH1973PLC019786',
      normalized: 'L17110MH1973PLC019786',
      valid: true,
      errors: [],
      details: {
        listingStatus: 'Listed',
        industryCode: '17110',
        stateCode: 'MH',
        stateName: 'Maharashtra',
        incorporationYear: 1973,
        companyType: 'PLC',
        companyTypeName: 'Public Limited Company',
        registrationNumber: '019786',
      },
    });
  });

  it('routes a valid LLPIN to LLPIN validation', () => {
    expect(checkIdentifier(' aab-1234 ')).toEqual({
      kind: 'LLPIN',
      raw: ' aab-1234 ',
      normalized: 'AAB-1234',
      valid: true,
      errors: [],
      details: { series: 'AAB', serialNumber: '1234', formatted: 'AAB-1234' },
    });
  });

  it.each(['', '   ', '\t\n'])('returns UNKNOWN with EMPTY_INPUT for %j', (input) => {
    expect(checkIdentifier(input)).toEqual({
      kind: 'UNKNOWN',
      raw: input,
      normalized: '',
      valid: false,
      errors: [{ code: 'EMPTY_INPUT', field: 'input', message: 'Enter a CIN or LLPIN.' }],
      details: null,
    });
  });

  it.each([
    ['L17110', 'L17110'],
    ['U12345', 'U12345'],
    ['L17110MH', 'L17110MH'],
    ['L17110MH197', 'L17110MH197'],
  ])('routes incomplete CIN %s to CIN validation', (input, normalized) => {
    const result = checkIdentifier(input, { currentYear: CURRENT_YEAR });

    expect(result.kind).toBe('CIN');
    expect(result.normalized).toBe(normalized);
    expect(codes(result)).toEqual(['CIN_INVALID_LENGTH']);
  });

  it('routes a CIN with separators to CIN validation instead of calling it an LLPIN', () => {
    const result = checkIdentifier('L17110-MH-1973-PLC-019786', { currentYear: CURRENT_YEAR });

    expect(result.kind).toBe('CIN');
    expect(result.normalized).toBe('L17110-MH-1973-PLC-019786');
    expect(codes(result)).toEqual(['INVALID_CHARACTERS', 'CIN_INVALID_LENGTH']);
  });

  it('routes a 21-character CIN-shaped value with a bad industry to CIN validation', () => {
    const result = checkIdentifier('L17A10MH1973PLC019786', { currentYear: CURRENT_YEAR });

    expect(result.kind).toBe('CIN');
    expect(codes(result)).toEqual(['CIN_INVALID_INDUSTRY_CODE']);
  });

  it('routes a CIN-shaped value with the out-of-scope F prefix to CIN validation', () => {
    const result = checkIdentifier('F17110MH1973PLC019786', { currentYear: CURRENT_YEAR });

    expect(result.kind).toBe('CIN');
    expect(codes(result)).toEqual(['CIN_INVALID_PREFIX']);
  });

  it.each(['U77309PN2023OPC225671', 'U74999TZ2022PTC039290'])(
    'auto-detects FileSure example %s as a valid CIN',
    (input) => {
      const result = checkIdentifier(input, { currentYear: CURRENT_YEAR });

      expect(result).toMatchObject({ kind: 'CIN', normalized: input, valid: true, errors: [] });
    },
  );

  it.each([
    ['LAA-1234', 'LAA-1234', true],
    ['LAA1234', 'LAA1234', false],
  ])('keeps LLPIN-shaped %s in LLPIN validation', (input, normalized, valid) => {
    const result = checkIdentifier(input);

    expect(result.kind).toBe('LLPIN');
    expect(result.normalized).toBe(normalized);
    expect(result.valid).toBe(valid);
    if (!valid) {
      expect(codes(result)).toEqual(['LLPIN_MISSING_HYPHEN']);
    }
  });

  it.each([
    ['AAB-123', 'LLPIN_INVALID_LENGTH'],
    ['AAB-1234567', 'LLPIN_INVALID_LENGTH'],
    ['AAB-12B4', 'LLPIN_INVALID_SERIAL_NUMBER'],
  ])('routes malformed LLPIN %s to LLPIN validation', (input, code) => {
    const result = checkIdentifier(input);

    expect(result.kind).toBe('LLPIN');
    expect(result.normalized).toBe(input);
    expect(codes(result)).toEqual([code]);
  });

  it.each([
    ['AAB1234', ['LLPIN_MISSING_HYPHEN']],
    ['AAB123', ['LLPIN_MISSING_HYPHEN', 'LLPIN_INVALID_LENGTH']],
    ['AAB 1234', ['INVALID_CHARACTERS']],
  ] as const)('routes malformed missing-hyphen LLPIN %s to LLPIN validation', (input, expectedCodes) => {
    const result = checkIdentifier(input);

    expect(result.kind).toBe('LLPIN');
    expect(codes(result)).toEqual(expectedCodes);
  });

  it.each(['HELLO', '1234567', 'not-an-id', 'AAB'])(
    'returns UNKNOWN with UNRECOGNISED_IDENTIFIER for %j',
    (input) => {
      const result = checkIdentifier(input);

      expect(result).toMatchObject({
        kind: 'UNKNOWN',
        raw: input,
        normalized: input.toUpperCase(),
        valid: false,
        details: null,
      });
      expect(codes(result)).toEqual(['UNRECOGNISED_IDENTIFIER']);
      expect(result.errors[0].field).toBe('input');
    },
  );
});

describe('checkIdentifier - explicit type', () => {
  it('forces CIN validation regardless of length or shape', () => {
    const result = checkIdentifier('AAB-123', { type: 'CIN' });

    expect(result.kind).toBe('CIN');
    expect(codes(result)).toEqual(['INVALID_CHARACTERS', 'CIN_INVALID_LENGTH']);
  });

  it('forces LLPIN validation regardless of length or shape', () => {
    const result = checkIdentifier('L17110MH1973PLC019786', { type: 'LLPIN' });

    expect(result.kind).toBe('LLPIN');
    expect(codes(result)).toEqual(['LLPIN_MISSING_HYPHEN', 'LLPIN_INVALID_LENGTH']);
  });

  it('keeps validator-specific empty messages when a type is forced', () => {
    expect(checkIdentifier('', { type: 'CIN' })).toMatchObject({
      kind: 'CIN',
      errors: [{ code: 'EMPTY_INPUT', message: 'Enter a CIN.' }],
    });
    expect(checkIdentifier('', { type: 'LLPIN' })).toMatchObject({
      kind: 'LLPIN',
      errors: [{ code: 'EMPTY_INPUT', message: 'Enter an LLPIN.' }],
    });
  });
});

describe('checkIdentifier - options', () => {
  it('forwards currentYear to CIN validation', () => {
    const input = 'L17110MH2027PLC019786';

    expect(codes(checkIdentifier(input, { currentYear: 2026 }))).toEqual([
      'CIN_INCORPORATION_YEAR_OUT_OF_RANGE',
    ]);
    expect(checkIdentifier(input, { currentYear: 2027 }).valid).toBe(true);
  });
});
