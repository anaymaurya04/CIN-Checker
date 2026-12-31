/**
 * Reference data for CIN and LLPIN validation.
 *
 * A CIN is 21 characters:
 *   [L|U] [5-digit industry code] [2-letter state code] [4-digit year] [3-letter company type] [6-digit registration number]
 *
 * An LLPIN is 8 characters in the fixed format AAA-1234:
 *   [3-letter series] - [4-digit serial number]
 */

export const CIN_LENGTH = 21;

/**
 * Lower bound this app uses for a plausible CIN incorporation year.
 * This is a project decision, not a verified MCA requirement.
 */
export const CIN_MIN_INCORPORATION_YEAR = 1850;

/** First character of a CIN: listing status. */
export const CIN_PREFIXES = {
  L: 'Listed',
  U: 'Unlisted',
} as const;

export type CinPrefix = keyof typeof CIN_PREFIXES;
export type CinListingStatus = (typeof CIN_PREFIXES)[CinPrefix];

/**
 * Company type segment: characters 13-15 of a CIN.
 *
 * Display labels for FLC, GAP, GAT, ULL and ULT are provisional descriptions
 * of codes confirmed for this assignment; verify the labels against the
 * government reference before presenting them as official names.
 */
export const CIN_COMPANY_TYPES = {
  FLC: 'Financial Lease Company',
  FTC: 'Foreign Company',
  GAP: 'General Association (Public)',
  GAT: 'General Association (Trust)',
  GOI: 'Government of India Company',
  NPL: 'Non-Profit Company (Section 8)',
  OPC: 'One Person Company',
  PLC: 'Public Limited Company',
  PTC: 'Private Limited Company',
  SGC: 'State Government Company',
  ULL: 'Unlimited Liability Company',
  ULT: 'Unlimited Liability (Trust)',
} as const;

export type CinCompanyType = keyof typeof CIN_COMPANY_TYPES;

/**
 * State/registrar codes used in CIN characters 7-8.
 *
 * Includes the conventional state/UT codes plus registrar-specific codes seen
 * in FileSure examples (PN -> Maharashtra, TZ -> Tamil Nadu). The list is not
 * claimed to be exhaustive.
 */
export const MCA_STATE_CODES = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CG: 'Chhattisgarh',
  DN: 'Dadra and Nagar Haveli',
  DD: 'Daman and Diu',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HR: 'Haryana',
  HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir',
  JH: 'Jharkhand',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MP: 'Madhya Pradesh',
  MH: 'Maharashtra',
  PN: 'Maharashtra', // registrar-specific code (FileSure example)
  MN: 'Manipur',
  ML: 'Meghalaya',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OR: 'Odisha',
  PY: 'Puducherry',
  PB: 'Punjab',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TZ: 'Tamil Nadu', // registrar-specific code (FileSure example)
  TG: 'Telangana',
  TR: 'Tripura',
  UP: 'Uttar Pradesh',
  UR: 'Uttarakhand',
  WB: 'West Bengal',
} as const;

export type McaStateCode = keyof typeof MCA_STATE_CODES;

/** Total LLPIN length including the hyphen, e.g. AAB-1234. */
export const LLPIN_LENGTH = 8;
export const LLPIN_SERIES_LENGTH = 3;
export const LLPIN_SEPARATOR = '-';
/** Index of the required hyphen in a canonical LLPIN. */
export const LLPIN_HYPHEN_INDEX = LLPIN_SERIES_LENGTH;
export const LLPIN_SERIAL_LENGTH = 4;

export function isCinPrefix(value: string): value is CinPrefix {
  return Object.hasOwn(CIN_PREFIXES, value);
}

export function isCinCompanyType(value: string): value is CinCompanyType {
  return Object.hasOwn(CIN_COMPANY_TYPES, value);
}

export function isMcaStateCode(value: string): value is McaStateCode {
  return Object.hasOwn(MCA_STATE_CODES, value);
}
