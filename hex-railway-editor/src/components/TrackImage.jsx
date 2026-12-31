export default function TrackImage({ piece, size = 46, centered = true, ...props }) {
  const width = Math.sqrt(3) * size;
  const height = size * 2;
  return (
    <image
      href={piece.svgPath}
      x={centered ? -width / 2 : 0}
      y={centered ? -size : 0}
      width={width}
      height={height}
      {...props}
    />
  );
}
