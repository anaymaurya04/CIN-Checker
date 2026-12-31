import { validateCin, type CinValidationOptions, type CinValidationResult } from './cin';
import { validateLlpin, type LlpinValidationResult } from './llpin';
import { normalizeInput } from './normalize';
import { CIN_LENGTH } from './reference-data';
import type { UnknownValidationResult } from './types';

export type CheckResult = CinValidationResult | LlpinValidationResult | UnknownValidationResult;

export interface CheckOptions extends CinValidationOptions {
  /**
   * Force a specific identifier type instead of using the automatic
   * CIN/LLPIN detection. Useful when the user has selected a type in the UI.
   */
  type?: 'CIN' | 'LLPIN';
}

/** Alphanumeric characters left after ignoring separators, for detection only. */
function detectionCharacters(normalized: string): string {
  return normalized.replace(/[^A-Z0-9]/g, '');
}

/**
 * A CIN attempt is either at least 21 alphanumeric characters (possibly typed
 * with separators) or an incomplete token that starts like a CIN: one letter
 * followed by the five-digit industry code.
 */
function looksLikeCin(compact: string): boolean {
  return compact.length >= CIN_LENGTH || /^[A-Z]\d{5}/.test(compact);
}

/**
 * An LLPIN attempt looks like three letters followed by digits (with or
 * without the hyphen), or has seven alphanumeric characters / a hyphen after
 * the first three positions plus at least one digit. Requiring both letters
 * and digits keeps ordinary words and hyphenated text from being treated as
 * LLPIN attempts.
 */
function looksLikeLlpin(normalized: string, compact: string): boolean {
  const hasLetter = /[A-Z]/.test(compact);
  const hasDigit = /\d/.test(compact);

  return (
    /^[A-Z]{3}\d+$/.test(compact) ||
    (hasLetter &&
      hasDigit &&
      (/^[A-Z0-9]{7}$/.test(compact) || /^[A-Z0-9]{3}-/.test(normalized)))
  );
}

/**
 * Checks either a CIN or an LLPIN and returns a structured result.
 * Explicit `type` bypasses auto-detection; otherwise the input shape decides
 * which validator reports the detailed errors.
 */
export function checkIdentifier(raw: string, options: CheckOptions = {}): CheckResult {
  const { type, ...cinOptions } = options;

  if (type === 'CIN') {
    return validateCin(raw, cinOptions);
  }

  if (type === 'LLPIN') {
    return validateLlpin(raw);
  }

  const { normalized } = normalizeInput(raw);

  if (normalized.length === 0) {
    return {
      kind: 'UNKNOWN',
      raw,
      normalized,
      valid: false,
      errors: [{ code: 'EMPTY_INPUT', field: 'input', message: 'Enter a CIN or LLPIN.' }],
      details: null,
    };
  }

  const compact = detectionCharacters(normalized);

  if (looksLikeCin(compact)) {
    return validateCin(raw, cinOptions);
  }

  if (looksLikeLlpin(normalized, compact)) {
    return validateLlpin(raw);
  }

  return {
    kind: 'UNKNOWN',
    raw,
    normalized,
    valid: false,
    errors: [
      {
        code: 'UNRECOGNISED_IDENTIFIER',
        field: 'input',
        message: `"${normalized}" does not look like a CIN (${CIN_LENGTH} characters) or an LLPIN (AAA-1234). Check the value or select the identifier type explicitly.`,
      },
    ],
    details: null,
  };
}
