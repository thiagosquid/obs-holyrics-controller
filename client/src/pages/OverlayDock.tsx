import { useCallback, useEffect, useState } from 'react';
import { useOverlay } from '../hooks/useOverlay';
import { DockHeader } from '../components/DockHeader';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { MessageBanner } from '../components/ui/MessageBanner';
import type { OverlayElement, OverlayElementType, OverlayPreset } from '../types';
import { ELEMENT_LABELS } from '../components/overlay/design';

const TABS: OverlayElementType[] = ['name', 'social', 'offering', 'schedule'];

/** Rótulo curto do conteúdo de cada elemento, para a lista do dock. */
function elementSummary(element: OverlayElement): string {
  switch (element.type) {
    case 'name':
      return element.content.name || '(sem nome)';
    case 'social':
      return element.content.networks.map((n) => n.handle).join(' · ') || '(sem redes)';
    case 'offering':
      return element.content.label || 'Oferta';
    case 'schedule':
      return element.content.days.map((d) => d.label).join(' · ') || '(sem dias)';
    default:
      return '';
  }
}

/**
 * Dock do OBS: o operador liga e desliga cada elemento da cena ativa sem
 * sair do OBS. O ponto vermelho indica o que está no ar.
 */
export default function OverlayDock() {
  const { connected, state } = useOverlay();
  const [tab, setTab] = useState<OverlayElementType>('name');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const active: OverlayPreset | null =
    state?.presets.find((preset) => preset.id === state.activePresetId) ?? null;

  const request = useCallback(
    async (path: string, method = 'POST', body?: unknown) => {
      const res = await fetch(`/api${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      return res.json();
    },
    []
  );

  const toggle = async (element: OverlayElement) => {
    if (!active) return;
    setBusyId(element.id);
    try {
      const res = await request(
        `/admin/overlays/${active.id}/elements/${element.id}/visible`,
        'POST',
        { visible: !element.visible }
      );
      if (res.status !== 'ok') setMessage(res.error || 'Erro ao alternar o elemento.');
    } catch {
      setMessage('Servidor indisponível.');
    } finally {
      setBusyId(null);
    }
  };

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const elements = active?.elements.filter((element) => element.type === tab) ?? [];

  return (
    <div className="flex min-h-screen flex-col gap-3 bg-ohc-canvas p-3 text-ohc-text">
      <DockHeader
        title="Overlays"
        subtitle={active ? active.name : 'Nenhuma cena no ar'}
        accent="bg-ohc-bible-strong"
        connected={connected}
        holyricsConnected={connected}
        version={__APP_VERSION__}
      />

      {!active && (
        <EmptyState
          title="Nenhuma cena ativa"
          hint="Ative uma cena no painel administrativo para controlar os elementos aqui."
        />
      )}

      {active && (
        <>
          <nav className="flex gap-1 rounded-lg bg-ohc-surface p-1">
            {TABS.map((key) => {
              const count = active.elements.filter((el) => el.type === key).length;
              const onAir = active.elements.some((el) => el.type === key && el.visible);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-current={tab === key ? 'true' : undefined}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-1 py-1.5 text-[11px] transition ${
                    tab === key ? 'bg-ohc-surface2 text-ohc-text' : 'text-ohc-muted'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${onAir ? 'bg-red-500' : 'bg-ohc-border'}`}
                    aria-hidden
                  />
                  <span className="truncate">{ELEMENT_LABELS[key]}</span>
                  <span className="text-ohc-muted">{count}</span>
                </button>
              );
            })}
          </nav>

          <section className="flex-1 space-y-1 overflow-y-auto rounded-xl bg-ohc-surface p-2">
            {elements.length === 0 && (
              <EmptyState
                title="Nenhum elemento"
                hint="Adicione este tipo de elemento no painel administrativo."
              />
            )}
            {elements.map((element) => (
              <div
                key={element.id}
                className="flex items-center gap-2 rounded-lg bg-ohc-canvas px-2 py-1.5"
              >
                <span
                  className={`h-2 w-2 flex-none rounded-full ${
                    element.visible ? 'bg-red-500' : 'bg-ohc-border'
                  }`}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-[13px]">
                  {elementSummary(element)}
                </span>
                <Button
                  variant={element.visible ? 'danger' : 'success'}
                  className="flex-none px-2 py-1"
                  disabled={busyId === element.id}
                  onClick={() => toggle(element)}
                >
                  {element.visible ? 'No ar' : 'Fora'}
                </Button>
              </div>
            ))}
          </section>
        </>
      )}

      <div className="min-h-[1.5rem]">
        {message && <MessageBanner tone="error">{message}</MessageBanner>}
      </div>
    </div>
  );
}
