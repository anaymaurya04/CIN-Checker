import { findUnsupportedCharacters, normalizeInput } from './normalize';
import {
  CIN_COMPANY_TYPES,
  CIN_LENGTH,
  CIN_MIN_INCORPORATION_YEAR,
  CIN_PREFIXES,
  isCinCompanyType,
  isCinPrefix,
  isMcaStateCode,
  MCA_STATE_CODES,
} from './reference-data';
import type { ValidationError, ValidationResult } from './types';

const ALLOWED_CIN_CHARACTER = /^[A-Z0-9]$/;

export type CinErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_CHARACTERS'
  | 'CIN_INVALID_LENGTH'
  | 'CIN_INVALID_PREFIX'
  | 'CIN_INVALID_INDUSTRY_CODE'
  | 'CIN_INVALID_STATE_CODE'
  | 'CIN_INVALID_INCORPORATION_YEAR'
  | 'CIN_INCORPORATION_YEAR_OUT_OF_RANGE'
  | 'CIN_INVALID_COMPANY_TYPE'
  | 'CIN_INVALID_REGISTRATION_NUMBER';

export interface CinDetails {
  listingStatus: 'Listed' | 'Unlisted';
  industryCode: string;
  stateCode: string;
  stateName: string;
  incorporationYear: number;
  companyType: string;
  companyTypeName: string;
  registrationNumber: string;
}

export type CinValidationResult = ValidationResult<'CIN', CinErrorCode, CinDetails>;

export interface CinValidationOptions {
  /** Latest year accepted as an incorporation year. Defaults to the current calendar year. */
  currentYear?: number;
}

/**
 * Validates a Corporate Identification Number (CIN).
 *
 * Input problems (empty, unsupported characters, wrong length) stop validation
 * early. Otherwise every segment is checked and every failing segment is reported.
 */
export function validateCin(raw: string, options: CinValidationOptions = {}): CinValidationResult {
  const { normalized } = normalizeInput(raw);

  const invalid = (errors: ValidationError<CinErrorCode>[]): CinValidationResult => ({
    kind: 'CIN',
    raw,
    normalized,
    valid: false,
    errors,
    details: null,
  });

  if (normalized.length === 0) {
    return invalid([{ code: 'EMPTY_INPUT', field: 'input', message: 'Enter a CIN.' }]);
  }

  const inputErrors: ValidationError<CinErrorCode>[] = [];
  const unsupported = findUnsupportedCharacters(normalized, ALLOWED_CIN_CHARACTER);

  if (unsupported.length > 0) {
    const characters = unsupported.map((character) => JSON.stringify(character)).join(', ');
    inputErrors.push({
      code: 'INVALID_CHARACTERS',
      field: 'input',
      message: `CIN can only contain letters A-Z and digits 0-9 (no spaces or hyphens); unexpected characters: ${characters}.`,
    });
  }

  if (normalized.length !== CIN_LENGTH) {
    inputErrors.push({
      code: 'CIN_INVALID_LENGTH',
      field: 'length',
      message: `CIN must be ${CIN_LENGTH} characters with no internal spaces or hyphens; got ${normalized.length}.`,
    });
  }

  if (inputErrors.length > 0) {
    return invalid(inputErrors);
  }

  // Layout: [0] prefix | [1..5] industry | [6..7] state | [8..11] year | [12..14] type | [15..20] registration
  const prefix = normalized.slice(0, 1);
  const industryCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const yearText = normalized.slice(8, 12);
  const companyType = normalized.slice(12, 15);
  const registrationNumber = normalized.slice(15, 21);

  const errors: ValidationError<CinErrorCode>[] = [];

  const listingStatus = isCinPrefix(prefix) ? CIN_PREFIXES[prefix] : null;
  if (listingStatus === null) {
    errors.push({
      code: 'CIN_INVALID_PREFIX',
      field: 'prefix',
      message: `CIN must start with L (listed) or U (unlisted); got "${prefix}".`,
    });
  }

  if (!/^\d{5}$/.test(industryCode)) {
    errors.push({
      code: 'CIN_INVALID_INDUSTRY_CODE',
      field: 'industryCode',
      message: `Industry code (characters 2-6) must be 5 digits; got "${industryCode}".`,
    });
  }

  const stateName = isMcaStateCode(stateCode) ? MCA_STATE_CODES[stateCode] : null;
  if (stateName === null) {
    errors.push({
      code: 'CIN_INVALID_STATE_CODE',
      field: 'stateCode',
      message: `State code "${stateCode}" (characters 7-8) is not a recognised MCA state code.`,
    });
  }

  // The lower bound is a documented project decision; the upper bound defaults
  // to the current calendar year and can be overridden for deterministic tests.
  const currentYear = options.currentYear ?? new Date().getFullYear();
  const incorporationYear = /^\d{4}$/.test(yearText) ? Number(yearText) : null;
  if (incorporationYear === null) {
    errors.push({
      code: 'CIN_INVALID_INCORPORATION_YEAR',
      field: 'incorporationYear',
      message: `Incorporation year (characters 9-12) must be 4 digits; got "${yearText}".`,
    });
  } else if (incorporationYear < CIN_MIN_INCORPORATION_YEAR || incorporationYear > currentYear) {
    errors.push({
      code: 'CIN_INCORPORATION_YEAR_OUT_OF_RANGE',
      field: 'incorporationYear',
      message: `Incorporation year ${yearText} (characters 9-12) must be between ${CIN_MIN_INCORPORATION_YEAR} and ${currentYear}.`,
    });
  }

  const companyTypeName = isCinCompanyType(companyType) ? CIN_COMPANY_TYPES[companyType] : null;
  if (companyTypeName === null) {
    errors.push({
      code: 'CIN_INVALID_COMPANY_TYPE',
      field: 'companyType',
      message: `Company type "${companyType}" (characters 13-15) is not recognised. Known types: ${Object.keys(CIN_COMPANY_TYPES).join(', ')}.`,
    });
  }

  if (!/^\d{6}$/.test(registrationNumber)) {
    errors.push({
      code: 'CIN_INVALID_REGISTRATION_NUMBER',
      field: 'registrationNumber',
      message: `Registration number (characters 16-21) must be 6 digits; got "${registrationNumber}".`,
    });
  }

  if (
    errors.length > 0 ||
    listingStatus === null ||
    stateName === null ||
    incorporationYear === null ||
    companyTypeName === null
  ) {
    return invalid(errors);
  }

  return {
    kind: 'CIN',
    raw,
    normalized,
    valid: true,
    errors: [],
    details: {
      listingStatus,
      industryCode,
      stateCode,
      stateName,
      incorporationYear,
      companyType,
      companyTypeName,
      registrationNumber,
    },
  };
}
