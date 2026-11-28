import type { ReactNode } from 'react';

type StatusKind = 'loading' | 'error' | 'empty';

interface StatusViewProps {
  kind: StatusKind;
  title: string;
  message?: string;
  action?: ReactNode;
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
      <p className="label">
        {kind === 'loading' ? 'Loading' : kind === 'error' ? 'Error' : 'Empty'}
        {kind === 'loading' && <span className="site-nav__spin" aria-hidden="true"> ↻</span>}
      </p>
      <h2 className="status__title">{title}</h2>
      {message && <p className="status__message">{message}</p>}
      {action && <div className="status__action">{action}</div>}
      {children}
    </section>
  );
}
