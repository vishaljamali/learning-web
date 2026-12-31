import { getOccupancyVisual } from '../utils/trackVisuals.js';

export default function OccupancyIndicator({ trackState = 'free', size = 46 }) {
  const visual = getOccupancyVisual(trackState, size);
  if (!visual) return null;
  return (
    <g data-track-state={visual.state} pointerEvents="none">
      <rect
        x={-visual.width / 2}
        y={-visual.height / 2}
        width={visual.width}
        height={visual.height}
        rx={visual.radius}
        fill={visual.color}
        stroke="#ffffff"
        strokeWidth={size * 0.025}
      />
      <text
        x="0"
        y={size * 0.055}
        textAnchor="middle"
        fontFamily="sans-serif"
        fontSize={visual.fontSize}
        fontWeight="700"
        fill="#ffffff"
      >
        {visual.label}
      </text>
    </g>
  );
}
