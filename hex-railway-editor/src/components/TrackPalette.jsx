import { trackPalette } from '../config/trackPalette.js';
import { pointyVertices } from '../utils/hexMath.js';
import TrackImage from './TrackImage.jsx';

const outline = pointyVertices(82).map((point) => `${point.x},${point.y}`).join(' ');

export default function TrackPalette({ selectedId, onSelect }) {
  return (
    <aside className="w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-panel lg:w-64">
      <div className="mb-4">
        <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Track pieces</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">Pick a brush, then click the grid.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        {trackPalette.map((piece) => (
          <button
            type="button"
            key={piece.id}
            data-testid={`palette-${piece.id}`}
            aria-pressed={selectedId === piece.id}
            onClick={() => onSelect(piece.id)}
            className={`group flex items-center gap-3 rounded-xl border p-2 text-left transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md ${selectedId === piece.id ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-100' : 'border-slate-200 bg-slate-50'}`}
          >
            <svg viewBox="-95 -105 190 210" className="h-20 w-20 shrink-0" aria-hidden="true">
              <polygon points={outline} fill={selectedId === piece.id ? '#ccfbf1' : '#ffffff'} stroke={selectedId === piece.id ? '#0f766e' : '#cbd5e1'} strokeWidth="3" />
              <TrackImage piece={piece} size={82} />
            </svg>
            <span>
              <span className="block text-sm font-bold text-slate-800">{piece.name}</span>
              <span className="mt-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">{piece.category}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
        <strong className="text-slate-700">Quick tip</strong><br />
        Press <kbd className="rounded bg-white px-1.5 py-0.5 font-bold text-teal-700 shadow-sm">R</kbd> to rotate the brush. Hold <kbd className="rounded bg-white px-1.5 py-0.5 font-bold text-teal-700 shadow-sm">Shift</kbd> while pressing R to rotate back.
      </div>
    </aside>
  );
}
