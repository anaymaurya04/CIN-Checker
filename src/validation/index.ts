export { checkIdentifier } from './check';
export type { CheckOptions, CheckResult } from './check';

export { validateCin } from './cin';
export type {
  CinDetails,
  CinErrorCode,
  CinValidationOptions,
  CinValidationResult,
} from './cin';

export { validateLlpin } from './llpin';
export type { LlpinDetails, LlpinErrorCode, LlpinValidationResult } from './llpin';

export { normalizeInput } from './normalize';
export type { NormalizedInput } from './normalize';

export * from './reference-data';
export type {
  IdentifierKind,
  UnknownErrorCode,
  UnknownValidationResult,
  ValidationError,
  ValidationResult,
} from './types';
