import type { CSSProperties } from 'react';
import type { NameElement as NameElementType, OverlayTheme } from '../../../types';

interface Props {
  element: NameElementType;
  theme: OverlayTheme;
}

/**
 * Faixa de nome do preletor. Reproduz o material de referência: fundo vinho
 * com fios dourados, nome em creme e função em rosa acinzentado em caixa alta.
 * Com imagem de fundo própria, os fios dourados são omitidos.
 */
export default function NameElement({ element, theme }: Props) {
  const { content } = element;
  const hasImage = Boolean(content.backgroundImage);

  const barStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    paddingLeft: 36,
    paddingRight: 36,
    borderRadius: theme.radius,
    backgroundColor: theme.backgroundColor,
    backgroundImage: hasImage
      ? `url("${content.backgroundImage ?? ''}")`
      : 'linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.55) 100%)',
    backgroundSize: hasImage ? 'cover' : 'auto',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    boxShadow: '0 10px 30px rgba(0, 0, 0, 0.55)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    overflow: 'hidden',
    fontFamily: theme.fontFamily,
  };

  const nameStyle: CSSProperties = {
    color: theme.textColor,
    fontSize: content.fontSize,
    fontWeight: 700,
    lineHeight: 1.12,
    letterSpacing: '0.01em',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  const roleStyle: CSSProperties = {
    color: theme.subtitleColor,
    fontSize: Math.max(12, Math.round(content.fontSize * 0.32)),
    letterSpacing: '0.16em',
    lineHeight: 1.2,
    marginTop: Math.round(content.fontSize * 0.18),
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  return (
    <div style={barStyle}>
      {!hasImage && (
        <>
          <span
            className="absolute left-0 right-0 top-0"
            style={{ height: 2, backgroundColor: theme.accentColor, opacity: 0.95 }}
          />
          <span
            className="absolute bottom-0 left-0"
            style={{
              height: 1,
              width: '55%',
              backgroundColor: theme.accentColor,
              opacity: 0.55,
            }}
          />
        </>
      )}
      {content.name && <div style={nameStyle}>{content.name}</div>}
      {content.showRole && content.role && <div style={roleStyle}>{content.role}</div>}
    </div>
  );
}
