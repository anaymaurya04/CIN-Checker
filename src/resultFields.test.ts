import { describe, expect, it } from 'vitest';
import { getResultFields } from './resultFields';
import { checkIdentifier, validateCin, validateLlpin } from './validation';

const CURRENT_YEAR = 2026;

describe('getResultFields', () => {
  it('returns every decoded CIN detail field', () => {
    expect(getResultFields(validateCin('L17110MH1973PLC019786', { currentYear: CURRENT_YEAR }))).toEqual([
      { label: 'Listing status', value: 'Listed' },
      { label: 'Industry code', value: '17110' },
      { label: 'State code', value: 'MH' },
      { label: 'State name', value: 'Maharashtra' },
      { label: 'Incorporation year', value: '1973' },
      { label: 'Company type', value: 'PLC' },
      { label: 'Company type name', value: 'Public Limited Company' },
      { label: 'Registration number', value: '019786' },
    ]);
  });

  it('returns every decoded LLPIN detail field', () => {
    expect(getResultFields(validateLlpin('AAB-1234'))).toEqual([
      { label: 'Series', value: 'AAB' },
      { label: 'Serial number', value: '1234' },
      { label: 'Formatted LLPIN', value: 'AAB-1234' },
    ]);
  });

  it('returns no decoded fields for invalid or unrecognised results', () => {
    expect(getResultFields(validateCin('L17110ZZ1973PLC019786', { currentYear: CURRENT_YEAR }))).toEqual([]);
    expect(getResultFields(validateLlpin('AAB1234'))).toEqual([]);
    expect(getResultFields(checkIdentifier('HELLO'))).toEqual([]);
  });
});
