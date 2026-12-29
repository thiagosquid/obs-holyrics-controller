import { useEffect, useState, type CSSProperties } from 'react';
import * as QRCode from 'qrcode';
import type { OfferingElement as OfferingElementType, OverlayTheme } from '../../../types';
import OverlayCard from './OverlayCard';

interface Props {
  element: OfferingElementType;
  theme: OverlayTheme;
}

/**
 * Card de oferta: QR Code (Pix ou link), rótulo e detalhes do pagamento.
 * O QR é gerado no cliente a partir do payload e mantido em cache.
 */
export default function OfferingElement({ element, theme }: Props) {
  const { label, qrPayload, details } = element.content;
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!qrPayload) {
      setQr(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 220,
      color: { dark: '#ffffff', light: '#00000000' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrPayload]);

  const labelStyle: CSSProperties = {
    fontSize: 15,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: theme.subtitleColor,
  };

  const titleStyle: CSSProperties = {
    fontSize: 30,
    fontWeight: 700,
    color: theme.textColor,
    lineHeight: 1.15,
    marginTop: 4,
  };

  const detailsStyle: CSSProperties = {
    fontSize: 17,
    lineHeight: 1.45,
    color: theme.subtitleColor,
    marginTop: 10,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  };

  return (
    <OverlayCard theme={theme}>
      <div style={{ display: 'flex', height: '100%', gap: 20, alignItems: 'center' }}>
        <div style={{ flex: 'none', width: 150, height: 150, position: 'relative' }}>
          {qr ? (
            <img
              src={qr}
              alt="QR Code da oferta"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                border: `2px dashed ${theme.accentColor}`,
                borderRadius: 6,
                opacity: 0.6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: theme.subtitleColor,
                textAlign: 'center',
                padding: 8,
              }}
            >
              QR
            </div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={labelStyle}>Oferta</div>
          <div style={titleStyle}>{label}</div>
          {details && <div style={detailsStyle}>{details}</div>}
        </div>
      </div>
    </OverlayCard>
  );
}
