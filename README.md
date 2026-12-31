# CIN & LLPIN Checker

A browser-based batch validator and decoder for Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). Built for the FileSure take-home assignment.

**[Open the live application →](https://cin-checker-phi.vercel.app/)**

React · TypeScript · Vite · Vitest · Vercel

## Overview

Designed for chartered accountants, lawyers and business owners who need to check multiple identifiers quickly. Paste one identifier per line to receive a structured explanation of its format, decoded information and any validation errors.

The application performs **structural validation**, not official registry verification. A valid format does not establish that an entity exists, is active or has a particular legal status today.

### Features

- Mixed CIN and LLPIN batch validation with field-specific error messages.
- Decoded listing status, state, incorporation year, company type, industry code and registration number for valid CINs.
- Strict LLPIN format checking with helpful correction suggestions.
- Duplicate detection without removing or reordering input entries.
- Valid/invalid result filters, summary counts and pagination (25 entries per page).
- Example data, empty-input feedback and stale-result protection.
- Responsive result tables on desktop and stacked cards on smaller screens.
- Client-side processing: identifiers are not submitted to a backend or external registry.

## Getting started

**Prerequisites:** Node.js and npm compatible with the project's Vite version.

From the project directory:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm test` | Run the full automated test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Type-check and build the production bundle in `dist/` |
| `npm run preview` | Serve the production bundle locally |

The deployed application is hosted on Vercel. It uses the Vite build command `npm run build` and output directory `dist`, without a separate backend.

## Try it

Paste the following mixed batch into the input field:

```text
L17110MH1973PLC019786
U77309PN2023OPC225671
U74999TZ2022PTC039290
U74999RJ1857PLC000649
AAA-1234
aaa-1234
AAA1234
L17110ZZ1973PLC019786
```

Expected: six structurally valid entries (one flagged as a duplicate) and two invalid entries.

| Example | Expected interpretation |
| --- | --- |
| `L17110MH1973PLC019786` | Listed public limited company, Maharashtra, 1973 |
| `U77309PN2023OPC225671` | Unlisted one person company, Maharashtra, 2023 |
| `U74999TZ2022PTC039290` | Unlisted private limited company, Tamil Nadu, 2022 |
| `U74999RJ1857PLC000649` | Historical CIN; year 1857 |
| `AAA-1234` | Structurally valid LLPIN |
| `aaa-1234` | Valid after normalization; duplicate of the previous LLPIN |
| `AAA1234` | Missing mandatory hyphen |
| `L17110ZZ1973PLC019786` | Unrecognized state/registrar code |

## Architecture

The application has three distinct layers: a pure validation engine, framework-independent batch processing and a React presentation layer.

```mermaid
flowchart TD
    A[Multiline input] --> B[Batch processing]
    B --> C[Identifier normalization and detection]
    C --> D[CIN validator]
    C --> E[LLPIN validator]
    C --> F[Unrecognized identifier]
    R[Reference data] --> D
    D --> G[Structured validation results]
    E --> G
    F --> G
    G --> H[Counts, filters and pagination]
    H --> I[React results table or cards]
```

### Why this approach?

- **Client-side architecture:** this task requires deterministic string validation and static reference data, not network requests or persistence. A backend would introduce avoidable complexity and latency.
- **Pure TypeScript validation:** domain rules can be tested and changed independently of the user interface.
- **Centralized reference data:** new company types and registrar codes can be added in one place.
- **Structured errors:** stable error codes, fields and readable messages make failures actionable without coupling the engine to UI text rendering.
- **Batch processing:** every non-empty input is checked in one pass; only the currently selected page of results is rendered.

### Project structure

```text
src/
├── App.tsx                 # Application state and user actions
├── batch.ts                # Parse, validate, flag duplicates, filter and paginate
├── resultFields.ts         # Map decoded data to labelled display fields
├── styles.css              # Responsive layout and styling
├── components/
│   ├── IdentifierForm.tsx  # Input, count and actions
│   ├── ResultsPanel.tsx    # Summary, filters, table/cards and empty states
│   ├── ResultDetails.tsx   # Decoded values and detailed errors
│   └── Pagination.tsx
└── validation/
    ├── normalize.ts
    ├── reference-data.ts
    ├── cin.ts
    ├── llpin.ts
    ├── check.ts
    ├── types.ts
    └── index.ts
```

Tests are co-located with their corresponding modules as `*.test.ts` files.

## Identifier research and validation rules

### CIN

A CIN contains 21 characters divided into six segments:

```text
 L | 17110 | MH | 1973 | PLC | 019786
 1     5      2     4     3      6
```

| Positions | Field | Application rule |
| --- | --- | --- |
| 1 | Listing status | `L` = listed; `U` = unlisted |
| 2–6 | Industry code | Exactly five digits; no NIC table lookup |
| 7–8 | State/registrar code | Recognized two-letter code in the reference table |
| 9–12 | Incorporation year | Four digits; application range 1850 to the current year |
| 13–15 | Company type | Recognized three-letter type code |
| 16–21 | Registration number | Exactly six digits; leading zeros retained |

Supported company type codes:

| Code | Classification |
| --- | --- |
| PLC | Public limited company |
| PTC | Private limited company |
| OPC | One person company |
| GOI | Central government company |
| SGC | State government company |
| NPL | Not-for-profit company |
| FTC | Foreign-related private limited company |
| FLC | Foreign-related public limited company |
| ULL | Public unlimited liability company |
| ULT | Private unlimited liability company |
| GAP | Public guarantee/association company |
| GAT | Private guarantee/association company |

These are descriptive classifications; the implementation's labels for several less common codes are provisional rather than certified official expansions.

The 39-entry state/registrar reference table includes `PN` (Maharashtra) and `TZ` (Tamil Nadu). These are examples where a list of ordinary state abbreviations alone would incorrectly reject identifiers.

### LLPIN

```text
 AAA - 1234
```

| Positions | Field | Rule |
| --- | --- | --- |
| 1–3 | Series | Three letters A–Z |
| 4 | Separator | One mandatory hyphen |
| 5–8 | Serial number | Four digits |

An LLPIN identifies a limited liability partnership, but does not encode the state, incorporation year or company listing status. These values must not be inferred from its characters.

### Reference sources

The following references support the format research and illustrate real-world cases considered by the implementation. Registry examples are evidence for specific codes, not exhaustive validation tables.

| Reference | Relevance |
| --- | --- |
| [Ministry of Statistics and Programme Implementation — Annual Survey of Industries, Instruction Manual, §3.3.3](https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_instruction_manual_1.pdf#page=24) | Six CIN segments and ownership classifications, including uncommon codes |
| [MCA Corporate Data Management — Metadata dictionary](https://www.mcacdm.nic.in/docs/metadata.pdf) | CIN structure and registered-state interpretation |
| [MCA — List of companies/LLPs registered up to 1980](https://www.mca.gov.in/Ministry/pdf/llpreg_1980.pdf#page=1) | Historical CIN example from 1857; avoids an arbitrary modern-year cutoff |
| [MCA — Published STK-7 notice](https://www.mca.gov.in/Ministry/pdf/STK7Notice_08112019.pdf#page=70) | Examples of the `OPC` company type |
| [FileSure — Medilase Tech Solutions](https://www.filesure.in/company/medilase-tech-solutions-opc-private-limited/U77309PN2023OPC225671) | `PN` registrar code and OPC example |
| [FileSure — Zulutech Sevaigal](https://www.filesure.in/company/zulutech-sevaigal-private-limited/U74999TZ2022PTC039290) | `TZ` registrar code example |
| [CS Pratik K Shah — CIN format and state codes](https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/) | Secondary reference for LLPIN syntax and the absence of embedded CIN-style fields |
| [MCA — Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html) | Official LLP registry lookup, outside this application's structural-validation scope |

### Normalization and error reporting

- Leading and trailing whitespace is trimmed; letters are uppercased.
- Internal spaces, separators and punctuation are not silently removed or repaired.
- CINs with unexpected characters or incorrect length return shape errors before segment-level checks.
- LLPINs must contain a correctly positioned hyphen. Missing, misplaced or repeated hyphens receive specific messages. A seven-character hyphenless candidate can also be checked for invalid series/serial segments.
- Once the required shape is available, independent segment errors are collected rather than stopping at the first failure.
- Registration and serial numbers remain strings to retain leading zeros.

## Engine API

```ts
import {
  checkIdentifier,
  normalizeInput,
  validateCin,
  validateLlpin,
} from './validation';

checkIdentifier('L17110MH1973PLC019786');
checkIdentifier('AAA1234'); // Missing hyphen
checkIdentifier('AAB-1234', { type: 'LLPIN' });
validateCin('U77309PN2023OPC225671', { currentYear: 2026 });
validateLlpin('AAB-1234');
normalizeInput(' aab-1234 ');
```

Each check returns `kind` (`CIN`, `LLPIN` or `UNKNOWN`), the raw and normalized input, a boolean `valid`, structured `errors` and decoded `details` when valid.

Example successful result:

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

An invalid result has `valid: false`, `details: null` and error objects containing `code`, `field` and `message`. A valid LLPIN contains `series`, `serialNumber` and `formatted` in its details.

### Identifier detection

Detection uses shape heuristics rather than length alone. Punctuation may be ignored for classification, but is preserved when the actual validator runs.

- CIN candidates include values with at least 21 alphanumeric characters or starting with a letter followed by five digits.
- LLPIN candidates include three letters followed by digits, seven-character mixed alphanumeric values, and hyphenated candidates with a hyphen after the first three characters.
- Other values return `UNKNOWN` with an actionable unrecognized-identifier error (or an empty-input error).
- The programmatic API accepts an explicit `type` to bypass auto-detection.

This heuristic is intentionally limited; it cannot reliably identify every heavily malformed or ambiguous identifier.

### Error codes

| Area | Codes |
| --- | --- |
| Shared | `EMPTY_INPUT`, `INVALID_CHARACTERS`, `UNRECOGNISED_IDENTIFIER` |
| CIN shape | `CIN_INVALID_LENGTH`, `CIN_INVALID_PREFIX` |
| CIN fields | `CIN_INVALID_INDUSTRY_CODE`, `CIN_INVALID_STATE_CODE`, `CIN_INVALID_INCORPORATION_YEAR`, `CIN_INCORPORATION_YEAR_OUT_OF_RANGE`, `CIN_INVALID_COMPANY_TYPE`, `CIN_INVALID_REGISTRATION_NUMBER` |
| LLPIN | `LLPIN_INVALID_LENGTH`, `LLPIN_INVALID_SERIES`, `LLPIN_MISSING_HYPHEN`, `LLPIN_INVALID_HYPHEN`, `LLPIN_INVALID_SERIAL_NUMBER` |

## User experience and batch behaviour

- Blank lines are ignored. Every non-empty line is retained in its original order.
- Duplicate detection compares trimmed, uppercased values. A repeated entry is flagged with the 1-based position of its first occurrence among non-empty lines; it is still validated and counted.
- Editing input clears old results and resets pagination/filters, preventing stale results from being mistaken for checks on the current input.
- **Check identifiers** processes the current input, **Clear** resets the interface and returns focus to the textarea, and **Load example** fills and checks a mixed sample.
- Filters apply to the full batch before pagination. Counts include retained duplicates.
- Valid entries show all decoded fields; invalid and unrecognized entries show the original identifier and structured error messages, rather than misleading partial details.
- Desktop screens at least 1024px wide use a results table; smaller screens use stacked cards.

## Testing and verification

The latest reported test suite contains **135 passing tests**: 116 validation-engine tests and 19 batch/result-mapping tests.

| Check | Latest reported result |
| --- | --- |
| `npm test` | 135 passing tests |
| `npm run typecheck` | Clean |
| `npm run build` | Successful production build |

The tests cover CIN/LLPIN segment validation, normalization, incorrect separators, unknown codes, historical/future years, uncommon company types, registrar codes, malformed identifier detection, duplicate preservation, batch counts, result mapping, filtering and pagination.

Manual checks covered desktop/mobile layouts, empty input, sample loading, stale-result clearing, mixed identifiers, filtering and pagination.

## Engineering decisions and AI collaboration

The project was developed incrementally using AI-assisted coding: validation engine first, regression tests second, then the React interface and a final user-facing review.

Three important corrections during development were:

| Initial implementation decision | Final decision | Reason |
| --- | --- | --- |
| Strip internal whitespace and hyphens | Preserve internal characters and reject incorrect separators | Silently repairing an identifier may hide the actual input error |
| Infer LLPIN solely from short input length | Use a shape-based detection heuristic | Short malformed CINs deserve relevant diagnostic messages |
| Remove normalized duplicate entries | Preserve and flag duplicates | Users can reconcile every non-empty result with the original batch |

AI-generated changes were reviewed against requirements, test cases and examples; the validation layer remained independent when the UI was introduced.

Original AI conversation transcripts for the assignment belong in the [`ai-chats/`](./ai-chats/) directory.

## Limitations and trade-offs

| Area | Scope and limitation |
| --- | --- |
| Structural validity | No live MCA lookup, legal status verification, company-name resolution or assertion that an identifier was issued |
| Incorporation year | 1850–current year is an application rule. The lower bound is not an officially verified MCA cutoff |
| All-zero numeric segments | `000000` and `0000` are accepted structurally; actual issuance is not established |
| Reference coverage | 39 state/registrar codes and 12 company type codes are supported, but exhaustive coverage of historical or newly introduced codes is not claimed |
| Company type labels | Several less common codes use provisional descriptive labels |
| Industry codes | Five-digit shape validation only; no NIC code or industry-name lookup |
| Identifier detection | Heuristic; heavily malformed values may remain unrecognized, and an explicit type override is available in the engine API |
| Other identifiers | Foreign company identifiers and foreign LLP identifiers are outside the scope |

There is no authentication, database, persistent storage, document upload, CSV/PDF export or registry integration. These were not needed to satisfy the assignment's core requirements.

---

Built for the FileSure take-home assignment by Anay Maurya.
