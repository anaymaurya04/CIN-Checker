# CIN & LLPIN Checker

A client-side batch checker for Indian Corporate Identification Numbers (CIN) and Limited Liability Partnership Identification Numbers (LLPIN), built for the FileSure take-home assignment.

The validation engine is pure TypeScript and stays independent of the React/Vite interface. Everything runs in the browser; there is no backend or MCA registry lookup.

## Commands

```bash
npm install
npm run dev       # start the Vite development server
npm run build     # typecheck and build the production bundle into dist/
npm run preview   # preview the production build
npm test          # run all Vitest suites once
npm run test:watch
npm run typecheck
```

## Layout

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | App state and actions: check, clear, load example, edit invalidation, filter and page resets. |
| `src/components/IdentifierForm.tsx` | Multiline input, live identifier count, actions and inline validation message. |
| `src/components/ResultsPanel.tsx` | Totals, filters, desktop table, mobile cards, empty states and pagination. |
| `src/components/ResultDetails.tsx` | Identifier, type/status badges, decoded fields and structured errors. |
| `src/components/Pagination.tsx` | Page controls and visible result range. |
| `src/batch.ts` | Framework-free batch logic: line parsing, duplicate handling, validation loop, filtering and 25-row pagination. |
| `src/resultFields.ts` | Maps every decoded engine detail field to a labelled UI field. |
| `src/styles.css` | Responsive light-theme design, typography and focus states. |
| `src/validation/normalize.ts` | `normalizeInput`: trim surrounding whitespace and uppercase, preserving internal characters. Also finds unsupported characters. |
| `src/validation/reference-data.ts` | CIN/LLPIN lengths, CIN prefixes, company types, state/registrar codes, lookup helpers. |
| `src/validation/cin.ts` | `validateCin`: parses and validates the 6 CIN segments. |
| `src/validation/llpin.ts` | `validateLlpin`: validates the `AAA-1234` format and its segments. |
| `src/validation/check.ts` | `checkIdentifier`: detects CIN vs LLPIN shape, or uses an explicit type, and returns the shared result shape. |
| `src/validation/types.ts` | Shared `ValidationError` and `ValidationResult` types. |
| `src/validation/index.ts` | Public exports. |
| `src/**/*.test.ts` | Co-located tests: 116 for the validation engine, 19 for batch/result mapping (135 total). |

## Frontend behaviour

- **Input:** one CIN or LLPIN per line. Blank lines are ignored; every non-empty line is kept in input order. Identifier count updates as you type.
- **Duplicates:** duplicates are kept, validated and flagged rather than removed. A line whose trimmed, uppercased form matches an earlier line is marked **Duplicate of #N**, where `N` is the 1-based position of its first occurrence among non-empty lines. Its original spelling is preserved, and the live input count and results header show how many duplicates were flagged. For example, `aab-1234` and `AAB-1234` are both checked, with the second flagged as a duplicate of #1.
- **No stale results:** editing the textarea immediately clears the previous result set and resets filters and pagination. Results shown always belong to the exact input snapshot that was checked. If the textarea has identifiers but has not been checked since an edit, the results panel asks you to run a check.
- **Actions:** **Check identifiers** validates the current input. **Clear** empties everything and returns focus to the textarea. **Load example** fills the textarea with a mixed valid/invalid sample and checks it immediately. Checking empty input shows an inline message and leaves results empty.
- **Results:** each row/card shows the normalized identifier, entered value when it differs, duplicate flag when applicable, type, status, all decoded engine fields and every structured error (`message`, `code` and `field`). Invalid or unrecognised entries show no decoded fields rather than partial data.
- **Counts and filters:** totals cover every retained line in the checked batch, including flagged duplicates; duplicate flags do not change a row's validation status. **All**, **Valid** and **Invalid** filters apply to the full result set; switching filters resets to page 1. If a filter has no matches, an empty state explains why with a way back to all results.
- **Pagination:** 25 results per page, applied after filtering. Large batches are validated in one pass and only the current page is rendered. Flagged duplicates are paginated like any other row.
- **Responsive layout:** a five-column table on screens 1024px and wider; stacked result cards below that width.
- **Disclaimer:** shown inline after the input actions and expanded in the page footer. Validation is structural only and does not confirm MCA registration or company status.

## Validation engine API

```ts
import {
  checkIdentifier,
  normalizeInput,
  validateCin,
  validateLlpin,
} from './validation';

checkIdentifier('L17110MH1973PLC019786'); // auto-detects CIN
checkIdentifier('AAB1234'); // auto-detects LLPIN and reports the missing hyphen
checkIdentifier('AAB-1234', { type: 'LLPIN' }); // optional explicit type
validateCin('U77309PN2023OPC225671', { currentYear: 2026 });
validateLlpin('AAB-1234');
normalizeInput(' aab-1234 '); // { raw: ' aab-1234 ', normalized: 'AAB-1234' }
```

### Result shape

Every check returns one of three kinds: `CIN`, `LLPIN` or `UNKNOWN`.

A valid result carries decoded `details`:

```json
{
  "kind": "CIN",
  "raw": "  l17110mh1973plc019786 ",
  "normalized": "L17110MH1973PLC019786",
  "valid": true,
  "errors": [],
  "details": {
    "listingStatus": "Listed",
    "industryCode": "17110",
    "stateCode": "MH",
    "stateName": "Maharashtra",
    "incorporationYear": 1973,
    "companyType": "PLC",
    "companyTypeName": "Public Limited Company",
    "registrationNumber": "019786"
  }
}
```

An invalid result has `valid: false`, `details: null` and one or more errors:

```json
{
  "kind": "CIN",
  "raw": "L17110ZZ1973PLC01978A",
  "normalized": "L17110ZZ1973PLC01978A",
  "valid": false,
  "errors": [
    {
      "code": "CIN_INVALID_STATE_CODE",
      "field": "stateCode",
      "message": "State code \"ZZ\" (characters 7-8) is not a recognised MCA state code."
    },
    {
      "code": "CIN_INVALID_REGISTRATION_NUMBER",
      "field": "registrationNumber",
      "message": "Registration number (characters 16-21) must be 6 digits; got \"01978A\"."
    }
  ],
  "details": null
}
```

For a valid LLPIN, `details` is `{ series, serialNumber, formatted }`, e.g. `{ "series": "AAB", "serialNumber": "1234", "formatted": "AAB-1234" }`.

`normalized` is the input with only surrounding whitespace trimmed and letters uppercased. Internal characters are preserved so malformed separators can be reported. For a valid LLPIN, `normalized` and `details.formatted` are both the canonical `AAA-1234` form.

## Rules

### Normalization (applies to both)

- Trim leading and trailing whitespace and uppercase letters.
- Do **not** remove internal spaces, hyphens or other characters. Each validator allows only its own character set and reports everything else.
- Any unexpected character is reported once each with `INVALID_CHARACTERS`.

### CIN

A CIN must be exactly 21 characters with no internal separators.

| Segment | Characters | Rule | Error code(s) |
| --- | --- | --- | --- |
| Prefix | 1 | `L` (listed) or `U` (unlisted) | `CIN_INVALID_PREFIX` |
| Industry code | 2-6 | 5 digits | `CIN_INVALID_INDUSTRY_CODE` |
| State/registrar code | 7-8 | One of `MCA_STATE_CODES` | `CIN_INVALID_STATE_CODE` |
| Incorporation year | 9-12 | 4 digits, `1850` to `currentYear` (project bounds) | `CIN_INVALID_INCORPORATION_YEAR`, `CIN_INCORPORATION_YEAR_OUT_OF_RANGE` |
| Company type | 13-15 | One of `CIN_COMPANY_TYPES` | `CIN_INVALID_COMPANY_TYPE` |
| Registration number | 16-21 | 6 digits; `000000` is accepted structurally | `CIN_INVALID_REGISTRATION_NUMBER` |

Accepted company type codes:

`FLC`, `FTC`, `GAP`, `GAT`, `GOI`, `NPL`, `OPC`, `PLC`, `PTC`, `SGC`, `ULL`, `ULT`.

`FLC`, `GAP`, `GAT`, `ULL` and `ULT` were added for this project. Their display labels in `CIN_COMPANY_TYPES` are provisional descriptions, not confirmed official full names. `FTC`, `GOI`, `NPL`, `OPC`, `PLC`, `PTC` and `SGC` remain from the original reference list.

The state/registrar table includes the conventional state and union-territory codes plus registrar-specific codes from the FileSure examples:

- `PN` -> Maharashtra (`U77309PN2023OPC225671`)
- `TZ` -> Tamil Nadu (`U74999TZ2022PTC039290`)

### LLPIN

An LLPIN must be exactly 8 characters in the format `AAA-1234`. Lowercase letters and whitespace around the whole value are accepted. Internal spaces are not accepted.

| Segment | Characters | Rule | Error code(s) |
| --- | --- | --- | --- |
| Series | 1-3 | 3 letters `A-Z` | `LLPIN_INVALID_SERIES` |
| Hyphen | 4 | Required `-` | `LLPIN_MISSING_HYPHEN`, `LLPIN_INVALID_HYPHEN` |
| Serial number | 5-8 | 4 digits; `0000` is accepted structurally | `LLPIN_INVALID_SERIAL_NUMBER` |

- `AAB1234` is rejected with `LLPIN_MISSING_HYPHEN` and the corrected form `"AAB-1234"` in the message.
- A misplaced or repeated hyphen (for example `AA-B1234`, `AAB--1234`) is rejected with `LLPIN_INVALID_HYPHEN`.
- A hyphenated value of the wrong total length (for example `AAB-123` or `AAB-12345`) is rejected with `LLPIN_INVALID_LENGTH`.
- Any character outside `A-Z`, `0-9` and `-` (including internal spaces) is rejected with `INVALID_CHARACTERS`.

### Error order and early stops

1. Empty after trimming -> `EMPTY_INPUT` (field `input`); validation stops.
2. CIN: report `INVALID_CHARACTERS` and/or `CIN_INVALID_LENGTH`; if either is reported, validation stops.
3. LLPIN: an unsupported character stops validation with `INVALID_CHARACTERS`. Next, hyphen placement and total length are checked:
   - No hyphen: report `LLPIN_MISSING_HYPHEN`. If the input has 7 characters, validation continues to segment checks as though the hyphen were restored (so `AAB12B4` reports both the missing hyphen and the invalid serial number). Otherwise `LLPIN_INVALID_LENGTH` is also reported and validation stops.
   - Hyphen present: a misplaced or repeated hyphen reports `LLPIN_INVALID_HYPHEN`; a wrong total length reports `LLPIN_INVALID_LENGTH`. Validation stops after these format errors.
4. Once the input has the required shape, every segment is checked and every failing segment is reported, left to right.

### Auto-detection in `checkIdentifier`

Auto-detection chooses which validator explains the input. It ignores punctuation only to recognise the shape; the validator always receives the normalized input with its separators intact.

- Empty after trimming -> `kind: 'UNKNOWN'` with `EMPTY_INPUT`.
- **CIN-shaped**: after ignoring non-alphanumeric characters, the value has at least 21 letters/digits, or begins with any letter followed by five digits. Examples: `L17110MH1973PLC019786`, `F17110MH1973PLC019786` (gets `CIN_INVALID_PREFIX`), `L17110-MH-1973-PLC-019786` (gets separator errors), `L17110`, `U12345`, `L17110MH`.
- **LLPIN-shaped**: after ignoring non-alphanumeric characters, the value is three letters followed only by digits; or exactly seven letters/digits containing at least one letter and one digit; or has a hyphen after the first three characters and contains both letters and digits. Examples: `AAB-1234`, `LAA-1234`, `LAA1234`, `AAB1234`, `AAB-123`, `AAB-1234567`, `AAB-12B4`.
- **Otherwise**: `kind: 'UNKNOWN'` with `UNRECOGNISED_IDENTIFIER`, for example `HELLO`, `1234567` or `not-an-id`.
- Pass `{ type: 'CIN' }` or `{ type: 'LLPIN' }` to bypass auto-detection completely. This is the escape hatch for very damaged or ambiguous values.

This is a deliberately small shape heuristic, not a claim to understand every typo. If auto-detection returns `UNKNOWN`, the user can still select the identifier type explicitly.

## Decisions and limitations

### Confirmed for this project

- CIN prefixes are restricted to `L` and `U`. `F` is rejected with `CIN_INVALID_PREFIX`; foreign company registration numbers are a separate category and out of scope.
- Industry codes are validated as five-digit strings only. There is no NIC code lookup.
- LLPINs must follow `AAA-1234`; the hyphen is required.
- `PN` decodes as Maharashtra and `TZ` as Tamil Nadu, matching the FileSure examples.
- Company type codes `FLC`, `ULL`, `ULT`, `GAP` and `GAT` are accepted alongside the original seven codes.

### Project decisions and unverified assumptions

These are choices made by this engine, not claims about official MCA requirements.

| Area | Decision here | Limitation / to verify |
| --- | --- | --- |
| Incorporation year | Lower bound `1850`; upper bound `currentYear` (overridable in tests). | `1850` is an application heuristic, not a verified MCA cutoff. `0000` is rejected only because it falls below that bound. |
| All-zero numbers | CIN registration `000000` and LLPIN serial `0000` are accepted structurally. | The engine does not claim MCA issues or accepts all-zero numbers; confirm registry rules before treating this as official. |
| Company type names | New codes `FLC`, `GAP`, `GAT`, `ULL`, `ULT` have provisional display labels. | Confirm the official code list and full names; labels are presentation data and are isolated in `reference-data.ts`. |
| State/registrar codes | `MCA_STATE_CODES` has 39 entries: conventional codes plus `PN` and `TZ`. | The table is not claimed to be exhaustive; confirm any other registrar-specific codes. |
| Auto-detection | Shape-based heuristic using letters, digits, length and hyphen position. | Ambiguous or severely damaged input can be `UNRECOGNISED_IDENTIFIER`; use `{ type }` to force a validator. |
| Existence checks | None. Validation is structural/decoded only. | No MCA registry lookup, company-status check or checksum step is implemented. |

## Not included

- NIC industry-code lookup, MCA registry lookup, company-name resolution or foreign-company identifiers.
- Persistence, backend calls, uploads or any runtime network access.
- Exporting results to CSV or PDF.
