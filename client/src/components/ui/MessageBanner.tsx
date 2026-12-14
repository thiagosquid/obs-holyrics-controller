import type { ReactNode } from 'react';

const TONES = {
  success: 'bg-ohc-success-bg text-ohc-success-fg',
  error: 'bg-ohc-danger-bg text-ohc-danger-fg',
} as const;

interface Props {
  tone: keyof typeof TONES;
  children: ReactNode;
}

/** Faixa curta de retorno de comando/erro, com contraste garantido sobre fundo escuro. */
export function MessageBanner({ tone, children }: Props) {
  return (
    <div className={`rounded-md px-2 py-1.5 text-[11px] ${TONES[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
