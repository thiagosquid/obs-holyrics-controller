import type { CSSProperties } from 'react';
import type { ScheduleElement as ScheduleElementType, OverlayTheme } from '../../../types';
import OverlayCard from './OverlayCard';

interface Props {
  element: ScheduleElementType;
  theme: OverlayTheme;
}

/** Card de agenda: dias de culto com os horários, um por linha. */
export default function ScheduleElement({ element, theme }: Props) {
  const { days } = element.content;

  const labelStyle: CSSProperties = {
    fontSize: 15,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: theme.subtitleColor,
    marginBottom: 12,
  };

  const rowStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 16,
    padding: '7px 0',
    borderBottom: `1px solid ${theme.accentColor}33`,
  };

  const dayStyle: CSSProperties = {
    fontSize: 21,
    color: theme.textColor,
    whiteSpace: 'nowrap',
  };

  const timeStyle: CSSProperties = {
    fontSize: 20,
    fontWeight: 600,
    color: theme.accentColor,
    whiteSpace: 'nowrap',
  };

  return (
    <OverlayCard theme={theme}>
      <div style={labelStyle}>Agenda</div>
      {days.length === 0 ? (
        <div style={{ color: theme.subtitleColor, fontSize: 20 }}>Sem dias cadastrados</div>
      ) : (
        <div>
          {days.map((day, i) => (
            <div key={`${day.label}-${i}`} style={rowStyle}>
              <span style={dayStyle}>{day.label}</span>
              <span style={timeStyle}>{day.time}</span>
            </div>
          ))}
        </div>
      )}
    </OverlayCard>
  );
}
