import { useMemo } from 'react';
import {
  filterRows,
  paginateRows,
  type BatchCheck,
  type ResultFilter,
} from '../batch';
import { Pagination } from './Pagination';
import {
  ErrorList,
  KindBadge,
  ResultFields,
  ResultIdentity,
  StatusBadge,
} from './ResultDetails';

interface ResultsPanelProps {
  batch: BatchCheck | null;
  filter: ResultFilter;
  page: number;
  /** Number of non-empty input lines currently in the textarea (before a check). */
  identifierCount: number;
  onFilterChange: (filter: ResultFilter) => void;
  onPageChange: (page: number) => void;
}

const FILTERS: ReadonlyArray<{ value: ResultFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'valid', label: 'Valid' },
  { value: 'invalid', label: 'Invalid' },
];

export function ResultsPanel({
  batch,
  filter,
  page,
  identifierCount,
  onFilterChange,
  onPageChange,
}: ResultsPanelProps) {
  const filteredRows = useMemo(
    () => (batch ? filterRows(batch.rows, filter) : []),
    [batch, filter],
  );
  const pagination = useMemo(() => paginateRows(filteredRows, page), [filteredRows, page]);

  if (!batch) {
    return (
      <section className="panel results-panel" aria-labelledby="results-title">
        <div className="results-header">
          <div>
            <h2 id="results-title">Results</h2>
            <p className="section-note">
              Decoded fields and validation errors appear here after a check.
            </p>
          </div>
        </div>

        <div className="empty-state">
          {identifierCount > 0 ? (
            <>
              <p className="empty-title">
                Ready to check {identifierCount}{' '}
                {identifierCount === 1 ? 'identifier' : 'identifiers'}
              </p>
              <p className="empty-text">
                Select <strong>Check identifiers</strong> to validate the current input. Results
                are only shown for the input that was checked.
              </p>
            </>
          ) : (
            <>
              <p className="empty-title">No results yet</p>
              <p className="empty-text">
                Paste CINs or LLPINs above, then select <strong>Check identifiers</strong>. Each
                row shows its status, decoded fields and any specific errors.
              </p>
              <div className="format-hints" aria-label="Format examples">
                <span className="format-hint">
                  <span className="format-hint-label">CIN</span>
                  <code>L17110MH1973PLC019786</code>
                </span>
                <span className="format-hint">
                  <span className="format-hint-label">LLPIN</span>
                  <code>AAB-1234</code>
                </span>
              </div>
            </>
          )}
        </div>
      </section>
    );
  }

  const identifierLabel = batch.total === 1 ? 'identifier' : 'identifiers';
  const duplicateLabel = batch.duplicateCount === 1 ? 'duplicate' : 'duplicates';
  const duplicateNote =
    batch.duplicateCount > 0
      ? ` ${batch.duplicateCount} ${duplicateLabel} flagged.`
      : '';
  const filterCounts: Record<ResultFilter, number> = {
    all: batch.total,
    valid: batch.valid,
    invalid: batch.invalid,
  };

  return (
    <section className="panel results-panel" aria-labelledby="results-title">
      <div className="results-header">
        <div>
          <h2 id="results-title">Results</h2>
          <p className="section-note">
            {batch.total} {identifierLabel} checked.{duplicateNote}
          </p>
        </div>
      </div>

      <div className="summary-strip" role="group" aria-label="Result totals">
        <div className="summary-item">
          <span className="summary-label">Total</span>
          <strong className="summary-value">{batch.total}</strong>
        </div>
        <div className="summary-item is-valid">
          <span className="summary-label">Valid</span>
          <strong className="summary-value">{batch.valid}</strong>
        </div>
        <div className="summary-item is-invalid">
          <span className="summary-label">Invalid</span>
          <strong className="summary-value">{batch.invalid}</strong>
        </div>
      </div>

      <div className="results-toolbar">
        <div className="filter-group" role="group" aria-label="Filter results">
          {FILTERS.map((option) => (
            <button
              type="button"
              key={option.value}
              className="filter-button"
              aria-pressed={filter === option.value}
              onClick={() => onFilterChange(option.value)}
            >
              {option.label}
              <span className="filter-count">{filterCounts[option.value]}</span>
            </button>
          ))}
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="filter-empty">
          <p className="empty-title">
            {filter === 'valid'
              ? 'No valid identifiers in this batch'
              : filter === 'invalid'
                ? 'No invalid identifiers in this batch'
                : 'No results to show'}
          </p>
          <p className="empty-text">
            {filter === 'valid'
              ? 'Every checked identifier has at least one validation error.'
              : filter === 'invalid'
                ? 'Every checked identifier passed structural validation.'
                : 'Run another check to see results here.'}
          </p>
          {filter !== 'all' && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => onFilterChange('all')}
            >
              Show all results
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="desktop-results">
            <table className="results-table">
              <caption className="sr-only">CIN and LLPIN validation results</caption>
              <colgroup>
                <col className="col-identifier" />
                <col className="col-kind" />
                <col className="col-status" />
                <col className="col-details" />
                <col className="col-errors" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Identifier</th>
                  <th scope="col">Type</th>
                  <th scope="col">Status</th>
                  <th scope="col">Decoded details</th>
                  <th scope="col">Validation</th>
                </tr>
              </thead>
              <tbody>
                {pagination.pageRows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className="identifier-head">
                      <ResultIdentity row={row} />
                    </th>
                    <td>
                      <KindBadge kind={row.result.kind} />
                    </td>
                    <td>
                      <StatusBadge valid={row.result.valid} />
                    </td>
                    <td>
                      <ResultFields result={row.result} />
                    </td>
                    <td>
                      <ErrorList errors={row.result.errors} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mobile-results" aria-label="Validation results">
            {pagination.pageRows.map((row) => (
              <li className="result-card" key={row.id}>
                <div className="result-card-head">
                  <KindBadge kind={row.result.kind} />
                  <StatusBadge valid={row.result.valid} />
                </div>

                <ResultIdentity row={row} />

                <div className="result-section">
                  <h3 className="result-section-title">Decoded details</h3>
                  <ResultFields result={row.result} />
                </div>

                <div className="result-section">
                  <h3 className="result-section-title">Validation</h3>
                  <ErrorList errors={row.result.errors} />
                </div>
              </li>
            ))}
          </ul>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            totalRows={filteredRows.length}
            onPageChange={onPageChange}
          />
        </>
      )}
    </section>
  );
}
