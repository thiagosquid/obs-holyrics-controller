import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  OverlayElement,
  OverlayElementType,
  OverlayPreset,
  OverlayState,
  OverlayTheme,
} from '../types';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';
import { Field } from './ui/Field';
import { MessageBanner } from './ui/MessageBanner';
import OverlayCanvas from './overlay/OverlayCanvas';
import {
  DEFAULT_OVERLAY_THEME,
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  ELEMENT_DEFAULTS,
  ELEMENT_DESCRIPTIONS,
  ELEMENT_LABELS,
} from './overlay/design';

interface Props {
  password: string;
}

type Tab = 'elementos' | 'tema' | 'cenas';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'elementos', label: 'Elementos' },
  { key: 'tema', label: 'Tema' },
  { key: 'cenas', label: 'Cenas' },
];

const ELEMENT_TYPES: OverlayElementType[] = ['name', 'social', 'offering', 'schedule'];

const FONT_OPTIONS = [
  { value: DEFAULT_OVERLAY_THEME.fontFamily, label: 'Sans do sistema' },
  { value: "Georgia, 'Times New Roman', serif", label: 'Serifada' },
  { value: "'Trebuchet MS', 'Segoe UI', sans-serif", label: 'Trebuchet' },
  { value: "'Courier New', monospace", label: 'Monoespaçada' },
  { value: "'Palatino Linotype', 'Book Antiqua', serif", label: 'Palatino' },
  { value: "Impact, 'Arial Black', sans-serif", label: 'Impacto' },
];

/**
 * Painel de gestão do sistema de overlays: elementos (com editor de posição),
 * tema global e cenas. Substitui o antigo gerenciador de lower third.
 */
export default function OverlayManager({ password }: Props) {
  const [presets, setPresets] = useState<OverlayPreset[]>([]);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('elementos');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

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

  const applyState = (state: Partial<OverlayState>) => {
    if (Array.isArray(state.presets)) setPresets(state.presets);
    if (state.activePresetId !== undefined) setActivePresetId(state.activePresetId);
  };

  const load = useCallback(async () => {
    try {
      const res = await request('/admin/overlays');
      if (res.status === 'ok') applyState(res);
      else setMessage(res.error || 'Erro ao carregar as cenas.');
    } catch {
      setMessage('Servidor indisponível.');
    }
  }, [request]);

  useEffect(() => {
    load();
  }, [load]);

  const preset = useMemo(
    () => presets.find((p) => p.id === (editingId ?? activePresetId)) ?? null,
    [presets, editingId, activePresetId]
  );

  /* ------------------------------------------------------------------ */
  /* Edição local                                                         */
  /* ------------------------------------------------------------------ */

  const [draft, setDraft] = useState<OverlayPreset | null>(null);

  useEffect(() => {
    setDraft(preset ? JSON.parse(JSON.stringify(preset)) : null);
  }, [preset?.id, preset?.updatedAt]);

  // O painel edita o rascunho, para refletir o arraste antes de salvar.
  const selected = useMemo(
    () => draft?.elements.find((el) => el.id === selectedId) ?? null,
    [draft, selectedId]
  );

  const updateElement = (id: string, patch: Partial<OverlayElement>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? ({ ...el, ...patch } as OverlayElement) : el
        ),
      };
    });
  };

  const updateElementContent = (id: string, content: Record<string, unknown>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? ({ ...el, content: { ...el.content, ...content } } as OverlayElement) : el
        ),
      };
    });
  };

  const updateTheme = (patch: Partial<OverlayTheme>) => {
    setDraft((prev) => (prev ? { ...prev, theme: { ...prev.theme, ...patch } } : prev));
  };

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      const res = await request(`/admin/overlays/${draft.id}`, 'POST', {
        name: draft.name,
        theme: draft.theme,
        elements: draft.elements,
      });
      if (res.status === 'ok') {
        setMessage('Cena salva.');
        await load();
      } else {
        setMessage(res.error || 'Erro ao salvar a cena.');
      }
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setBusy(false);
    }
  };

  const createPreset = async () => {
    const name = prompt('Nome da nova cena:');
    if (!name) return;
    const res = await request('/admin/overlays', 'POST', {
      name,
      theme: DEFAULT_OVERLAY_THEME,
      elements: [],
    });
    if (res.status === 'ok') {
      setEditingId(res.preset.id);
      setTab('elementos');
      await load();
    }
  };

  const addElement = async (type: OverlayElementType) => {
    if (!draft) return;
    const res = await request(`/admin/overlays/${draft.id}/elements`, 'POST', { type });
    if (res.status === 'ok') {
      await load();
      const created = res.preset?.elements?.[res.preset.elements.length - 1];
      if (created) setSelectedId(created.id);
    } else {
      setMessage(res.error || 'Erro ao adicionar o elemento.');
    }
  };

  const removeElement = async (id: string) => {
    if (!draft) return;
    const res = await request(`/admin/overlays/${draft.id}/elements/${id}/delete`, 'POST');
    if (res.status === 'ok') {
      setSelectedId(null);
      await load();
    }
  };

  const setActive = async (id: string | null) => {
    const res = await request('/admin/overlays/active', 'POST', { id });
    if (res.status === 'ok') applyState(res);
    else setMessage(res.error || 'Erro ao ativar a cena.');
  };

  const removePreset = async (id: string) => {
    if (!confirm('Excluir esta cena?')) return;
    const res = await request(`/admin/overlays/${id}/delete`, 'POST');
    if (res.status === 'ok') {
      if (editingId === id) setEditingId(null);
      await load();
    }
  };

  /* ------------------------------------------------------------------ */
  /* Editor de arrasto                                                    */
  /* ------------------------------------------------------------------ */

  const [canvasEl, setCanvasEl] = useState<HTMLDivElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [canvasScale, setCanvasScale] = useState(0.3);

  // Callback ref: o canvas só existe depois que a cena carrega, então o
  // observador precisa acompanhar a montagem real do nó.
  useEffect(() => {
    if (!canvasEl) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) setCanvasScale(width / DESIGN_WIDTH);
    });
    observer.observe(canvasEl);
    return () => observer.disconnect();
  }, [canvasEl]);

  const onPointerDown = (event: React.PointerEvent, element: OverlayElement) => {
    event.preventDefault();
    try {
      (event.target as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // Captura de ponteiro é opcional: sem ela o arraste segue pelo wrapper.
    }
    dragRef.current = {
      id: element.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: element.x,
      origY: element.y,
    };
    setSelectedId(element.id);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || !draft) return;
    const dx = (event.clientX - drag.startX) / canvasScale;
    const dy = (event.clientY - drag.startY) / canvasScale;
    const x = Math.round(Math.min(Math.max(drag.origX + dx, -elementWidth(drag.id, draft) + 40), DESIGN_WIDTH - 40));
    const y = Math.round(Math.min(Math.max(drag.origY + dy, 0), DESIGN_HEIGHT - 24));
    updateElement(drag.id, { x, y } as Partial<OverlayElement>);
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  /* ------------------------------------------------------------------ */
  /* Render                                                               */
  /* ------------------------------------------------------------------ */

  return (
    <section className="space-y-3">
      <Card
        title="Overlays"
        action={
          <span
            className={`rounded px-2 py-0.5 text-[11px] ${
              activePresetId ? 'bg-ohc-success-bg' : 'bg-ohc-surface2'
            }`}
          >
            {activePresetId ? 'No ar' : 'Nada no ar'}
          </span>
        }
      >
        <div className="space-y-3">
          <nav className="flex gap-1 rounded-lg bg-ohc-canvas p-1">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-current={tab === item.key ? 'true' : undefined}
                className={`flex-1 rounded-md px-2 py-1.5 text-[12px] transition ${
                  tab === item.key ? 'bg-ohc-surface2 text-ohc-text' : 'text-ohc-muted'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {tab === 'cenas' && (
            <div className="space-y-2">
              <Button onClick={createPreset} className="w-full">
                Nova cena
              </Button>
              {presets.length === 0 && (
                <EmptyState title="Nenhuma cena" hint="Crie a primeira cena de overlays." />
              )}
              {presets.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                    item.id === activePresetId
                      ? 'border-green-700 bg-ohc-canvas'
                      : 'border-transparent bg-ohc-canvas'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">{item.name}</p>
                    <p className="text-[11px] text-ohc-muted">
                      {item.elements.length} elemento(s) ·{' '}
                      {item.elements.filter((el) => el.visible).length} no ar
                    </p>
                  </div>
                  <div className="flex flex-none gap-1">
                    <Button
                      variant={item.id === activePresetId ? 'danger' : 'success'}
                      className="px-2 py-1"
                      onClick={() => setActive(item.id === activePresetId ? null : item.id)}
                    >
                      {item.id === activePresetId ? 'Desativar' : 'Ativar'}
                    </Button>
                    <Button
                      className="px-2 py-1"
                      onClick={() => {
                        setEditingId(item.id);
                        setTab('elementos');
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      variant="danger"
                      className="px-2 py-1"
                      onClick={() => removePreset(item.id)}
                    >
                      Excluir
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab !== 'cenas' && !draft && (
            <EmptyState
              title="Nenhuma cena selecionada"
              hint="Crie uma cena na aba Cenas para começar."
            />
          )}

          {tab !== 'cenas' && draft && (
            <>
              <div className="flex items-center gap-2">
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="flex-1 rounded-lg border border-ohc-border bg-ohc-canvas px-2 py-1.5 text-[13px] text-ohc-text"
                />
                <Button variant="primary" onClick={save} disabled={busy}>
                  Salvar
                </Button>
              </div>

              {tab === 'tema' ? (
                <ThemePanel theme={draft.theme} onChange={updateTheme} />
              ) : (
                <>
                  <div
                    ref={setCanvasEl}
                    className="w-full overflow-hidden rounded-lg border border-ohc-border bg-black/60"
                  >
                    <div
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerUp}
                    >
                      <OverlayCanvas
                        elements={draft.elements}
                        theme={draft.theme}
                        scale={canvasScale}
                        editable
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onElementPointerDown={onPointerDown}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-ohc-muted">
                    Clique em um elemento no preview para selecioná-lo e arrastá-lo.
                  </p>

                  <div className="flex flex-wrap gap-1">
                    {ELEMENT_TYPES.map((type) => (
                      <Button key={type} className="px-2 py-1" onClick={() => addElement(type)}>
                        + {ELEMENT_LABELS[type]}
                      </Button>
                    ))}
                  </div>

                  {selected ? (
                    <ElementPanel
                      element={selected}
                      onChange={(patch) => updateElement(selected.id, patch)}
                      onContent={(content) => updateElementContent(selected.id, content)}
                      onRemove={() => removeElement(selected.id)}
                    />
                  ) : (
                    <EmptyState title="Nenhum elemento selecionado" hint="Escolha um elemento." />
                  )}
                </>
              )}
            </>
          )}

          {message && <MessageBanner tone="success">{message}</MessageBanner>}
        </div>
      </Card>
    </section>
  );
}

function elementWidth(id: string, preset: OverlayPreset): number {
  return preset.elements.find((el) => el.id === id)?.width ?? 100;
}

/* -------------------------------------------------------------------- */
/* Painel de tema                                                        */
/* -------------------------------------------------------------------- */

function ThemePanel({
  theme,
  onChange,
}: {
  theme: OverlayTheme;
  onChange: (patch: Partial<OverlayTheme>) => void;
}) {
  const colors: Array<{ key: keyof OverlayTheme; label: string }> = [
    { key: 'backgroundColor', label: 'Fundo' },
    { key: 'accentColor', label: 'Dourado (fios)' },
    { key: 'textColor', label: 'Texto' },
    { key: 'subtitleColor', label: 'Função' },
  ];

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {colors.map((color) => (
        <Field key={color.key} label={color.label}>
          <div className="relative">
            <input
              value={String(theme[color.key])}
              onChange={(e) => onChange({ [color.key]: e.target.value } as Partial<OverlayTheme>)}
              className="w-full rounded-lg border border-ohc-border bg-ohc-canvas px-2 py-1.5 pl-8 text-[13px] text-ohc-text"
            />
            <span
              className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded border border-ohc-border"
              style={{ backgroundColor: String(theme[color.key]) }}
            />
          </div>
        </Field>
      ))}
      <Field label="Fonte">
        <select
          value={theme.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value })}
          className="w-full rounded-lg border border-ohc-border bg-ohc-canvas px-2 py-1.5 text-[13px] text-ohc-text"
        >
          {FONT_OPTIONS.map((font) => (
            <option key={font.value} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={`Cantos (${theme.radius}px)`}>
        <input
          type="range"
          min={0}
          max={32}
          value={theme.radius}
          onChange={(e) => onChange({ radius: Number(e.target.value) })}
          className="w-full"
        />
      </Field>
    </div>
  );
}

/* -------------------------------------------------------------------- */
/* Painel de conteúdo do elemento                                        */
/* -------------------------------------------------------------------- */

function ElementPanel({
  element,
  onChange,
  onContent,
  onRemove,
}: {
  element: OverlayElement;
  onChange: (patch: Partial<OverlayElement>) => void;
  onContent: (content: Record<string, unknown>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2 rounded-lg bg-ohc-canvas p-2">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold">
          {ELEMENT_LABELS[element.type]}
        </span>
        <div className="flex gap-1">
          <Button
            variant={element.visible ? 'danger' : 'success'}
            className="px-2 py-1"
            onClick={() => onChange({ visible: !element.visible })}
          >
            {element.visible ? 'No ar' : 'Fora do ar'}
          </Button>
          <Button variant="danger" className="px-2 py-1" onClick={onRemove}>
            Remover
          </Button>
        </div>
      </div>
      <p className="text-[11px] text-ohc-muted">{ELEMENT_DESCRIPTIONS[element.type]}</p>

      <div className="grid grid-cols-2 gap-2">
        <Field label="X (px)">
          <input
            type="number"
            value={Math.round(element.x)}
            onChange={(e) => onChange({ x: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
          />
        </Field>
        <Field label="Y (px)">
          <input
            type="number"
            value={Math.round(element.y)}
            onChange={(e) => onChange({ y: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
          />
        </Field>
        <Field label="Largura">
          <input
            type="number"
            value={Math.round(element.width)}
            onChange={(e) => onChange({ width: Number(e.target.value) || 100 })}
            className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
          />
        </Field>
        <Field label="Altura">
          <input
            type="number"
            value={Math.round(element.height)}
            onChange={(e) => onChange({ height: Number(e.target.value) || 40 })}
            className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
          />
        </Field>
      </div>

      {element.type === 'name' && (
        <>
          <Field label="Nome">
            <input
              value={element.content.name}
              onChange={(e) => onContent({ name: e.target.value })}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[13px] text-ohc-text"
            />
          </Field>
          <Field label="Função">
            <input
              value={element.content.role}
              onChange={(e) => onContent({ role: e.target.value })}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[13px] text-ohc-text"
            />
          </Field>
          <Field label="Tamanho do nome (px)">
            <input
              type="number"
              min={8}
              max={200}
              value={element.content.fontSize}
              onChange={(e) => onContent({ fontSize: Number(e.target.value) || 40 })}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[13px] text-ohc-text"
            />
          </Field>
          <label className="flex items-center gap-2 text-[12px] text-ohc-muted">
            <input
              type="checkbox"
              checked={element.content.showRole}
              onChange={(e) => onContent({ showRole: e.target.checked })}
            />
            Mostrar a função
          </label>
        </>
      )}

      {element.type === 'social' && (
        <>
          {element.content.networks.map((network, i) => (
            <div key={i} className="flex gap-1">
              <input
                value={network.network}
                placeholder="Rede"
                onChange={(e) => {
                  const networks = [...element.content.networks];
                  networks[i] = { ...network, network: e.target.value };
                  onContent({ networks });
                }}
                className="w-28 rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
              />
              <input
                value={network.handle}
                placeholder="@perfil"
                onChange={(e) => {
                  const networks = [...element.content.networks];
                  networks[i] = { ...network, handle: e.target.value };
                  onContent({ networks });
                }}
                className="flex-1 rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
              />
              <Button
                variant="danger"
                className="px-2 py-1"
                onClick={() =>
                  onContent({
                    networks: element.content.networks.filter((_, j) => j !== i),
                  })
                }
              >
                ×
              </Button>
            </div>
          ))}
          <Button
            className="w-full"
            onClick={() =>
              onContent({
                networks: [...element.content.networks, { network: 'instagram', handle: '' }],
              })
            }
          >
            + Rede
          </Button>
          <Field label="Trocar de rede a cada (ms, 0 = todas)">
            <input
              type="number"
              min={0}
              max={60000}
              value={element.content.intervalMs}
              onChange={(e) => onContent({ intervalMs: Number(e.target.value) || 0 })}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
            />
          </Field>
        </>
      )}

      {element.type === 'offering' && (
        <>
          <Field label="Título">
            <input
              value={element.content.label}
              onChange={(e) => onContent({ label: e.target.value })}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[13px] text-ohc-text"
            />
          </Field>
          <Field label="Chave Pix ou link (QR)">
            <input
              value={element.content.qrPayload}
              onChange={(e) => onContent({ qrPayload: e.target.value })}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[13px] text-ohc-text"
            />
          </Field>
          <Field label="Detalhes">
            <textarea
              value={element.content.details}
              onChange={(e) => onContent({ details: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[13px] text-ohc-text"
            />
          </Field>
        </>
      )}

      {element.type === 'schedule' && (
        <>
          {element.content.days.map((day, i) => (
            <div key={i} className="flex gap-1">
              <input
                value={day.label}
                placeholder="Domingo"
                onChange={(e) => {
                  const days = [...element.content.days];
                  days[i] = { ...day, label: e.target.value };
                  onContent({ days });
                }}
                className="flex-1 rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
              />
              <input
                value={day.time}
                placeholder="19:00"
                onChange={(e) => {
                  const days = [...element.content.days];
                  days[i] = { ...day, time: e.target.value };
                  onContent({ days });
                }}
                className="w-28 rounded-lg border border-ohc-border bg-ohc-surface px-2 py-1 text-[12px] text-ohc-text"
              />
              <Button
                variant="danger"
                className="px-2 py-1"
                onClick={() => onContent({ days: element.content.days.filter((_, j) => j !== i) })}
              >
                ×
              </Button>
            </div>
          ))}
          <Button
            className="w-full"
            onClick={() => onContent({ days: [...element.content.days, { label: '', time: '' }] })}
          >
            + Dia
          </Button>
        </>
      )}
    </div>
  );
}

export { ELEMENT_DEFAULTS };
