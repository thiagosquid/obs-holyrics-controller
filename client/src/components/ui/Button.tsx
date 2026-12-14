import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success' | 'warn';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ohc-primary text-ohc-primary-fg hover:bg-sky-800 active:bg-sky-900',
  secondary: 'bg-ohc-surface2 text-ohc-text hover:bg-slate-600 active:bg-slate-500',
  danger: 'bg-ohc-danger-bg text-ohc-danger-fg hover:bg-red-900 active:bg-red-950',
  ghost: 'text-ohc-muted hover:bg-ohc-surface2 hover:text-ohc-text',
  success: 'bg-ohc-success-bg text-ohc-success-fg hover:bg-green-900',
  warn: 'bg-ohc-warn-bg text-ohc-warn-fg hover:bg-amber-900',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  block?: boolean;
  children: ReactNode;
}

/** Botão base dos docks e do painel: variantes tonais que passam contraste em fundo escuro. */
export function Button({ variant = 'secondary', block = false, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      className={[
        'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        block ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
