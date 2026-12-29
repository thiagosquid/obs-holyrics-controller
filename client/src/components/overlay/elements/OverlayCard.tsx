import type { CSSProperties, ReactNode } from 'react';
import type { OverlayTheme } from '../../../types';

interface Props {
  theme: OverlayTheme;
  children: ReactNode;
  style?: CSSProperties;
}

/**
 * Casca comum dos elementos em formato de cartão (redes, oferta, agenda):
 * fundo do tema, cantos arredondados, fio dourado no topo e sombra suave.
 */
export default function OverlayCard({ theme, children, style }: Props) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: theme.radius,
        backgroundColor: theme.backgroundColor,
        backgroundImage: 'linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.45) 100%)',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
        borderTop: `2px solid ${theme.accentColor}`,
        overflow: 'hidden',
        fontFamily: theme.fontFamily,
        color: theme.textColor,
        padding: 22,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
