import { getSwitchVisual } from '../utils/switchVisuals.js';

export default function SwitchIndicator({ state = 'closed', size = 46 }) {
  const visual = getSwitchVisual(state, size);
  return (
    <g data-switch-indicator={visual.state} data-switch-state={visual.state} pointerEvents="none">
      <path
        d={visual.path}
        fill="none"
        stroke={visual.color}
        strokeWidth={visual.strokeWidth}
        strokeLinecap="round"
        opacity="0.92"
      />
      <circle
        cx={visual.dot.cx}
        cy={visual.dot.cy}
        r={visual.radius}
        fill={visual.color}
        stroke="#ffffff"
        strokeWidth={size * 0.035}
      />
    </g>
  );
}
