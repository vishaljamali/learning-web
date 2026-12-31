import { inlineTrackSvg } from '../utils/trackVisuals.js';
import TrackImage from './TrackImage.jsx';

export default function InlineTrack({ piece, svg, trackState = 'free', switchState = 'closed', isSwitch = false, darkMode = true, size = 46 }) {
  if (!svg) return <TrackImage piece={piece} size={size} centered={false} />;
  const width = Math.sqrt(3) * size;
  const height = size * 2;
  const markup = inlineTrackSvg(svg, { trackState, switchState, isSwitch, darkMode, width, height });
  return <g dangerouslySetInnerHTML={{ __html: markup }} />;
}
