interface Props {
  title: string;
  hint?: string;
}

/** Estado vazio padrão (lista sem itens, sem conexão): marca neutra + título + dica. */
export function EmptyState({ title, hint }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ohc-surface2 text-sm text-ohc-muted">
        –
      </span>
      <p className="text-[13px] text-ohc-text">{title}</p>
      {hint && <p className="text-[11px] text-ohc-muted">{hint}</p>}
    </div>
  );
}
