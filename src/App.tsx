import { useMemo, useRef, useState } from 'react';
import {
  parseIdentifierLines,
  runBatchCheck,
  type BatchCheck,
  type ResultFilter,
} from './batch';
import { IdentifierForm } from './components/IdentifierForm';
import { ResultsPanel } from './components/ResultsPanel';
import { EXAMPLE_INPUT } from './examples';

export default function App() {
  const [input, setInput] = useState('');
  const [batch, setBatch] = useState<BatchCheck | null>(null);
  const [filter, setFilter] = useState<ResultFilter>('all');
  const [page, setPage] = useState(1);
  const [inputError, setInputError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const parsedInput = useMemo(() => parseIdentifierLines(input), [input]);

  const resetResults = () => {
    setBatch(null);
    setFilter('all');
    setPage(1);
  };

  const handleInputChange = (nextInput: string) => {
    setInput(nextInput);
    resetResults();
    setInputError(null);
  };

  const handleCheck = () => {
    const nextBatch = runBatchCheck(input);

    if (nextBatch.total === 0) {
      resetResults();
      setInputError('Enter at least one CIN or LLPIN before running a check.');
      return;
    }

    setBatch(nextBatch);
    setFilter('all');
    setPage(1);
    setInputError(null);
  };

  const handleClear = () => {
    setInput('');
    resetResults();
    setInputError(null);
    textareaRef.current?.focus();
  };

  const handleLoadExample = () => {
    setInput(EXAMPLE_INPUT);
    setBatch(runBatchCheck(EXAMPLE_INPUT));
    setFilter('all');
    setPage(1);
    setInputError(null);
  };

  const handleFilterChange = (nextFilter: ResultFilter) => {
    setFilter(nextFilter);
    setPage(1);
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <span className="brand-name">Identifier Checker</span>
            <span className="brand-subtitle">CIN &amp; LLPIN validation</span>
          </div>
          <p className="header-note">Runs in your browser</p>
        </div>
      </header>

      <main className="container main-content">
        <section className="intro" aria-labelledby="page-title">
          <h1 id="page-title">Check CINs and LLPINs, line by line.</h1>
          <p className="lede">
            Paste one or many identifiers to validate their structure, read the decoded company
            details and see exactly what needs fixing. Validation runs entirely in your browser.
          </p>
        </section>

        <IdentifierForm
          value={input}
          identifierCount={parsedInput.entries.length}
          duplicateCount={parsedInput.duplicateCount}
          error={inputError}
          textareaRef={textareaRef}
          onChange={handleInputChange}
          onCheck={handleCheck}
          onClear={handleClear}
          onLoadExample={handleLoadExample}
        />

        <ResultsPanel
          batch={batch}
          filter={filter}
          page={page}
          identifierCount={parsedInput.entries.length}
          onFilterChange={handleFilterChange}
          onPageChange={setPage}
        />
      </main>

      <footer className="page-footer">
        <div className="container footer-inner">
          <h2>Structural validation only</h2>
          <p>
            This tool checks identifier format, segment rules and known code lists. It does not
            confirm that a company or LLP exists, is active, or holds the identifier on the MCA
            register. Verify against official records before relying on a result.
          </p>
          <p className="footer-note">
            Identifiers stay in this browser tab. Nothing is uploaded or stored.
          </p>
        </div>
      </footer>
    </div>
  );
}
