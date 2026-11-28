import type { NoteInput } from '../types';

export const NOTE_MIN = 10;
export const NOTE_MAX = 280;

export type NoteErrors = Partial<Record<keyof NoteInput, string>>;

export function validateNote(input: NoteInput): NoteErrors {
  const errors: NoteErrors = {};
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = 'Pilih rating 1 sampai 5.';
  }
  const length = input.text.trim().length;
  if (length === 0) errors.text = 'Catatan wajib diisi.';
  else if (length < NOTE_MIN) errors.text = `Catatan minimal ${NOTE_MIN} karakter (sekarang ${length}).`;
  else if (length > NOTE_MAX) errors.text = `Catatan maksimal ${NOTE_MAX} karakter (sekarang ${length}).`;
  return errors;
}

export function isValid(errors: NoteErrors): boolean {
  return Object.keys(errors).length === 0;
}
