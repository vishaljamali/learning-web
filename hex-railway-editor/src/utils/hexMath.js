export const HEX_WIDTH = Math.sqrt(3) * 100;
export const HEX_HEIGHT = 200;

const SQRT3 = Math.sqrt(3);

export function pointyVertices(size = 100) {
  const points = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = (30 + index * 60) * Math.PI / 180;
    points.push({
      x: size * Math.cos(angle),
      y: size * Math.sin(angle),
    });
  }
  return points;
}

export function hexToPixel(q, r, size = 100) {
  return {
    x: size * SQRT3 * (q + r / 2),
    y: size * 1.5 * r,
  };
}

export function offsetToAxial(col, row) {
  return {
    q: col - (row - (row & 1)) / 2,
    r: row,
  };
}

export function axialToOffset(q, r) {
  return {
    col: q + (r - (r & 1)) / 2,
    row: r,
  };
}

export function pixelToHex(x, y, size = 100) {
  const r = y / (size * 1.5);
  const q = x / (size * SQRT3) - r / 2;
  const cubeX = q;
  const cubeZ = r;
  const cubeY = -cubeX - cubeZ;
  let roundedX = Math.round(cubeX);
  let roundedY = Math.round(cubeY);
  let roundedZ = Math.round(cubeZ);
  const xDiff = Math.abs(roundedX - cubeX);
  const yDiff = Math.abs(roundedY - cubeY);
  const zDiff = Math.abs(roundedZ - cubeZ);

  if (xDiff > yDiff && xDiff > zDiff) {
    roundedX = -roundedY - roundedZ;
  } else if (yDiff > zDiff) {
    roundedY = -roundedX - roundedZ;
  } else {
    roundedZ = -roundedX - roundedY;
  }
  return { q: roundedX, r: roundedZ };
}
