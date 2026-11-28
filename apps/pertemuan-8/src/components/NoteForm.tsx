import { useId, useState, type FormEvent } from 'react';
import { useCollection } from '../context/CollectionContext';
import type { ReleaseSummary } from '../types';
import { isValid, NOTE_MAX, NOTE_MIN, validateNote } from '../utils/validation';

/**
 * Form state: rating dan catatan dengar sebagai controlled input. Error tampil
 * setelah field disentuh atau form dikirim; data disimpan ke Context (localStorage).
 * Pasang dengan `key={release.id}` supaya state-nya reset saat pindah rilisan.
 */
export function NoteForm({ release }: { release: ReleaseSummary }) {
  const { get, saveNote, clearNote } = useCollection();
  const existing = get(release.id)?.note ?? null;
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.text ?? '');
  const [touched, setTouched] = useState({ rating: false, text: false });
  const [submitted, setSubmitted] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const id = useId();

  const errors = validateNote({ rating, text });
  const show = (field: 'rating' | 'text') => (submitted || touched[field]) && errors[field];
  const length = text.trim().length;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!isValid(errors)) return;
    saveNote(release, { rating, text });
    setSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
  }

  return (
    <form className="note-form" noValidate onSubmit={handleSubmit}>
      <fieldset className="note-form__rating" aria-describedby={show('rating') ? `${id}-rating-error` : undefined}>
        <legend className="label">Rating</legend>
        <div className="stars" onBlur={() => setTouched((value) => ({ ...value, rating: true }))}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? 'is-on' : ''}>
              <input
                type="radio"
                name={`${id}-rating`}
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
              />
              <span aria-hidden="true">★</span>
              <span className="sr-only">{n} dari 5</span>
            </label>
          ))}
        </div>
        {show('rating') && <p id={`${id}-rating-error`} className="field-error">{errors.rating}</p>}
      </fieldset>

      <div className="note-form__field">
        <label htmlFor={`${id}-text`} className="label">Catatan dengar</label>
        <textarea
          id={`${id}-text`}
          value={text}
          rows={4}
          maxLength={NOTE_MAX + 40}
          placeholder="Lagu mana yang paling nempel? Kapan kamu dengerin album ini?"
          aria-invalid={Boolean(show('text'))}
          aria-describedby={`${id}-text-help${show('text') ? ` ${id}-text-error` : ''}`}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => setTouched((value) => ({ ...value, text: true }))}
        />
        <p id={`${id}-text-help`} className={`field-help${length > NOTE_MAX ? ' is-over' : ''}`}>
          {length}/{NOTE_MAX} karakter · minimal {NOTE_MIN}
        </p>
        {show('text') && <p id={`${id}-text-error`} className="field-error">{errors.text}</p>}
      </div>

      <div className="note-form__actions">
        <button type="submit" className="cta cta--small">
          {existing ? 'Perbarui catatan' : 'Simpan catatan'}
        </button>
        {existing && (
          <button type="button" className="text-link" onClick={() => clearNote(release.id)}>
            Hapus catatan
          </button>
        )}
        {savedAt && <p className="field-success" role="status">Tersimpan di koleksi · {savedAt}</p>}
      </div>
    </form>
  );
}
