import {
  checkIdentifier,
  normalizeInput,
  type CheckResult,
  type CinValidationOptions,
} from './validation';

export const PAGE_SIZE = 25;

export type ResultFilter = 'all' | 'valid' | 'invalid';

export interface ParsedIdentifierEntry {
  /** Trimmed line as entered, preserving its original spelling. */
  input: string;
  /** 1-based position among the non-empty lines in this batch. */
  position: number;
  /** 1-based position of the first matching identifier, or null when this line is unique. */
  duplicateOf: number | null;
}

export interface ParsedIdentifiers {
  /** Every non-empty line in input order, including duplicates. */
  entries: ParsedIdentifierEntry[];
  /** Number of entries flagged as duplicates. */
  duplicateCount: number;
}

export interface BatchRow {
  id: string;
  /** 1-based position among the non-empty input lines in this batch. */
  position: number;
  input: string;
  result: CheckResult;
  /** 1-based position of the first matching identifier, or null when this line is unique. */
  duplicateOf: number | null;
}

export interface BatchCheck {
  rows: BatchRow[];
  total: number;
  valid: number;
  invalid: number;
  duplicateCount: number;
}

export interface Pagination<T> {
  pageRows: T[];
  page: number;
  totalPages: number;
  /** 1-based row number of the first visible row, or 0 when there are no rows. */
  startIndex: number;
  /** 1-based row number of the last visible row, or 0 when there are no rows. */
  endIndex: number;
}

export function parseIdentifierLines(text: string): ParsedIdentifiers {
  const entries: ParsedIdentifierEntry[] = [];
  const firstPositionByKey = new Map<string, number>();
  let duplicateCount = 0;

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      continue;
    }

    const position = entries.length + 1;
    const key = normalizeInput(trimmed).normalized;
    const firstPosition = firstPositionByKey.get(key);

    if (firstPosition === undefined) {
      firstPositionByKey.set(key, position);
    } else {
      duplicateCount += 1;
    }

    entries.push({ input: trimmed, position, duplicateOf: firstPosition ?? null });
  }

  return { entries, duplicateCount };
}

export function runBatchCheck(text: string, options: CinValidationOptions = {}): BatchCheck {
  const { entries, duplicateCount } = parseIdentifierLines(text);
  const rows: BatchRow[] = entries.map(({ input, position, duplicateOf }) => {
    const result = checkIdentifier(input, options);
    return {
      id: `${position}:${result.normalized}`,
      position,
      input,
      result,
      duplicateOf,
    };
  });

  const valid = rows.filter((row) => row.result.valid).length;

  return {
    rows,
    total: rows.length,
    valid,
    invalid: rows.length - valid,
    duplicateCount,
  };
}

export function filterRows(rows: BatchRow[], filter: ResultFilter): BatchRow[] {
  if (filter === 'all') {
    return rows;
  }

  const wantValid = filter === 'valid';
  return rows.filter((row) => row.result.valid === wantValid);
}

export function paginateRows<T>(rows: T[], page: number, pageSize = PAGE_SIZE): Pagination<T> {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const requestedPage = Number.isFinite(page) ? Math.trunc(page) : 1;
  const safePage = Math.min(Math.max(1, requestedPage), totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  return {
    pageRows,
    page: safePage,
    totalPages,
    startIndex: rows.length === 0 ? 0 : start + 1,
    endIndex: rows.length === 0 ? 0 : start + pageRows.length,
  };
}
