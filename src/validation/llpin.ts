import { findUnsupportedCharacters, normalizeInput } from './normalize';
import {
  LLPIN_HYPHEN_INDEX,
  LLPIN_LENGTH,
  LLPIN_SEPARATOR,
  LLPIN_SERIES_LENGTH,
} from './reference-data';
import type { ValidationError, ValidationResult } from './types';

const ALLOWED_LLPIN_CHARACTER = /^[A-Z0-9-]$/;
const LLPIN_FORMAT = 'AAA-1234';

export type LlpinErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_CHARACTERS'
  | 'LLPIN_MISSING_HYPHEN'
  | 'LLPIN_INVALID_HYPHEN'
  | 'LLPIN_INVALID_LENGTH'
  | 'LLPIN_INVALID_SERIES'
  | 'LLPIN_INVALID_SERIAL_NUMBER';

export interface LlpinDetails {
  /** First 3 letters, e.g. "AAB". */
  series: string;
  /** Last 4 digits, e.g. "1234". Kept as a string to preserve leading zeros. */
  serialNumber: string;
  /** Canonical display form, e.g. "AAB-1234". */
  formatted: string;
}

export type LlpinValidationResult = ValidationResult<'LLPIN', LlpinErrorCode, LlpinDetails>;

function validateSegments(series: string, serialNumber: string): ValidationError<LlpinErrorCode>[] {
  const errors: ValidationError<LlpinErrorCode>[] = [];

  if (!/^[A-Z]{3}$/.test(series)) {
    errors.push({
      code: 'LLPIN_INVALID_SERIES',
      field: 'series',
      message: `The first 3 characters of an LLPIN (the series) must be letters A-Z; got "${series}".`,
    });
  }

  if (!/^\d{4}$/.test(serialNumber)) {
    errors.push({
      code: 'LLPIN_INVALID_SERIAL_NUMBER',
      field: 'serialNumber',
      message: `The last 4 characters of an LLPIN (the serial number) must be digits 0-9; got "${serialNumber}".`,
    });
  }

  return errors;
}

/**
 * Validates a Limited Liability Partnership Identification Number (LLPIN):
 * a 3-letter series, a required hyphen, and a 4-digit serial number (AAA-1234).
 */
export function validateLlpin(raw: string): LlpinValidationResult {
  const { normalized } = normalizeInput(raw);

  const invalid = (errors: ValidationError<LlpinErrorCode>[]): LlpinValidationResult => ({
    kind: 'LLPIN',
    raw,
    normalized,
    valid: false,
    errors,
    details: null,
  });

  if (normalized.length === 0) {
    return invalid([{ code: 'EMPTY_INPUT', field: 'input', message: 'Enter an LLPIN.' }]);
  }

  const unsupported = findUnsupportedCharacters(normalized, ALLOWED_LLPIN_CHARACTER);

  if (unsupported.length > 0) {
    const characters = unsupported.map((character) => JSON.stringify(character)).join(', ');
    return invalid([
      {
        code: 'INVALID_CHARACTERS',
        field: 'input',
        message: `LLPIN can only contain letters A-Z, digits 0-9 and a hyphen; unexpected characters: ${characters}.`,
      },
    ]);
  }

  const hyphenPositions = [...normalized]
    .map((character, index) => (character === LLPIN_SEPARATOR ? index : -1))
    .filter((index) => index !== -1);

  if (hyphenPositions.length === 0) {
    const errors: ValidationError<LlpinErrorCode>[] = [
      {
        code: 'LLPIN_MISSING_HYPHEN',
        field: 'hyphen',
        message: `LLPIN must include a hyphen after the 3-letter series: "${normalized.slice(0, LLPIN_SERIES_LENGTH)}-${normalized.slice(LLPIN_SERIES_LENGTH)}".`,
      },
    ];

    // With the hyphen restored, a 7-character input has the expected 8-character shape.
    if (normalized.length === LLPIN_LENGTH - 1) {
      errors.push(
        ...validateSegments(
          normalized.slice(0, LLPIN_SERIES_LENGTH),
          normalized.slice(LLPIN_SERIES_LENGTH),
        ),
      );
    } else {
      errors.push({
        code: 'LLPIN_INVALID_LENGTH',
        field: 'length',
        message: `LLPIN must be ${LLPIN_LENGTH} characters in the format ${LLPIN_FORMAT} (including the hyphen); got ${normalized.length} without a hyphen.`,
      });
    }

    return invalid(errors);
  }

  const hasCanonicalHyphen =
    hyphenPositions.length === 1 && hyphenPositions[0] === LLPIN_HYPHEN_INDEX;

  if (!hasCanonicalHyphen) {
    const errors: ValidationError<LlpinErrorCode>[] = [
      {
        code: 'LLPIN_INVALID_HYPHEN',
        field: 'hyphen',
        message: `Use exactly one hyphen after the 3-letter series, in the format ${LLPIN_FORMAT}.`,
      },
    ];

    if (normalized.length !== LLPIN_LENGTH) {
      errors.push({
        code: 'LLPIN_INVALID_LENGTH',
        field: 'length',
        message: `LLPIN must be ${LLPIN_LENGTH} characters in the format ${LLPIN_FORMAT} (including the hyphen); got ${normalized.length}.`,
      });
    }

    return invalid(errors);
  }

  if (normalized.length !== LLPIN_LENGTH) {
    return invalid([
      {
        code: 'LLPIN_INVALID_LENGTH',
        field: 'length',
        message: `LLPIN must be ${LLPIN_LENGTH} characters in the format ${LLPIN_FORMAT} (including the hyphen); got ${normalized.length}.`,
      },
    ]);
  }

  const series = normalized.slice(0, LLPIN_SERIES_LENGTH);
  const serialNumber = normalized.slice(LLPIN_HYPHEN_INDEX + 1, LLPIN_LENGTH);
  const segmentErrors = validateSegments(series, serialNumber);

  if (segmentErrors.length > 0) {
    return invalid(segmentErrors);
  }

  return {
    kind: 'LLPIN',
    raw,
    normalized,
    valid: true,
    errors: [],
    details: {
      series,
      serialNumber,
      formatted: `${series}${LLPIN_SEPARATOR}${serialNumber}`,
    },
  };
}
