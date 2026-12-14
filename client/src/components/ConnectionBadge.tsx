interface Props {
  connected: boolean;
  holyricsConnected: boolean;
  label?: string;
}

/** Status de conexão do controller e do Holyrics, como pílula com ponto colorido. */
export function ConnectionBadge({ connected, holyricsConnected, label }: Props) {
  const tone = connected ? (holyricsConnected ? 'ok' : 'warn') : 'error';
  const dot =
    tone === 'ok' ? 'bg-ohc-success' : tone === 'warn' ? 'bg-ohc-warn' : 'bg-ohc-danger';
  const text =
    label || (connected ? (holyricsConnected ? 'Conectado' : 'Controller OK') : 'Desconectado');

  return (
    <span className="inline-flex flex-none items-center gap-1.5 rounded-full border border-ohc-border bg-ohc-surface px-2 py-0.5 text-[11px] text-ohc-text">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {text}
    </span>
  );
}
