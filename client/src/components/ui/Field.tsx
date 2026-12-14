import type { ReactNode } from 'react';

/** Classe padrão de inputs e selects do tema escuro. */
export const controlClass =
  'w-full rounded-lg border border-ohc-border bg-ohc-canvas px-2 py-1.5 text-[13px] text-ohc-text focus:border-ohc-slides focus:outline-none';

interface Props {
  label: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, children, className = '' }: Props) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-[11px] uppercase tracking-wide text-ohc-muted">{label}</span>
      {children}
    </label>
  );
}
