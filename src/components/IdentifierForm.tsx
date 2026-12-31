import type { RefObject } from 'react';

interface IdentifierFormProps {
  value: string;
  identifierCount: number;
  duplicateCount: number;
  error: string | null;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  onCheck: () => void;
  onClear: () => void;
  onLoadExample: () => void;
}

const PLACEHOLDER = [
  'L17110MH1973PLC019786',
  'U77309PN2023OPC225671',
  'AAB-1234',
].join('\n');

export function IdentifierForm({
  value,
  identifierCount,
  duplicateCount,
  error,
  textareaRef,
  onChange,
  onCheck,
  onClear,
  onLoadExample,
}: IdentifierFormProps) {
  const identifierLabel = identifierCount === 1 ? 'identifier' : 'identifiers';
  const duplicateLabel = duplicateCount === 1 ? 'duplicate' : 'duplicates';
  const describedBy = `identifier-help identifier-count${error ? ' identifier-error' : ''}`;

  return (
    <section className="panel input-panel" aria-labelledby="input-title">
      <div className="panel-header">
        <div>
          <h2 id="input-title">Enter identifiers</h2>
          <p className="section-note">
            Paste one CIN or LLPIN per line. Blank lines are ignored; every other line is kept in
            order, and duplicates are flagged.
          </p>
        </div>
      </div>

      <label className="sr-only" htmlFor="identifier-input">
        CIN or LLPIN identifiers, one per line
      </label>
      <textarea
        ref={textareaRef}
        id="identifier-input"
        className="identifier-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={PLACEHOLDER}
        rows={10}
        spellCheck={false}
        autoCapitalize="characters"
        autoCorrect="off"
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
      />

      <div className="input-meta">
        <p id="identifier-help" className="helper-text">
          Format examples: CIN <code>L17110MH1973PLC019786</code>, LLPIN <code>AAB-1234</code>
        </p>
        <p id="identifier-count" className="count-text" aria-live="polite">
          <strong>{identifierCount}</strong> {identifierLabel}
          {duplicateCount > 0
            ? ` · ${duplicateCount} ${duplicateLabel} flagged`
            : ''}
        </p>
      </div>

      {error && (
        <p id="identifier-error" className="input-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        <div className="action-group">
          <button type="button" className="button button-primary" onClick={onCheck}>
            Check identifiers
          </button>
          <button type="button" className="button button-secondary" onClick={onClear}>
            Clear
          </button>
        </div>
        <button type="button" className="button button-quiet" onClick={onLoadExample}>
          Load example
        </button>
      </div>

      <p className="inline-disclaimer">
        <strong>Structural validation only.</strong> A valid result does not confirm MCA
        registration or company status.
      </p>
    </section>
  );
}
