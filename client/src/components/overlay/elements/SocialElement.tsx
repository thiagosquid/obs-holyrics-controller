import { useEffect, useState, type CSSProperties } from 'react';
import type { SocialElement as SocialElementType, OverlayTheme } from '../../../types';
import OverlayCard from './OverlayCard';
import { NetworkIcon } from './NetworkIcons';

interface Props {
  element: SocialElementType;
  theme: OverlayTheme;
}

/**
 * Card "Siga-nos". Mostra todas as redes de uma vez ou, quando `intervalMs` é
 * maior que zero, troca de rede automaticamente no intervalo definido.
 */
export default function SocialElement({ element, theme }: Props) {
  const { networks, intervalMs } = element.content;
  const [index, setIndex] = useState(0);

  const rotate = intervalMs > 0 && networks.length > 1;

  useEffect(() => {
    if (!rotate) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % networks.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [rotate, intervalMs, networks.length]);

  if (networks.length === 0) {
    return (
      <OverlayCard theme={theme}>
        <div
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: theme.subtitleColor,
            fontSize: 22,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
          }}
        >
          Redes sociais
        </div>
      </OverlayCard>
    );
  }

  const shown = rotate ? [networks[index % networks.length]] : networks;

  const itemStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  };

  const iconStyle: CSSProperties = {
    color: theme.accentColor,
    display: 'flex',
    flex: 'none',
  };

  const handleStyle: CSSProperties = {
    fontSize: 26,
    fontWeight: 600,
    color: theme.textColor,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  const labelStyle: CSSProperties = {
    fontSize: 14,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: theme.subtitleColor,
    marginBottom: 6,
  };

  return (
    <OverlayCard theme={theme}>
      <div style={labelStyle}>Siga-nos</div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          justifyContent: 'center',
          height: 'calc(100% - 26px)',
        }}
      >
        {shown.map((network, i) => (
          <div key={`${network.network}-${network.handle}-${i}`} style={itemStyle}>
            <span style={iconStyle}>
              <NetworkIcon network={network.network} size={30} />
            </span>
            <span style={handleStyle}>{network.handle}</span>
          </div>
        ))}
      </div>
    </OverlayCard>
  );
}
