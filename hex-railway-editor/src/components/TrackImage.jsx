export default function TrackImage({ piece, size = 46, ...props }) {
  const width = Math.sqrt(3) * size;
  const height = size * 2;
  return (
    <image
      href={piece.svgPath}
      x={-width / 2}
      y={-size}
      width={width}
      height={height}
      {...props}
    />
  );
}
