import { useEffect, useId, useState } from 'react';

interface SearchBarProps {
  value: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  delay?: number;
}

/**
 * Input pencarian controlled. Ketikan disimpan di state lokal lalu dikirim
 * ke URL setelah jeda singkat, supaya history nggak penuh tiap huruf.
 */
export function SearchBar({ value, onSearch, placeholder = 'Cari judul, artis, atau genre', delay = 250 }: SearchBarProps) {
  const id = useId();
  const [draft, setDraft] = useState(value);

  // URL berubah dari luar (Back/Forward, reset): samakan isi input.
  useEffect(() => setDraft(value), [value]);

  useEffect(() => {
    if (draft.trim() === value) return;
    const timer = setTimeout(() => onSearch(draft.trim()), delay);
    return () => clearTimeout(timer);
  }, [draft, value, delay, onSearch]);

  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(draft.trim());
      }}
    >
      <label htmlFor={id} className="eyebrow">Cari</label>
      <div className="search__field">
        <input
          id={id}
          type="search"
          value={draft}
          maxLength={80}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
        />
        {draft && (
          <button type="button" className="search__clear" aria-label="Hapus pencarian" onClick={() => { setDraft(''); onSearch(''); }}>
            ✕
          </button>
        )}
      </div>
    </form>
  );
}
