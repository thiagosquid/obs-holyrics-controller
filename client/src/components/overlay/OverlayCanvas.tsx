import type { CSSProperties } from 'react';
import type { OverlayElement, OverlayTheme } from '../../types';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from './design';
import NameElement from './elements/NameElement';
import SocialElement from './elements/SocialElement';
import OfferingElement from './elements/OfferingElement';
import ScheduleElement from './elements/ScheduleElement';

interface Props {
  elements: OverlayElement[];
  theme: OverlayTheme;
  scale: number;
  /** No editor, desenha a moldura e o nome do elemento. */
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** No editor, inicia o arraste do elemento. */
  onElementPointerDown?: (event: React.PointerEvent, element: OverlayElement) => void;
}

function renderElement(element: OverlayElement, theme: OverlayTheme) {
  switch (element.type) {
    case 'name':
      return <NameElement element={element} theme={theme} />;
    case 'social':
      return <SocialElement element={element} theme={theme} />;
    case 'offering':
      return <OfferingElement element={element} theme={theme} />;
    case 'schedule':
      return <ScheduleElement element={element} theme={theme} />;
    default:
      return null;
  }
}

/**
 * Canvas 1920×1080 que renderiza todos os elementos visíveis. A escala é
 * aplicada por `transform: scale()` para que as coordenadas de cada elemento
 * sejam sempre as mesmas no overlay e no editor.
 */
export default function OverlayCanvas({
  elements,
  theme,
  scale,
  editable = false,
  selectedId = null,
  onSelect,
  onElementPointerDown,
}: Props) {
  const visible = elements
    .filter((element) => element.visible)
    .sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className="relative overflow-hidden"
      style={{ width: DESIGN_WIDTH * scale, height: DESIGN_HEIGHT * scale }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: DESIGN_WIDTH, height: DESIGN_HEIGHT, transform: `scale(${scale})` }}
      >
        {visible.map((element) => (
          <div
            key={element.id}
            className="absolute"
            style={
              {
                left: element.x,
                top: element.y,
                width: element.width,
                height: element.height,
                zIndex: element.zIndex,
                cursor: editable ? 'move' : undefined,
              } as CSSProperties
            }
            onClick={editable && onSelect ? () => onSelect(element.id) : undefined}
            onPointerDown={
              editable && onElementPointerDown
                ? (event) => onElementPointerDown(event, element)
                : undefined
            }
          >
            {renderElement(element, theme)}
            {editable && (
              <>
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{
                    outline: `2px ${selectedId === element.id ? '#38bdf8' : '#94a3b8'}`,
                    outlineOffset: 0,
                  }}
                />
                {selectedId === element.id && (
                  <span
                    className="pointer-events-none absolute left-0 -top-6 rounded bg-sky-600 px-1.5 py-0.5 text-[12px] font-semibold text-white"
                    style={{ fontSize: 14 }}
                  >
                    {element.type}
                  </span>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
