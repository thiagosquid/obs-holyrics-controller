import type { OverlayElementType, OverlayTheme } from '../../types';

/**
 * Unidades de design do sistema de overlays: o canvas é sempre 1920×1080 e
 * cada elemento é posicionado em pixels desse espaço. O overlay e o editor
 * escalam o canvas inteiro, então a geometria é a mesma em ambos.
 */
export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

export const DEFAULT_OVERLAY_THEME: OverlayTheme = {
  fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  accentColor: '#c9a96a',
  textColor: '#f8f2e6',
  subtitleColor: '#d9b7be',
  backgroundColor: 'rgba(61, 11, 22, 0.97)',
  radius: 2,
};

/** Geometria padrão por tipo de elemento, em unidades de design. */
export const ELEMENT_DEFAULTS: Record<
  OverlayElementType,
  { x: number; y: number; width: number; height: number }
> = {
  name: { x: 96, y: 816, width: 1100, height: 112 },
  social: { x: 96, y: 96, width: 620, height: 120 },
  offering: { x: 1300, y: 96, width: 524, height: 320 },
  schedule: { x: 1300, y: 700, width: 524, height: 284 },
};

export const ELEMENT_LABELS: Record<OverlayElementType, string> = {
  name: 'Nome',
  social: 'Redes sociais',
  offering: 'Oferta',
  schedule: 'Agenda',
};

export const ELEMENT_DESCRIPTIONS: Record<OverlayElementType, string> = {
  name: 'Nome do preletor e função',
  social: 'Siga-nos com os perfis da igreja',
  offering: 'Card de oferta com QR Code',
  schedule: 'Dias e horários de culto',
};
