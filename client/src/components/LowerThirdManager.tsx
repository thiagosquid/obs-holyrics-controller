import { useCallback, useEffect, useState } from 'react';
import type {
  LowerThirdPosition,
  LowerThirdPreset,
  LowerThirdState,
  LowerThirdStyle,
} from '../types';

interface LowerThirdManagerProps {
  password: string;
}

interface LowerThirdForm extends LowerThirdStyle {
  name: string;
}

const POSITIONS: Array<{ value: LowerThirdPosition; label: string }> = [
  { value: 'top-left', label: 'Superior esquerda' },
  { value: 'top-center', label: 'Superior centro' },
  { value: 'top-right', label: 'Superior direita' },
  { value: 'bottom-left', label: 'Inferior esquerda' },
  { value: 'bottom-center', label: 'Inferior centro' },
  { value: 'bottom-right', label: 'Inferior direita' },
];

const POSITION_CLASS: Record<LowerThirdPosition, string> = {
  'top-left': 'items-start justify-start',
  'top-center': 'items-start justify-center',
  'top-right': 'items-start justify-end',
  'bottom-left': 'items-end justify-start',
  'bottom-center': 'items-end justify-center',
  'bottom-right': 'items-end justify-end',
};

const EMPTY_FORM: LowerThirdForm = {
  name: '',
  title: '',
  subtitle: '',
  backgroundColor: 'rgba(15, 23, 42, 0.85)',
  textColor: '#ffffff',
  position: 'bottom-left',
  fontSize: 36,
};

export default function LowerThirdManager({ password }: LowerThirdManagerProps) {
  const [presets, setPresets] = useState<LowerThirdPreset[]>([]);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [form, setForm] = useState<LowerThirdForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const overlayUrl = `${window.location.origin}/lowerthird`;

  const isValidColor = (value: string) => {
    const color = value.trim();
    return (
      /^#[0-9a-f]{3,8}$/i.test(color) ||
      /^(rgb|hsl)a?\(\s*[\d.,%\s/-]+\s*\)$/i.test(color)
    );
  };

  const request = useCallback(
    async (path: string, method = 'GET', body?: unknown) => {
      const res = await fetch(`/api${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Password': password,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return res.json();
    },
    [password]
  );

  const applyState = (state: Partial<LowerThirdState>) => {
    if (Array.isArray(state.presets)) setPresets(state.presets);
    if (state.activePresetId !== undefined) setActivePresetId(state.activePresetId);
  };

  const load = useCallback(async () => {
    try {
      const res = await request('/admin/lower-thirds');
      if (res.status === 'ok') {
        applyState(res);
      } else {
        setMessage(res.error || 'Erro ao carregar lower thirds.');
      }
    } catch {
      setMessage('Servidor indisponível.');
    }
  }, [request]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [load]);

  const submit = async () => {
    if (busy) return;
    const name = form.name.trim();
    if (!name) {
      setMessage('Informe um nome para o preset.');
      return;
    }

    if (!isValidColor(form.backgroundColor) || !isValidColor(form.textColor)) {
      setMessage('Cor inválida: use #RRGGBB, #RRGGBBAA, rgba(...) ou hsl(...).');
      return;
    }

    const style: LowerThirdStyle = {
      title: form.title,
      subtitle: form.subtitle,
      backgroundColor: form.backgroundColor,
      textColor: form.textColor,
      position: form.position,
      fontSize: form.fontSize,
    };

    setBusy(true);
    try {
      const res = editingId
        ? await request(`/admin/lower-thirds/${editingId}`, 'POST', { name, style })
        : await request('/admin/lower-thirds', 'POST', { name, style });

      if (res.status === 'ok') {
        setMessage(editingId ? 'Preset atualizado.' : 'Preset criado.');
        setForm(EMPTY_FORM);
        setEditingId(null);
        await load();
      } else {
        setMessage(res.error || 'Erro ao salvar preset.');
      }
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setBusy(false);
    }
  };

  const setActive = async (id: string | null) => {
    try {
      const res = await request('/admin/lower-thirds/active', 'POST', { id });
      if (res.status === 'ok') {
        applyState(res);
        setMessage(id ? 'Preset no ar.' : 'Nada no ar.');
      } else {
        setMessage(res.error || 'Erro ao ativar preset.');
      }
    } catch {
      setMessage('Servidor indisponível.');
    }
  };

  const remove = async (preset: LowerThirdPreset) => {
    if (!confirm(`Excluir o preset "${preset.name}"?`)) return;
    try {
      const res = await request(`/admin/lower-thirds/${preset.id}/delete`, 'POST');
      if (res.status === 'ok') {
        if (editingId === preset.id) {
          setEditingId(null);
          setForm(EMPTY_FORM);
        }
        setMessage('Preset excluído.');
        await load();
      } else {
        setMessage(res.error || 'Erro ao excluir preset.');
      }
    } catch {
      setMessage('Servidor indisponível.');
    }
  };

  const startEdit = (preset: LowerThirdPreset) => {
    setEditingId(preset.id);
    setForm({ name: preset.name, ...preset.style });
    setMessage('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMessage('');
  };

  const copyOverlayUrl = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(overlayUrl);
    }
  };

  const inputClass = 'w-full bg-ohc-canvas border border-ohc-border rounded p-2 text-sm';
  const labelClass = 'block text-xs text-ohc-muted mb-1';

  const previewFontSize = Math.max(10, Math.min(18, Math.round(form.fontSize / 2)));

  return (
    <section className="bg-ohc-surface p-4 rounded-lg space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Lower thirds</h2>
        <span className={`text-xs px-2 py-0.5 rounded ${activePresetId ? 'bg-ohc-success-bg' : 'bg-ohc-surface2'}`}>
          {activePresetId ? 'No ar' : 'Nada no ar'}
        </span>
      </div>

      <p className="text-xs text-ohc-muted">
        Overlay para o OBS:{' '}
        <span className="text-ohc-text break-all">{overlayUrl}</span>{' '}
        <button
          onClick={copyOverlayUrl}
          className="bg-ohc-surface2 hover:bg-slate-600 px-2 py-0.5 rounded text-xs"
        >
          {copied ? 'Copiado!' : 'Copiar'}
        </button>
      </p>

      {!activePresetId && (
        <p className="text-xs text-ohc-muted">
          Nenhum preset está no ar — o overlay fica transparente.
        </p>
      )}

      <div className="relative h-24 rounded bg-ohc-canvas overflow-hidden border border-ohc-border">
        <div className={`absolute inset-0 flex p-2 ${POSITION_CLASS[form.position]}`}>
          <div
            className="rounded px-2 py-1 max-w-[80%]"
            style={{ backgroundColor: form.backgroundColor, color: form.textColor }}
          >
            <div className="font-bold leading-tight" style={{ fontSize: previewFontSize }}>
              {form.title || 'Título de exemplo'}
            </div>
            {form.subtitle && (
              <div
                className="leading-snug"
                style={{ fontSize: Math.max(8, Math.round(previewFontSize * 0.6)) }}
              >
                {form.subtitle}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label htmlFor="lt-name" className={labelClass}>Nome do preset</label>
          <input
            id="lt-name"
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Ex.: Bem-vindo"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lt-position" className={labelClass}>Posição</label>
          <select
            id="lt-position"
            value={form.position}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                position: e.target.value as LowerThirdPosition,
              }))
            }
            className={inputClass}
          >
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="lt-title" className={labelClass}>Título</label>
          <input
            id="lt-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Texto principal"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lt-subtitle" className={labelClass}>Subtítulo</label>
          <input
            id="lt-subtitle"
            type="text"
            value={form.subtitle}
            onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
            placeholder="Texto secundário (opcional)"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lt-bg" className={labelClass}>Cor de fundo</label>
          <div className="relative">
            <input
              id="lt-bg"
              type="text"
              value={form.backgroundColor}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, backgroundColor: e.target.value }))
              }
              placeholder="#0f172a ou rgba(15, 23, 42, 0.85)"
              className={`${inputClass} pl-9`}
            />
            <span
              className="absolute left-2 top-1/2 -translate-y-1/2 h-5 w-5 rounded border border-ohc-border"
              style={{ backgroundColor: form.backgroundColor }}
            />
          </div>
        </div>
        <div>
          <label htmlFor="lt-text" className={labelClass}>Cor do texto</label>
          <div className="relative">
            <input
              id="lt-text"
              type="text"
              value={form.textColor}
              onChange={(e) => setForm((prev) => ({ ...prev, textColor: e.target.value }))}
              placeholder="#ffffff"
              className={`${inputClass} pl-9`}
            />
            <span
              className="absolute left-2 top-1/2 -translate-y-1/2 h-5 w-5 rounded border border-ohc-border"
              style={{ backgroundColor: form.textColor }}
            />
          </div>
        </div>
        <div>
          <label htmlFor="lt-size" className={labelClass}>Tamanho do título (px)</label>
          <input
            id="lt-size"
            type="number"
            min={8}
            max={200}
            value={form.fontSize}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                fontSize: Number(e.target.value) || prev.fontSize,
              }))
            }
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={submit}
          disabled={busy}
          className="bg-ohc-primary hover:bg-sky-800 disabled:opacity-50 px-4 py-2 rounded text-sm"
        >
          {editingId ? 'Salvar alterações' : 'Criar preset'}
        </button>
        {editingId && (
          <button
            onClick={cancelEdit}
            className="bg-ohc-surface2 hover:bg-slate-600 px-4 py-2 rounded text-sm"
          >
            Cancelar edição
          </button>
        )}
        <button
          onClick={() => setActive(null)}
          disabled={!activePresetId}
          className="bg-ohc-warn-bg hover:bg-amber-900 disabled:opacity-50 px-4 py-2 rounded text-sm"
        >
          Desativar
        </button>
      </div>

      {message && <p className="text-xs text-ohc-text">{message}</p>}

      {presets.length === 0 && (
        <p className="text-sm text-ohc-muted">Nenhum lower third criado.</p>
      )}

      <div className="space-y-2">
        {presets.map((preset) => {
          const isActive = preset.id === activePresetId;
          return (
            <div
              key={preset.id}
              className={`p-3 rounded text-sm space-y-2 border ${
                isActive ? 'bg-ohc-canvas border-green-700' : 'bg-ohc-canvas border-transparent'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{preset.name}</span>
                    {isActive && (
                      <span className="text-xs px-2 py-0.5 rounded bg-ohc-success-bg">No ar</span>
                    )}
                  </div>
                  <div className="text-ohc-text text-xs mt-1 truncate">
                    {preset.style.title || '(sem título)'}
                    {preset.style.subtitle ? ` — ${preset.style.subtitle}` : ''}
                  </div>
                  <div className="text-ohc-muted text-xs mt-1">
                    {POSITIONS.find((p) => p.value === preset.style.position)?.label} ·{' '}
                    {preset.style.fontSize}px
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 flex-shrink-0">
                  <button
                    onClick={() => setActive(isActive ? null : preset.id)}
                    className={`px-3 py-2 rounded text-xs ${
                      isActive
                        ? 'bg-ohc-warn-bg hover:bg-amber-900'
                        : 'bg-ohc-success-bg hover:bg-green-900'
                    }`}
                  >
                    {isActive ? 'Desativar' : 'Ativar'}
                  </button>
                  <button
                    onClick={() => startEdit(preset)}
                    className="bg-ohc-surface2 hover:bg-slate-600 px-3 py-2 rounded text-xs"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => remove(preset)}
                    className="bg-ohc-danger-bg hover:bg-red-900 px-3 py-2 rounded text-xs"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
