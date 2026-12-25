// Vizier's own mark, on the same 8x8 grid as the faces.
export const MARK = [
  "11000011",
  "11000011",
  "01100110",
  "01100110",
  "00111100",
  "00111100",
  "00011000",
  "00011000",
];
// the app's own rule (design/src/brand/Sigil/sigilCells.ts), so each name gets the face it has in Vizier
export const sigil = (id) => {
  for (let seed = id; ; seed += "#") {
    let h = 0x811c9dc5;
    for (const b of new TextEncoder().encode(seed)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
    const rows = Array.from({ length: 8 }, (_, r) => {
        const l = [0, 1, 2, 3].map((c) => (h >>> (r * 4 + c)) & 1);
        return [...l, ...l.slice().reverse()];
      }),
      lit = rows.flat().filter(Boolean).length;
    if (lit >= 14 && lit <= 44) return rows;
  }
};
// the lit dot nearest the top right carries the live signal, as in the app
export const signal = (F) => {
  let best = -1,
    n = -99;
  F.forEach((row, j) =>
    row.forEach((c, m) => {
      const d = m - j;
      if (c && d > n) {
        n = d;
        best = j * 8 + m;
      }
    }),
  );
  return best;
};
