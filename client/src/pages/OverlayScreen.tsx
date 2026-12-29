import { useEffect, useState } from 'react';
import { useOverlay } from '../hooks/useOverlay';
import OverlayCanvas from '../components/overlay/OverlayCanvas';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../components/overlay/design';

function viewportScale(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / DESIGN_WIDTH, window.innerHeight / DESIGN_HEIGHT);
}

/**
 * Browser Source do OBS: mostra todos os elementos visíveis da cena ativa.
 * O `index.html` aplica `bg-slate-900` no body; aqui removemos para que o vídeo
 * apareça por trás e restauramos ao sair da rota.
 */
export default function OverlayScreen() {
  const { state } = useOverlay();
  const [scale, setScale] = useState(viewportScale);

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

  useEffect(() => {
    const onResize = () => setScale(viewportScale());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const active = state?.presets.find((preset) => preset.id === state.activePresetId) ?? null;
  if (!active) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
      <OverlayCanvas elements={active.elements} theme={active.theme} scale={scale} />
    </div>
  );
}
