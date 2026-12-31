export type IdentifierKind = 'CIN' | 'LLPIN' | 'UNKNOWN';
export type UnknownErrorCode = 'EMPTY_INPUT' | 'UNRECOGNISED_IDENTIFIER';

export interface ValidationError<Code extends string = string> {
  /** Stable, machine-readable error code, e.g. "CIN_INVALID_STATE_CODE". */
  code: Code;
  /** Part of the identifier the error refers to, e.g. "stateCode" or "input". */
  field: string;
  /** Human-readable explanation, including the offending value where useful. */
  message: string;
}

interface ResultBase<Kind extends IdentifierKind> {
  kind: Kind;
  /** Input exactly as supplied. */
  raw: string;
  /** Cleaned input: surrounding whitespace trimmed and letters uppercased. Internal spaces and hyphens are preserved. */
  normalized: string;
}

export type ValidationResult<
  Kind extends IdentifierKind,
  Code extends string,
  Details,
> =
  | (ResultBase<Kind> & { valid: true; errors: []; details: Details })
  | (ResultBase<Kind> & { valid: false; errors: ValidationError<Code>[]; details: null });

export interface UnknownValidationResult {
  kind: 'UNKNOWN';
  raw: string;
  normalized: string;
  valid: false;
  errors: ValidationError<UnknownErrorCode>[];
  details: null;
}
