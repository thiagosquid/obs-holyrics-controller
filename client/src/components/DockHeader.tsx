import { ConnectionBadge } from './ConnectionBadge';

interface DockHeaderProps {
  title: string;
  subtitle?: string;
  /** Classe Tailwind de fundo do selo (ex.: bg-ohc-lyrics-strong). */
  accent: string;
  connected: boolean;
  holyricsConnected: boolean;
  /** Versão do OHC (ex.: "1.0.2"). Exibida de forma discreta. */
  version?: string;
}

/**
 * Cabeçalho unificado dos docks do OBS: selo com o monograma do dock, título,
 * subtítulo, versão e status de conexão. Ícones definitivos entram no lugar do
 * monograma quando o conjunto de ícones do projeto existir.
 */
export function DockHeader({
  title,
  subtitle,
  accent,
  connected,
  holyricsConnected,
  version,
}: DockHeaderProps) {
  return (
    <header className="flex items-center gap-3">
      <span
        className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg text-sm font-semibold text-white ${accent}`}
      >
        {title.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold leading-tight text-ohc-text">{title}</h1>
        {subtitle && (
          <p className="mt-0.5 truncate text-[11px] leading-tight text-ohc-muted">{subtitle}</p>
        )}
      </div>
      {version && <span className="flex-none text-[11px] text-ohc-muted">v{version}</span>}
      <ConnectionBadge connected={connected} holyricsConnected={holyricsConnected} />
    </header>
  );
}
