export function signalSvg(signal, cx, cy, options = {}) {
  const direction = signal.direction || 0;
  const aspect = signal.aspect === 'green' ? 'green' : 'red';
  const red = aspect === 'red' ? '#ef4444' : '#450a0a';
  const green = aspect === 'green' ? '#22c55e' : '#052e16';
  const selected = options.selected
    ? '<circle data-start-selected="true" cx="-26" cy="0" r="10" fill="none" stroke="#67e8f9" stroke-width="3" class="signal-pulse"/>'
    : '';
  return `<g data-signal="true" data-direction="${direction}" data-aspect="${aspect}" transform="translate(${cx} ${cy}) rotate(${direction})">${selected}<circle data-signal-pushbutton="true" cx="-26" cy="0" r="5" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/><path data-signal-mast="true" d="M -24 26 H 18" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/><rect data-signal-head="true" x="-12" y="18" width="30" height="16" rx="4" fill="#1e293b" stroke="#94a3b8" stroke-width="1"/><path data-signal-visor="true" d="M 18 20 L 26 26 L 18 32 Z" fill="#94a3b8"/><circle data-lens="red" cx="-4" cy="26" r="4" fill="${red}"/><circle data-lens="green" cx="10" cy="26" r="4" fill="${green}"/></g>`;
}
