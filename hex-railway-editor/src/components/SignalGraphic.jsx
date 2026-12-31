import { signalSvg } from '../utils/signalVisuals.js';

export default function SignalGraphic({ signal, cx, cy, selected = false, onSelect, ghost = false }) {
  const direction = signal.direction || 0;
  const radians = direction * Math.PI / 180;
  const hitX = cx - 26 * Math.cos(radians);
  const hitY = cy - 26 * Math.sin(radians);
  return (
    <g pointerEvents={ghost ? 'none' : 'visiblePainted'}>
      <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: signalSvg(signal, cx, cy, { selected }) }} />
      <circle
        data-signal-hitbox="true"
        data-q={signal.q}
        data-r={signal.r}
        data-direction={direction}
        cx={hitX}
        cy={hitY}
        r="9"
        fill="transparent"
        stroke="transparent"
        pointerEvents={ghost ? 'none' : 'all'}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          if (!ghost && onSelect) onSelect(signal);
        }}
      />
    </g>
  );
}
