import type { ReactNode } from 'react';

type StatusKind = 'loading' | 'error' | 'empty';

interface StatusViewProps {
  kind: StatusKind;
  title: string;
  message?: string;
  action?: ReactNode;
  /** Isi tambahan, misalnya skeleton saat loading. */
  children?: ReactNode;
}

/** Satu komponen buat tiga kondisi data: loading, error, dan kosong. */
export function StatusView({ kind, title, message, action, children }: StatusViewProps) {
  return (
    <section
      className={`status status--${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live={kind === 'error' ? 'assertive' : 'polite'}
      aria-busy={kind === 'loading'}
    >
      <p className="eyebrow">{kind === 'loading' ? 'Memuat' : kind === 'error' ? 'Gagal' : 'Kosong'}</p>
      <h2 className="status__title">
        {kind === 'loading' && <span className="spinner" aria-hidden="true" />}
        {title}
      </h2>
      {message && <p className="status__message">{message}</p>}
      {action && <div className="status__action">{action}</div>}
      {children}
    </section>
  );
}
