import { useEffect, useRef, useState } from 'react';

const buttonClass = 'inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-teal-500 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40';
const activeClass = 'border-teal-600 bg-teal-600 text-white shadow-sm hover:text-white';
const activeButtonClass = 'inline-flex min-h-9 items-center justify-center rounded-lg border border-teal-600 bg-teal-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:text-white';

export default function Toolbar(props) {
  const {
    mode, setMode, brushRotation, onRotateBrush, flipX, flipY, onFlip, onUndo, onRedo, canUndo, canRedo,
    showGrid, setShowGrid, showCoordinates, setShowCoordinates, darkMode, setDarkMode,
    onResetView, onCancelRoute, onResetInterlocking, onExportJson, onImportJson, onExportSvg, onExportPng,
    columns, rows, onApplyGrid,
  } = props;
  const fileRef = useRef(null);
  const [gridColumns, setGridColumns] = useState(columns);
  const [gridRows, setGridRows] = useState(rows);
  useEffect(() => setGridColumns(columns), [columns]);
  useEffect(() => setGridRows(rows), [rows]);

  const modes = [
    ['place', 'Place'], ['rotate', 'Rotate'], ['toggle', 'Toggle Switch'], ['mirror', 'Mirror'], ['trackState', 'Track State'], ['signal', 'Main Signal'], ['eraser', 'Eraser'], ['pan', 'Pan'],
  ];

  return (
    <section aria-label="Editor toolbar" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-panel">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-2 flex rounded-xl bg-slate-100 p-1">
          {modes.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={`min-h-9 rounded-lg px-3 py-2 text-xs font-bold transition ${mode === value ? activeClass : 'text-slate-600 hover:bg-white'}`}>{label}</button>
          ))}
        </div>
        <button type="button" className={buttonClass} onClick={() => onRotateBrush(60)} title="Rotate brush 60 degrees">Rotate brush <span data-testid="brush-rotation" className="ml-1 text-teal-700">{brushRotation}°</span></button>
        <button type="button" data-testid="flip-x" aria-pressed={flipX} className={flipX ? activeButtonClass : buttonClass} onClick={() => onFlip('x')}>Flip Horizontal <span className="ml-1 opacity-70">H</span></button>
        <button type="button" data-testid="flip-y" aria-pressed={flipY} className={flipY ? activeButtonClass : buttonClass} onClick={() => onFlip('y')}>Flip Vertical <span className="ml-1 opacity-70">V</span></button>
        <button type="button" aria-label="Undo" className={buttonClass} onClick={onUndo} disabled={!canUndo}>Undo</button>
        <button type="button" aria-label="Redo" className={buttonClass} onClick={onRedo} disabled={!canRedo}>Redo</button>
        <button type="button" className={buttonClass} onClick={onResetView}>Reset view</button>
        <button type="button" className={buttonClass} onClick={onCancelRoute}>Cancel Route</button>
        <button type="button" className={buttonClass} onClick={onResetInterlocking}>Reset Interlocking</button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600">
        <label className="flex items-center gap-2"><input type="checkbox" checked={showGrid} onChange={(event) => setShowGrid(event.target.checked)} className="accent-teal-600" /> Grid borders</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={showCoordinates} onChange={(event) => setShowCoordinates(event.target.checked)} className="accent-teal-600" /> (q, r) labels</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={darkMode} onChange={(event) => setDarkMode(event.target.checked)} className="accent-teal-600" /> Dark canvas</label>
        <span className="ml-auto flex items-end gap-2">
          <label className="text-[11px] text-slate-400">Columns <input type="number" min="1" max="60" value={gridColumns} onChange={(event) => setGridColumns(event.target.value)} className="ml-1 w-16 rounded-md border border-slate-200 px-2 py-1" /></label>
          <label className="text-[11px] text-slate-400">Rows <input type="number" min="1" max="60" value={gridRows} onChange={(event) => setGridRows(event.target.value)} className="ml-1 w-16 rounded-md border border-slate-200 px-2 py-1" /></label>
          <button type="button" className={buttonClass} onClick={() => onApplyGrid(Number(gridColumns), Number(gridRows))}>Apply grid</button>
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        <button type="button" className={buttonClass} onClick={onExportJson}>Export JSON</button>
        <button type="button" className={buttonClass} onClick={() => fileRef.current?.click()}>Import JSON</button>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) onImportJson(file); event.target.value = ''; }} />
        <button type="button" className={buttonClass} onClick={onExportSvg}>Export SVG</button>
        <button type="button" className={buttonClass} onClick={onExportPng}>Export PNG</button>
      </div>
    </section>
  );
}
