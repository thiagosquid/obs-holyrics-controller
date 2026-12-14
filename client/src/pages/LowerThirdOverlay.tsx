import { useEffect } from 'react';
import { useLowerThird } from '../hooks/useLowerThird';
import type { LowerThirdPosition } from '../types';

const POSITION_CLASS: Record<LowerThirdPosition, string> = {
  'top-left': 'items-start justify-start',
  'top-center': 'items-start justify-center',
  'top-right': 'items-start justify-end',
  'bottom-left': 'items-end justify-start',
  'bottom-center': 'items-end justify-center',
  'bottom-right': 'items-end justify-end',
};

/**
 * Overlay transparente exibido no OBS como Browser Source.
 * O `index.html` aplica `bg-slate-900` no body; aqui removemos para que o vídeo
 * apareça por trás da faixa e restauramos ao sair da rota.
 */
export default function LowerThirdOverlay() {
  const { state } = useLowerThird();

  useEffect(() => {
    const body = document.body;
    const hadBackground = body.classList.contains('bg-slate-900');
    const hadText = body.classList.contains('text-slate-100');

    body.classList.remove('bg-slate-900', 'text-slate-100');
    body.style.backgroundColor = 'transparent';

    return () => {
      if (hadBackground) body.classList.add('bg-slate-900');
      if (hadText) body.classList.add('text-slate-100');
      body.style.backgroundColor = '';
    };
  }, []);

  const active =
    state?.presets.find((preset) => preset.id === state.activePresetId) ?? null;

  if (!active) return null;

  const { title, subtitle, backgroundColor, textColor, position, fontSize } = active.style;

  return (
    <div
      className={`fixed inset-0 flex p-8 pointer-events-none ${POSITION_CLASS[position]}`}
    >
      <div
        className="max-w-[70vw] rounded-lg px-6 py-4 shadow-2xl"
        style={{ backgroundColor, color: textColor }}
      >
        {title && (
          <div
            className="font-bold leading-tight break-words"
            style={{ fontSize }}
          >
            {title}
          </div>
        )}
        {subtitle && (
          <div
            className={`leading-snug break-words ${title ? 'mt-1' : ''}`}
            style={{ fontSize: Math.max(12, Math.round(fontSize * 0.5)) }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
