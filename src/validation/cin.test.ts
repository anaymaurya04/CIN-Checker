import { describe, expect, it } from 'vitest';
import { validateCin, type CinValidationResult } from './cin';

const CURRENT_YEAR = 2026;

function summary(result: CinValidationResult) {
  return result.errors.map(({ code, field }) => ({ code, field }));
}

describe('validateCin - valid identifiers', () => {
  it('decodes a listed public limited company CIN', () => {
    expect(validateCin('L17110MH1973PLC019786', { currentYear: CURRENT_YEAR })).toEqual({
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

  it('accepts lowercase input with surrounding whitespace and decodes an unlisted private company', () => {
    expect(validateCin('  u72900tg2016ptc109999  ', { currentYear: CURRENT_YEAR })).toEqual({
      kind: 'CIN',
      raw: '  u72900tg2016ptc109999  ',
      normalized: 'U72900TG2016PTC109999',
      valid: true,
      errors: [],
      details: {
        listingStatus: 'Unlisted',
        industryCode: '72900',
        stateCode: 'TG',
        stateName: 'Telangana',
        incorporationYear: 2016,
        companyType: 'PTC',
        companyTypeName: 'Private Limited Company',
        registrationNumber: '109999',
      },
    });
  });

  it('accepts tabs and newlines around an otherwise clean CIN', () => {
    const result = validateCin('\tL17110MH1973PLC019786\n', { currentYear: CURRENT_YEAR });

    expect(result).toMatchObject({
      raw: '\tL17110MH1973PLC019786\n',
      normalized: 'L17110MH1973PLC019786',
      valid: true,
      errors: [],
    });
  });

  it.each([
    ['FLC', 'Financial Lease Company'],
    ['FTC', 'Foreign Company'],
    ['GAP', 'General Association (Public)'],
    ['GAT', 'General Association (Trust)'],
    ['GOI', 'Government of India Company'],
    ['NPL', 'Non-Profit Company (Section 8)'],
    ['OPC', 'One Person Company'],
    ['PLC', 'Public Limited Company'],
    ['PTC', 'Private Limited Company'],
    ['SGC', 'State Government Company'],
    ['ULL', 'Unlimited Liability Company'],
    ['ULT', 'Unlimited Liability (Trust)'],
  ])('accepts company type %s', (companyType, companyTypeName) => {
    const result = validateCin(`U12345MH2010${companyType}123456`, { currentYear: CURRENT_YEAR });

    expect(result).toMatchObject({
      valid: true,
      errors: [],
      details: { companyType, companyTypeName },
    });
  });

  it.each([
    ['OR', 'Odisha'],
    ['PY', 'Puducherry'],
    ['TG', 'Telangana'],
    ['UR', 'Uttarakhand'],
    ['DD', 'Daman and Diu'],
    ['DN', 'Dadra and Nagar Haveli'],
    ['LA', 'Ladakh'],
    ['PN', 'Maharashtra'],
    ['TZ', 'Tamil Nadu'],
  ])('accepts state or registrar code %s', (stateCode, stateName) => {
    const result = validateCin(`L17110${stateCode}1973PLC019786`, { currentYear: CURRENT_YEAR });

    expect(result).toMatchObject({
      valid: true,
      errors: [],
      details: { stateCode, stateName },
    });
  });

  it.each([
    {
      input: 'U77309PN2023OPC225671',
      details: {
        listingStatus: 'Unlisted',
        industryCode: '77309',
        stateCode: 'PN',
        stateName: 'Maharashtra',
        incorporationYear: 2023,
        companyType: 'OPC',
        companyTypeName: 'One Person Company',
        registrationNumber: '225671',
      },
    },
    {
      input: 'U74999TZ2022PTC039290',
      details: {
        listingStatus: 'Unlisted',
        industryCode: '74999',
        stateCode: 'TZ',
        stateName: 'Tamil Nadu',
        incorporationYear: 2022,
        companyType: 'PTC',
        companyTypeName: 'Private Limited Company',
        registrationNumber: '039290',
      },
    },
  ])('accepts FileSure example $input', ({ input, details }) => {
    expect(validateCin(input, { currentYear: CURRENT_YEAR })).toEqual({
      kind: 'CIN',
      raw: input,
      normalized: input,
      valid: true,
      errors: [],
      details,
    });
  });

  it.each([1850, 2026])('accepts incorporation year %i at the boundaries', (year) => {
    const result = validateCin(`L17110MH${year}PLC019786`, { currentYear: CURRENT_YEAR });

    expect(result).toMatchObject({ valid: true, errors: [], details: { incorporationYear: year } });
  });

  it('accepts an all-zero registration number as a structural project decision', () => {
    const result = validateCin('L17110MH1973PLC000000', { currentYear: CURRENT_YEAR });

    expect(result).toMatchObject({
      valid: true,
      errors: [],
      details: { registrationNumber: '000000' },
    });
  });

  it('uses the supplied currentYear when checking the incorporation year', () => {
    expect(validateCin('L17110MH2027PLC019786', { currentYear: 2026 }).valid).toBe(false);
    expect(validateCin('L17110MH2027PLC019786', { currentYear: 2027 }).valid).toBe(true);
  });
});

describe('validateCin - input problems', () => {
  it('rejects an empty input', () => {
    expect(validateCin('')).toEqual({
      kind: 'CIN',
      raw: '',
      normalized: '',
      valid: false,
      errors: [{ code: 'EMPTY_INPUT', field: 'input', message: 'Enter a CIN.' }],
      details: null,
    });
  });

  it('treats whitespace-only input as empty', () => {
    const result = validateCin(' \t\n ');

    expect(result).toMatchObject({ raw: ' \t\n ', normalized: '', valid: false, details: null });
    expect(summary(result)).toEqual([{ code: 'EMPTY_INPUT', field: 'input' }]);
  });

  it.each([
    ['L17110-MH-1973-PLC-019786', '25', '"-"'],
    ['L17110 MH 1973 PLC 019786', '25', '" "'],
    ['L17110-MH1973PLC019786', '22', '"-"'],
  ])('rejects internal separators in %s instead of removing them', (input, length, separator) => {
    const result = validateCin(input, { currentYear: CURRENT_YEAR });

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe(input);
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([
      { code: 'INVALID_CHARACTERS', field: 'input' },
      { code: 'CIN_INVALID_LENGTH', field: 'length' },
    ]);
    expect(result.errors[0].message).toContain(separator);
    expect(result.errors[1].message).toContain(length);
  });

  it('reports unsupported characters once each and stops before segment checks', () => {
    const result = validateCin('L17110MH1973PLC0197@_');

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe('L17110MH1973PLC0197@_');
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([{ code: 'INVALID_CHARACTERS', field: 'input' }]);
    expect(result.errors[0].message).toContain('"@"');
    expect(result.errors[0].message).toContain('"_"');
  });

  it('reports unsupported characters before a length error', () => {
    const result = validateCin('L17110MH1973PLC0197@');

    expect(result.valid).toBe(false);
    expect(summary(result)).toEqual([
      { code: 'INVALID_CHARACTERS', field: 'input' },
      { code: 'CIN_INVALID_LENGTH', field: 'length' },
    ]);
    expect(result.errors[1].message).toContain('21');
    expect(result.errors[1].message).toContain('20');
  });

  it.each([
    ['L17110MH1973PLC01978', 20],
    ['L17110MH1973PLC0197860', 22],
  ])('rejects a CIN whose length is %i instead of 21', (input, length) => {
    const result = validateCin(input);

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe(input);
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([{ code: 'CIN_INVALID_LENGTH', field: 'length' }]);
    expect(result.errors[0].message).toContain('21');
    expect(result.errors[0].message).toContain(String(length));
  });
});

describe('validateCin - segment errors', () => {
  it.each([
    {
      problem: 'an invalid prefix',
      input: 'X17110MH1973PLC019786',
      code: 'CIN_INVALID_PREFIX',
      field: 'prefix',
      messagePart: '"X"',
    },
    {
      problem: 'a foreign-company prefix (out of scope)',
      input: 'F17110MH1973PLC019786',
      code: 'CIN_INVALID_PREFIX',
      field: 'prefix',
      messagePart: '"F"',
    },
    {
      problem: 'a non-numeric industry code',
      input: 'L17A10MH1973PLC019786',
      code: 'CIN_INVALID_INDUSTRY_CODE',
      field: 'industryCode',
      messagePart: '"17A10"',
    },
    {
      problem: 'an unknown state code',
      input: 'L17110ZZ1973PLC019786',
      code: 'CIN_INVALID_STATE_CODE',
      field: 'stateCode',
      messagePart: '"ZZ"',
    },
    {
      problem: 'a state code made of digits',
      input: 'L17110121973PLC019786',
      code: 'CIN_INVALID_STATE_CODE',
      field: 'stateCode',
      messagePart: '"12"',
    },
    {
      problem: 'a non-numeric incorporation year',
      input: 'L17110MH19X3PLC019786',
      code: 'CIN_INVALID_INCORPORATION_YEAR',
      field: 'incorporationYear',
      messagePart: '"19X3"',
    },
    {
      problem: 'an incorporation year below the configured minimum',
      input: 'L17110MH1849PLC019786',
      code: 'CIN_INCORPORATION_YEAR_OUT_OF_RANGE',
      field: 'incorporationYear',
      messagePart: '1849',
    },
    {
      problem: 'an incorporation year after the current year',
      input: 'L17110MH2027PLC019786',
      code: 'CIN_INCORPORATION_YEAR_OUT_OF_RANGE',
      field: 'incorporationYear',
      messagePart: '2027',
    },
    {
      problem: 'an unknown company type',
      input: 'L17110MH1973XYZ019786',
      code: 'CIN_INVALID_COMPANY_TYPE',
      field: 'companyType',
      messagePart: '"XYZ"',
    },
    {
      problem: 'a non-numeric registration number',
      input: 'L17110MH1973PLC01978A',
      code: 'CIN_INVALID_REGISTRATION_NUMBER',
      field: 'registrationNumber',
      messagePart: '"01978A"',
    },
  ])('reports $problem', ({ input, code, field, messagePart }) => {
    const result = validateCin(input, { currentYear: CURRENT_YEAR });

    expect(result.valid).toBe(false);
    expect(result.normalized).toBe(input);
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([{ code, field }]);
    expect(result.errors[0].message).toContain(messagePart);
  });

  it('reports every failing segment in a single pass, left to right', () => {
    const result = validateCin('X17110ZZ1973XYZ01978A', { currentYear: CURRENT_YEAR });

    expect(result.valid).toBe(false);
    expect(result.details).toBeNull();
    expect(summary(result)).toEqual([
      { code: 'CIN_INVALID_PREFIX', field: 'prefix' },
      { code: 'CIN_INVALID_STATE_CODE', field: 'stateCode' },
      { code: 'CIN_INVALID_COMPANY_TYPE', field: 'companyType' },
      { code: 'CIN_INVALID_REGISTRATION_NUMBER', field: 'registrationNumber' },
    ]);
  });

  it('explains the configured year range when a year is out of range', () => {
    const result = validateCin('L17110MH1800PLC019786', { currentYear: CURRENT_YEAR });

    expect(result.errors[0].message).toContain('1850');
    expect(result.errors[0].message).toContain('2026');
  });

  it('treats year 0000 as below the configured lower bound', () => {
    const result = validateCin('L17110MH0000PLC019786', { currentYear: CURRENT_YEAR });

    expect(summary(result)).toEqual([
      { code: 'CIN_INCORPORATION_YEAR_OUT_OF_RANGE', field: 'incorporationYear' },
    ]);
    expect(result.errors[0].message).toContain('0000');
  });
});
