import type { ReactNode } from 'react';

interface Props {
  title?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Superfície padrão do tema: fundo `surface`, raio 12, padding 12. */
export function Card({ title, action, children, className = '' }: Props) {
  return (
    <section className={`rounded-xl bg-ohc-surface ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-2 px-3 pt-3">
          {title && <h2 className="text-[13px] font-semibold text-ohc-text">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-3">{children}</div>
    </section>
  );
}
