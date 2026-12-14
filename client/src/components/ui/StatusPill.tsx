import type { ReactNode } from 'react';

export type StatusTone = 'ok' | 'warn' | 'error' | 'info';

const TONES: Record<StatusTone, string> = {
  ok: 'bg-ohc-success-bg text-ohc-success-fg',
  warn: 'bg-ohc-warn-bg text-ohc-warn-fg',
  error: 'bg-ohc-danger-bg text-ohc-danger-fg',
  info: 'bg-ohc-surface2 text-ohc-text',
};

export function StatusPill({ tone = 'info', children }: { tone?: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${TONES[tone]}`}>
      {children}
    </span>
  );
}
