import type { ReactNode } from 'react';
import { ConnectionBadge } from '../../components/ConnectionBadge';
import { ADMIN_NAV, type AdminSection } from './nav';

interface Props {
  section: AdminSection;
  onSection: (section: AdminSection) => void;
  title: string;
  version: string;
  connected: boolean;
  holyricsConnected: boolean;
  children: ReactNode;
}

/** Casca do painel: navegação lateral no desktop e abas inferiores no mobile. */
export function AdminShell({
  section,
  onSection,
  title,
  version,
  connected,
  holyricsConnected,
  children,
}: Props) {
  return (
    <div className="min-h-screen bg-ohc-canvas text-ohc-text md:flex">
      <aside className="hidden w-60 flex-none flex-col gap-1 border-r border-ohc-border bg-ohc-surface p-4 md:flex">
        <div className="mb-3 flex items-center gap-2 px-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ohc-slides-strong text-sm font-semibold text-white">
            O
          </span>
          <span className="text-sm font-semibold">OHC</span>
        </div>
        {ADMIN_NAV.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSection(item.key)}
            aria-current={section === item.key ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
              section === item.key
                ? 'bg-ohc-surface2 text-ohc-text'
                : 'text-ohc-muted hover:bg-ohc-surface2 hover:text-ohc-text'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                section === item.key ? 'bg-ohc-slides' : 'bg-ohc-muted'
              }`}
            />
            {item.label}
          </button>
        ))}
        <div className="flex-1" />
        <div className="flex items-center justify-between px-1 text-[11px] text-ohc-muted">
          <span>v{version}</span>
          <span>Admin</span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-2 px-4 py-3">
          <h1 className="text-xl font-semibold">{title}</h1>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-ohc-surface2 px-2 py-0.5 text-[11px] text-ohc-text sm:inline">
              OHC v{version}
            </span>
            <ConnectionBadge connected={connected} holyricsConnected={holyricsConnected} />
          </div>
        </header>

        <main className="flex-1 space-y-4 px-4 pb-24 md:pb-4">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-ohc-border bg-ohc-surface px-2 py-1.5 md:hidden">
          {ADMIN_NAV.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSection(item.key)}
              aria-current={section === item.key ? 'page' : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg px-3 py-1 text-[11px] ${
                section === item.key ? 'text-ohc-text' : 'text-ohc-muted'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  section === item.key ? 'bg-ohc-slides' : 'bg-ohc-muted'
                }`}
              />
              {item.short}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
