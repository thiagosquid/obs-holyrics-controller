import { Button } from '../../components/ui/Button';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

/** Tela de senha do painel, exibida antes da casca administrativa. */
export function LoginScreen({ value, onChange, onSubmit }: Props) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ohc-canvas p-4 text-ohc-text">
      <div className="w-full max-w-sm rounded-xl bg-ohc-surface p-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ohc-slides-strong text-base font-semibold text-white">
            O
          </span>
          <span className="text-lg font-semibold">OHC</span>
        </div>
        <h1 className="text-lg font-semibold">Painel administrativo</h1>
        <p className="mt-1 mb-4 text-[11px] leading-relaxed text-ohc-muted">
          Entre com a senha administrativa para controlar o Holyrics, os docks e as sessões de
          palestrante.
        </p>
        <input
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
          placeholder="Senha administrativa"
          className="mb-3 w-full rounded-lg border border-ohc-border bg-ohc-canvas px-2 py-1.5 text-[13px] text-ohc-text focus:border-ohc-slides focus:outline-none"
        />
        <Button variant="primary" block onClick={onSubmit}>
          Entrar
        </Button>
      </div>
    </div>
  );
}
