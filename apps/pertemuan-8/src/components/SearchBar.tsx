import { useEffect, useId, useState } from 'react';
import { validateQuery } from '../utils/validation';

interface SearchBarProps {
  value: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  delay?: number;
}

/**
 * Form pencarian controlled dengan validasi. Ketikan disimpan di state lokal; yang valid dikirim ke URL
 * setelah jeda singkat (biar history nggak penuh tiap huruf), yang nggak valid menampilkan pesan dan
 * nggak dikirim.
 */
export function SearchBar({ value, onSearch, placeholder = 'Title, artist, or genre', delay = 300 }: SearchBarProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [draft, setDraft] = useState(value);
  // Pesan baru ditampilkan setelah user mulai mengetik/submit, bukan saat halaman dibuka.
  const [touched, setTouched] = useState(false);
  const error = validateQuery(draft);
  const showError = touched && error !== null;

  // URL berubah dari luar (Back/Forward, reset): samakan isi input.
  useEffect(() => setDraft(value), [value]);

  useEffect(() => {
    if (error !== null || draft.trim() === value) return;
    const timer = setTimeout(() => onSearch(draft.trim()), delay);
    return () => clearTimeout(timer);
  }, [draft, error, value, delay, onSearch]);

  return (
    <form
      className="search"
      role="search"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (error === null) onSearch(draft.trim());
      }}
    >
      <label htmlFor={id} className="label">Search</label>
      <div className="search__field">
        <input
          id={id}
          type="search"
          value={draft}
          placeholder={placeholder}
          autoComplete="off"
          aria-invalid={showError}
          aria-describedby={showError ? errorId : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setTouched(true);
          }}
        />
        {draft && (
          <button
            type="button"
            className="search__clear"
            aria-label="Clear search"
            onClick={() => {
              setDraft('');
              setTouched(false);
              onSearch('');
            }}
          >
            ✕
          </button>
        )}
      </div>
      <p id={errorId} className="search__error" role="alert" aria-live="polite">
        {showError ? error : ''}
      </p>
    </form>
  );
}
