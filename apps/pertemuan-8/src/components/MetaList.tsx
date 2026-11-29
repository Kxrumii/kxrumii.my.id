import type { ReactNode } from 'react';

export interface MetaItem {
  label: string;
  value: ReactNode;
}

/** Baris label–nilai bergaris tipis (label kapital kecil di kiri, nilai di kanan). */
export function MetaList({ items, className = '' }: { items: MetaItem[]; className?: string }) {
  const visible = items.filter((item) => item.value !== null && item.value !== undefined && item.value !== '');
  return (
    <dl className={`meta-list ${className}`}>
      {visible.map((item) => (
        <div key={item.label} className="meta-list__item">
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
