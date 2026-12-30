function sameTile(a, b) {
  return a.q === b.q && a.r === b.r;
}

export function placeTile(tiles, tile) {
  return [...tiles.filter((item) => !sameTile(item, tile)), tile];
}

export function removeTile(tiles, q, r) {
  return tiles.filter((item) => item.q !== q || item.r !== r);
}

export function rotateTile(tiles, q, r, delta = 60) {
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    return { ...item, rotation: ((item.rotation + delta) % 360 + 360) % 360 };
  });
}
