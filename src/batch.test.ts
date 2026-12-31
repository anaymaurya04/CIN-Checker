import { describe, expect, it } from 'vitest';
import {
  filterRows,
  PAGE_SIZE,
  paginateRows,
  parseIdentifierLines,
  runBatchCheck,
  type ResultFilter,
} from './batch';

const CURRENT_YEAR = 2026;

describe('parseIdentifierLines', () => {
  it('splits lines, trims entries, ignores blank lines and keeps input order', () => {
    expect(parseIdentifierLines('  L17110MH1973PLC019786  \n\n AAB-1234\r\n   \n')).toEqual({
      entries: [
        { input: 'L17110MH1973PLC019786', position: 1, duplicateOf: null },
        { input: 'AAB-1234', position: 2, duplicateOf: null },
      ],
      duplicateCount: 0,
    });
  });

  it('keeps normalized duplicates in order and flags each against its first occurrence', () => {
    expect(
      parseIdentifierLines(
        'aab-1234\nAAB-1234\n  Aab-1234  \nL17110MH1973PLC019786\nl17110mh1973plc019786',
      ),
    ).toEqual({
      entries: [
        { input: 'aab-1234', position: 1, duplicateOf: null },
        { input: 'AAB-1234', position: 2, duplicateOf: 1 },
        { input: 'Aab-1234', position: 3, duplicateOf: 1 },
        { input: 'L17110MH1973PLC019786', position: 4, duplicateOf: null },
        { input: 'l17110mh1973plc019786', position: 5, duplicateOf: 4 },
      ],
      duplicateCount: 3,
    });
  });

  it('does not treat differently separated identifiers as duplicates', () => {
    expect(parseIdentifierLines('AAB-1234\nAAB1234\nAAB-1234')).toEqual({
      entries: [
        { input: 'AAB-1234', position: 1, duplicateOf: null },
        { input: 'AAB1234', position: 2, duplicateOf: null },
        { input: 'AAB-1234', position: 3, duplicateOf: 1 },
      ],
      duplicateCount: 1,
    });
  });

  it('returns an empty list for empty or whitespace-only text', () => {
    expect(parseIdentifierLines('')).toEqual({ entries: [], duplicateCount: 0 });
    expect(parseIdentifierLines(' \n\t\n ')).toEqual({ entries: [], duplicateCount: 0 });
  });
});

describe('runBatchCheck', () => {
  it('validates every non-empty line, flags duplicates and reports totals', () => {
    const batch = runBatchCheck(
      [
        'L17110MH1973PLC019786',
        'AAB-1234',
        'AAB1234',
        'L17110ZZ1973PLC019786',
        'aab-1234',
        'AAB-1234',
        'aab-1234',
        '',
      ].join('\n'),
      { currentYear: CURRENT_YEAR },
    );

    expect(batch.total).toBe(7);
    expect(batch.valid).toBe(5);
    expect(batch.invalid).toBe(2);
    expect(batch.duplicateCount).toBe(3);
    expect(batch.rows.map((row) => row.input)).toEqual([
      'L17110MH1973PLC019786',
      'AAB-1234',
      'AAB1234',
      'L17110ZZ1973PLC019786',
      'aab-1234',
      'AAB-1234',
      'aab-1234',
    ]);
    expect(batch.rows.map((row) => row.result.valid)).toEqual([
      true,
      true,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(batch.rows.map((row) => row.position)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(batch.rows.map((row) => row.duplicateOf)).toEqual([null, null, null, null, 2, 2, 2]);
    expect(new Set(batch.rows.map((row) => row.id)).size).toBe(7);
  });

  it('counts flagged duplicates in totals, filters and pagination', () => {
    const base = [
      'L17110MH1973PLC019786',
      'AAB-1234',
      'AAB1234',
      'L17110ZZ1973PLC019786',
    ];
    const batch = runBatchCheck([...base, ...base, ...base].join('\n'), {
      currentYear: CURRENT_YEAR,
    });

    expect(batch.total).toBe(12);
    expect(batch.valid).toBe(6);
    expect(batch.invalid).toBe(6);
    expect(batch.duplicateCount).toBe(8);
    expect(batch.rows.map((row) => row.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(batch.rows.map((row) => row.duplicateOf)).toEqual([
      null,
      null,
      null,
      null,
      1,
      2,
      3,
      4,
      1,
      2,
      3,
      4,
    ]);

    expect(filterRows(batch.rows, 'all').map((row) => row.position)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(filterRows(batch.rows, 'valid').map((row) => row.position)).toEqual([1, 2, 5, 6, 9, 10]);
    expect(filterRows(batch.rows, 'invalid').map((row) => row.position)).toEqual([
      3, 4, 7, 8, 11, 12,
    ]);

    const allPage = paginateRows(filterRows(batch.rows, 'all'), 1, 5);
    expect(allPage.totalPages).toBe(3);
    expect(allPage.pageRows.map((row) => row.position)).toEqual([1, 2, 3, 4, 5]);
    expect(allPage.startIndex).toBe(1);
    expect(allPage.endIndex).toBe(5);

    const invalidLastPage = paginateRows(filterRows(batch.rows, 'invalid'), 2, 4);
    expect(invalidLastPage.totalPages).toBe(2);
    expect(invalidLastPage.pageRows.map((row) => row.position)).toEqual([11, 12]);
    expect(invalidLastPage.startIndex).toBe(5);
    expect(invalidLastPage.endIndex).toBe(6);
  });

  it('counts unrecognised identifiers as invalid results', () => {
    const batch = runBatchCheck('HELLO\nAAB-1234', { currentYear: CURRENT_YEAR });

    expect(batch.total).toBe(2);
    expect(batch.valid).toBe(1);
    expect(batch.invalid).toBe(1);
    expect(batch.rows[0].result).toMatchObject({
      kind: 'UNKNOWN',
      valid: false,
      errors: [{ code: 'UNRECOGNISED_IDENTIFIER' }],
    });
  });

  it('returns an empty batch for empty input', () => {
    expect(runBatchCheck(' \n ')).toEqual({
      rows: [],
      total: 0,
      valid: 0,
      invalid: 0,
      duplicateCount: 0,
    });
  });

  it('handles a large batch without losing rows or counts', () => {
    const entries = Array.from({ length: 240 }, (_, index) =>
      index % 3 === 0 ? `AAB-${String(1000 + index)}` : `L17110MH1973PLC${String(100000 + index)}`,
    );
    const batch = runBatchCheck(entries.join('\n'), { currentYear: CURRENT_YEAR });

    expect(batch.total).toBe(240);
    expect(batch.valid).toBe(240);
    expect(batch.invalid).toBe(0);
    expect(batch.rows[239].input).toBe(entries[239]);

    const pagination = paginateRows(batch.rows, 10);
    expect(pagination.page).toBe(10);
    expect(pagination.totalPages).toBe(10);
    expect(pagination.pageRows).toHaveLength(240 - 9 * PAGE_SIZE);
  });
});

describe('filterRows', () => {
  const batch = runBatchCheck(
    ['L17110MH1973PLC019786', 'AAB-1234', 'AAB1234', 'HELLO'].join('\n'),
    { currentYear: CURRENT_YEAR },
  );

  it.each([
    ['all', 4],
    ['valid', 2],
    ['invalid', 2],
  ] as const)('filters %s results and preserves order', (filter, expectedLength) => {
    const filtered = filterRows(batch.rows, filter);

    expect(filtered).toHaveLength(expectedLength);
    expect(filtered).toEqual(batch.rows.filter((row) => filter === 'all' || row.result.valid === (filter === 'valid')));
  });

  it('does not mutate the source rows for any filter', () => {
    const filters: ResultFilter[] = ['all', 'valid', 'invalid'];
    filters.forEach((filter) => filterRows(batch.rows, filter));

    expect(batch.rows).toHaveLength(4);
  });
});

describe('paginateRows', () => {
  const rows = Array.from({ length: 61 }, (_, index) => index + 1);

  it('uses 25 results per page', () => {
    expect(PAGE_SIZE).toBe(25);

    const first = paginateRows(rows, 1);
    expect(first).toEqual({
      pageRows: rows.slice(0, 25),
      page: 1,
      totalPages: 3,
      startIndex: 1,
      endIndex: 25,
    });

    const last = paginateRows(rows, 3);
    expect(last).toEqual({
      pageRows: rows.slice(50, 61),
      page: 3,
      totalPages: 3,
      startIndex: 51,
      endIndex: 61,
    });
  });

  it('clamps out-of-range and invalid page numbers', () => {
    expect(paginateRows(rows, 99).page).toBe(3);
    expect(paginateRows(rows, 0).page).toBe(1);
    expect(paginateRows(rows, Number.NaN).page).toBe(1);
  });

  it('returns one empty page for an empty result set', () => {
    expect(paginateRows([], 1)).toEqual({
      pageRows: [],
      page: 1,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
    });
  });
});
