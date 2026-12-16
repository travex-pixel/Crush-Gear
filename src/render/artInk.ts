// Illustration primitives used at canvas creation only. Coordinates are in the
// local space of the motif, so both the outlines and the fills scale together.
export type Ink = CanvasRenderingContext2D;
export type Color = string | CanvasGradient;
export const full = Math.PI * 2;
export const black = '#08152a',
  white = '#fffdf0',
  chrome = '#eaffff';
export const silver = ['#365072', '#fff', '#82acc8', '#263247', '#aacbe3', '#fff'];
export const gold = ['#a65b13', '#fffdd6', '#ffd64a', '#ce6204', '#ffbf19', '#ffec8c'];
export function fade(c: Ink, colors: string[], y: number, end: number, x = 0, dx = x) {
  const g = c.createLinearGradient(x, y, dx, end);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
export function shape(c: Ink, d: string | Path2D, fill: Color | null, edge: Color = black, width = 0) {
  const p = typeof d === 'string' ? new Path2D(d) : d;
  if (width) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
}
export function circle(
  c: Ink,
  r: number,
  fill: Color | null,
  edge: Color = black,
  width = 0,
  start = 0,
  len = full,
) {
  const p = new Path2D();
  p.arc(0, 0, r, start, start + len);
  shape(c, p, fill, edge, width);
}
export function repeat(c: Ink, n: number, draw: (i: number) => void, offset = 0) {
  c.save();
  c.rotate(offset);
  for (let i = 0; i < n; i++) {
    draw(i);
    c.rotate(full / n);
  }
  c.restore();
}
export function mirror(c: Ink, draw: () => void) {
  draw();
  c.save();
  c.scale(-1, 1);
  draw();
  c.restore();
}
export function rays(count: number, long: number, short: number, waist: number, seed = 1) {
  const p = new Path2D();
  for (let i = 0; i <= count * 2; i++) {
    const a = ((i % (count * 2)) * Math.PI) / count - Math.PI / 2;
    const r = i % 2 ? waist : i % 4 ? short : long;
    const length = r * (0.87 + 0.13 * Math.cos(seed * a * 5 + seed));
    p.lineTo(length * Math.cos(a), length * Math.sin(a));
  }
  p.closePath();
  return p;
}
export function star(c: Ink, size: number, tint = gold) {
  c.save();
  c.scale(size / 220, size / 220);
  const brass = fade(c, tint, -195, 172);
  const light = tint[1];
  function points() {
    shape(c, 'M0 -220L34 -35L0 -7L-34 -35Z', brass, black, 9);
    shape(c, 'M0 -220L0 -7L-34 -35Z', light);
    shape(c, 'M0 -206L12 -39L0 -30Z', white);
  }
  repeat(c, 4, points);
  circle(c, 24, white, tint[2], 8);
  c.restore();
}
export function wings(c: Ink) {
  // Layered machined feathers, tips sweeping upward.
  const metal = fade(c, silver, -214, 25);
  mirror(c, () => {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(0, 15 * i);
      c.scale(1 - i * 0.06, 1 - i * 0.14);
      shape(c, 'M48 7Q148 -43 218 -191Q228 -51 119 6L56 24Z', metal, black, 9);
      shape(c, 'M67 5Q161 -39 218 -184Q171 -48 67 12Z', white);
      shape(c, 'M78 11Q206 -57 212 -150Q221 -48 94 12Z', '#123150');
      c.restore();
    }
  });
}
