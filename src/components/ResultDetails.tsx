import type { BatchRow } from '../batch';
import { getResultFields } from '../resultFields';
import type { CheckResult, IdentifierKind, ValidationError } from '../validation';

const KIND_LABELS: Record<IdentifierKind, string> = {
  CIN: 'CIN',
  LLPIN: 'LLPIN',
  UNKNOWN: 'Unrecognised',
};

export function KindBadge({ kind }: { kind: IdentifierKind }) {
  return <span className="meta-badge">{KIND_LABELS[kind]}</span>;
}

export function StatusBadge({ valid }: { valid: boolean }) {
  return (
    <span className={`status-badge ${valid ? 'is-valid' : 'is-invalid'}`}>
      {valid ? 'Valid' : 'Invalid'}
    </span>
  );
}

export function ResultIdentity({ row }: { row: BatchRow }) {
  const raw = row.result.raw.trim();
  const normalized = row.result.normalized;
  const showEnteredValue = raw !== normalized && raw.length > 0;

  return (
    <div className="identifier">
      <span className="identifier-value">{normalized || raw}</span>
      {showEnteredValue && (
        <span className="identifier-raw">
          Entered as <span className="identifier-raw-value">{raw}</span>
        </span>
      )}
      {row.duplicateOf !== null && (
        <span className="duplicate-flag">Duplicate of #{row.duplicateOf}</span>
      )}
    </div>
  );
}

export function ResultFields({ result }: { result: CheckResult }) {
  const fields = getResultFields(result);

  if (fields.length === 0) {
    return <p className="muted-text">No decoded fields. Correct the errors to validate this identifier.</p>;
  }

  return (
    <dl className="detail-grid">
      {fields.map((field) => (
        <div className="detail-item" key={field.label}>
          <dt>{field.label}</dt>
          <dd>{field.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ErrorList({ errors }: { errors: ValidationError[] }) {
  if (errors.length === 0) {
    return <p className="valid-note">No errors found.</p>;
  }

  return (
    <ul className="error-list">
      {errors.map((error, index) => (
        <li className="error-item" key={`${error.code}-${error.field}-${index}`}>
          <p className="error-message">{error.message}</p>
          <p className="error-meta">
            {error.code} · field: {error.field}
          </p>
        </li>
      ))}
    </ul>
  );
}
