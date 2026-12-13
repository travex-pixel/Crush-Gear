// Local-space facets for the two manifestations. The PS1 sheets supply
// colour / silhouette cues only. No model, texture or frame data is embedded.
type Point = [number, number, number];
const gold = 0xffc12d,
  sun = 0xfff4a4,
  light = 0xffffe7,
  copper = 0xde6517;
const ice = 0x73dbff,
  shadow = 0x1f579d,
  snow = 0xe0ffff;
const TAU = 2 * Math.PI;

export class Facets {
  xyz: number[] = [];
  rgb: number[] = [];
  tri(a: Point, b: Point, c: Point, colour: number) {
    this.xyz.push(...a, ...b, ...c);
    this.rgb.push((colour >> 16) / 255, ((colour >> 8) & 255) / 255, (colour & 255) / 255);
  }
  panel(a: Point, b: Point, c: Point, d: Point, colour: number) {
    this.tri(a, b, c, colour);
    this.tri(c, d, a, colour);
  }
  // Convex blade with a centre rib, defined by its four corners and two peaks.
  cut(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    top: Point,
    base: Point,
    hi: number,
    mid: number,
    lo: number,
  ) {
    this.tri(a, b, top, hi);
    this.tri(b, c, top, mid);
    this.tri(c, d, top, lo);
    this.tri(d, a, top, mid);
    this.tri(a, b, base, lo);
    this.tri(b, c, base, mid);
    this.tri(c, d, base, hi);
    this.tri(d, a, base, mid);
  }
  gem(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    hi: number,
    mid: number,
    lo: number,
  ) {
    this.cut(
      [x, y + h, z],
      [x + w, y, z],
      [x, y - h, z],
      [x - w, y, z],
      [x, y, z + d],
      [x, y, z - d],
      hi,
      mid,
      lo,
    );
  }
  lance(a: Point, b: Point, r: number, hi: number, mid: number, lo: number) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dy, dz);
    const s = Math.hypot(dx, dz),
      nx = s ? dz / s : 1,
      nz = s ? -dx / s : 0;
    const p: Point = [a[0] + r * nx, a[1], a[2] + r * nz],
      q: Point = [a[0] - r * nx, a[1], a[2] - r * nz];
    const y = (r * (dz * nx - dx * nz)) / l;
    const t: Point = [a[0] + (r * dy * nz) / l, a[1] + y, a[2] - (r * dy * nx) / l],
      u: Point = [2 * a[0] - t[0], 2 * a[1] - t[1], 2 * a[2] - t[2]];
    this.tri(p, t, b, hi);
    this.tri(t, q, b, mid);
    this.tri(q, u, b, lo);
    this.tri(u, p, b, mid);
  }
}

function sword() {
  const m = new Facets();
  // Pommel above the guard. A raised emerald interrupts the rose fuller.
  m.gem(0, 4.34, 0, 0.15, 0.23, 0.15, sun, gold, copper);
  m.gem(0, 3.99, 0, 0.11, 0.53, 0.11, light, sun, copper);
  for (const s of [-1, 1]) {
    m.cut(
      [0, 3.72, 0],
      [1.06 * s, 3.96, 0],
      [0.84 * s, 3.56, 0],
      [0, 3.32, 0],
      [0.36 * s, 3.63, 0.17],
      [0.36 * s, 3.63, -0.17],
      light,
      gold,
      copper,
    );
    m.lance([0.65 * s, 3.72, 0], [1.25 * s, 3.29, 0], 0.19, sun, gold, copper);
    for (const z of [-1, 1]) {
      const edge = s * z > 0 ? sun : gold;
      m.panel(
        [s * 0.32, 3.6, 0],
        [s * 0.21, 3.48, z * 0.1],
        [s * 0.125, 0.85, z * 0.09],
        [s * 0.225, 0.77, 0],
        edge,
      );
      m.panel(
        [s * 0.21, 3.48, z * 0.1],
        [0, 3.53, z * 0.15],
        [0, 0.78, z * 0.1],
        [s * 0.125, 0.85, z * 0.09],
        s * z > 0 ? 0xff8d99 : 0xdd266a,
      );
      m.tri(
        [s * 0.18, 3.15, z * 0.134],
        [s * 0.055, 2.94, z * 0.145],
        [s * 0.085, 1.11, z * 0.119],
        0xffdfb0,
      );
      m.tri([0, 0.78, z * 0.1], [s * 0.125, 0.85, z * 0.09], [0, 0, 0], sun);
      m.tri([s * 0.125, 0.85, z * 0.09], [s * 0.225, 0.77, 0], [0, 0, 0], edge);
      m.lance([0, 3.61, z * 0.19], [s * 0.53, 3.21, z * 0.1], 0.14, sun, gold, copper);
    }
  }
  m.gem(0, 3.47, 0, 0.37, 0.59, 0.34, light, gold, copper);
  m.gem(0, 3.47, 0, 0.248, 0.435, 0.45, 0xafffea, 0x04e79b, 0x038957);
  return m;
}

function wing(blue: boolean) {
  const m = new Facets();
  const high = blue ? 0x419fff : light,
    mid = blue ? 0x145aff : 0xffd73d,
    low = blue ? 0x102cde : 0xe57711;
  m.cut(
    [0, 0, 0],
    [1.68, 0.58, 0.51],
    [1.93, 0.47, -0.23],
    [0.3, -0.18, -0.45],
    [0.77, 0.49, 0.24],
    [0.91, 0.16, 0.22],
    high,
    mid,
    low,
  );
  for (let i = 0; i < 11; i++) {
    const f = i / 10,
      x = 1.44 - 1.17 * f,
      y = 0.46 - 0.51 * f,
      z = 0.28 - 0.64 * f;
    const dx = 1.4 - 0.84 * f,
      dy = 0.69 - 0.89 * f,
      dz = 0.13 - 1.52 * f;
    m.cut(
      [x, y, z],
      [x + dx * 0.46 + 0.13, y + dy * 0.62, z + dz * 0.41 + 0.11],
      [x + dx, y + dy, z + dz],
      [x + dx * 0.45 - 0.16, y + dy * 0.4, z + dz * 0.54 - 0.19],
      [x + dx * 0.43, y + dy * 0.55 + 0.11, z + dz * 0.44],
      [x + dx * 0.42, y + dy * 0.45 - 0.07, z + dz * 0.46],
      mid,
      f < 0.4 ? high : mid,
      low,
    );
    m.tri(
      [x, y + 0.07, z],
      [x + 0.09, y + 0.1, z],
      [x + dx * 0.94, y + dy + 0.06, z + dz * 0.89],
      high,
    );
  }
  for (let j = 0; j < 6; j++) {
    const u = j * 0.21;
    m.lance(
      [0.36 + u, 0.16 + 0.41 * u, 0.05 + 0.35 * u],
      [0.74 + u, 0.03 + 0.3 * u, -0.66 + 0.35 * u],
      0.19,
      high,
      mid,
      low,
    );
  }
  return m;
}
function bird() {
  const m = new Facets();
  m.cut(
    [0, 0.23, 0.77],
    [0.35, 0, 0.05],
    [0, -0.06, -0.89],
    [-0.35, 0, 0.05],
    [0, 0.39, 0.13],
    [0, -0.26, 0.14],
    light,
    sun,
    gold,
  );
  m.gem(0, 0.24, 0.64, 0.277, 0.31, 0.504, light, sun, gold);
  m.lance([0, 0.26, 0.89], [0, 0.056, 1.29], 0.153, sun, gold, copper);
  for (const s of [-1, 1]) {
    m.lance([0.09 * s, 0.44, 0.67], [0.32 * s, 0.65, -0.04], 0.116, light, sun, gold);
    m.gem(0.157 * s, 0.293, 0.817, 0.095, 0.067, 0.142, 0x053272, 0x071948, 0x071739);
    m.lance([0.16 * s, 0.4, 0.8], [0.2 * s, 0.26, 1.024], 0.07, sun, gold, copper);
  }
  for (let i = -3; i <= 3; i++) {
    m.lance(
      [0.051 * i, -0.015, -0.54],
      [0.269 * i, 0.12, -2.2 + 0.275 * Math.abs(i)],
      0.163,
      sun,
      gold,
      copper,
    );
  }
  return m;
}

function head() {
  const m = new Facets();
  // Long split jaws, swept antlers, whiskers, flying mane, paired fangs.
  m.gem(0, 0, 0, 0.47, 0.43, 0.79, snow, ice, shadow);
  m.gem(0, 0.017, 0.55, 0.357, 0.226, 0.715, snow, ice, shadow);
  m.gem(0, -0.321, 0.53, 0.285, 0.13, 0.66, ice, shadow, 0x153b7a);
  m.gem(0, -0.18, 0.52, 0.272, 0.135, 0.487, 0x4655a2, 0x192f67, 0x101e45);
  m.gem(0, 0.34, 0.28, 0.147, 0.123, 0.21, light, gold, copper);
  for (const s of [-1, 1]) {
    m.lance([s * 0.211, 0.25, -0.05], [s * 0.66, 0.94, -1.04], 0.152, snow, ice, shadow);
    m.lance([s * 0.37, 0.47, -0.42], [s * 0.31, 1.07, -0.67], 0.092, snow, ice, shadow);
    m.gem(s * 0.279, 0.07, 0.418, 0.116, 0.122, 0.229, 0x124884, 0x133260, shadow);
    m.gem(s * 0.322, 0.077, 0.461, 0.087, 0.068, 0.195, light, 0xffd253, 0xe06919);
    m.lance([s * 0.275, 0.152, 0.618], [s * 0.623, 0.413, -0.181], 0.135, snow, ice, shadow);
    m.gem(s * 0.161, 0.064, 1.002, 0.064, 0.07, 0.129, shadow, 0x14518e, 0x142447);
    m.lance([s * 0.14, -0.039, 0.959], [s * 0.159, -0.356, 0.942], 0.076, snow, snow, ice);
    m.lance([s * 0.22, -0.09, 0.78], [s * 0.211, -0.269, 0.729], 0.063, snow, snow, ice);
    m.lance([s * 0.19, -0.32, 0.76], [s * 0.186, -0.17, 0.86], 0.05, snow, snow, ice);
    for (let i = 0; i < 6; i++) {
      const y = 0.277 - 0.119 * i;
      m.lance(
        [s * 0.287, y, 0.056],
        [s * (0.666 + 0.17 * Math.sin(i)), y * 2.05, -0.87 - 0.146 * Math.sin(i)],
        0.18,
        snow,
        ice,
        shadow,
      );
    }
    for (let i = 0; i < 10; i++) {
      const path = (t: number): Point => [
        s * (0.14 + 1.04 * t),
        -0.036 + 0.159 * Math.sin(t * 5.8),
        0.91 - 1.395 * t * t,
      ];
      const a = path(i / 10),
        b = path((i + 1) / 10);
      m.panel(a, b, [b[0], b[1] + 0.04, b[2]], [a[0], a[1] + 0.04, a[2]], snow);
    }
  }
  return m;
}
function plate() {
  const m = new Facets();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      b = a + TAU / 8;
    const p = (a: number, d: number, z: number): Point => [Math.sin(a) * d, Math.cos(a) * d, z];
    const left = p(a, 0.311, 0.181),
      right = p(b, 0.311, 0.181),
      tip = p((a + b) * 0.5, 0.345, -0.221);
    m.panel(left, right, p(b, 0.27, -0.195), p(a, 0.27, -0.195), shadow);
    m.tri(left, right, tip, i === 0 || i === 7 ? snow : i >= 3 && i <= 4 ? 0x408ccf : ice);
  }
  m.lance([0, 0.244, 0], [0, 0.579, -0.354], 0.087, snow, ice, shadow);
  return m;
}
function feather() {
  const m = new Facets();
  m.cut(
    [0, 0, 0.29],
    [0.077, 0.018, 0.035],
    [0.051, 0.059, -0.23],
    [-0.07, 0, 0.036],
    [0, 0.032, 0],
    [0, -0.017, 0],
    light,
    sun,
    gold,
  );
  return m;
}

// These are deliberately sparse. Additive meshes brighten only the strokes,
// rather than layering large alpha billboards over the actual collision.
function seal() {
  const m = new Facets();
  for (const r of [1.33, 2.74, 2.82, 3.13]) {
    const n = r < 2.8 ? 8 : 80;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = a + TAU / n;
      const p = (a: number, r: number): Point => [Math.sin(a) * r, 0, Math.cos(a) * r];
      m.panel(p(a, r), p(a, r - 0.04), p(b, r - 0.04), p(b, r), gold);
      if (n === 8) m.panel(p(a + 0.01, r), p(a - 0.01, r), p(a - 0.01, 1), p(a + 0.01, 1), gold);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * TAU) / 8,
      p = (x: number, r: number): Point => [
        Math.sin(a) * r + Math.cos(a) * x,
        0,
        Math.cos(a) * r - Math.sin(a) * x,
      ];
    for (let k = 0; k < 3; k++) {
      const r = 1.59 + k * 0.298;
      for (let s of [-1, 1]) {
        const end = (i >> k) & 1 ? 0.08 * s : 0;
        m.panel(p(end, r), p(0.491 * s, r), p(0.491 * s, r + 0.165), p(end, r + 0.165), sun);
      }
    }
    m.tri(p(-0.07, 2.85), p(0.07, 2.85), p(0, 3.34), light);
  }
  return m;
}
function lattice() {
  const m = new Facets();
  for (let i = 0; i < 12; i++) {
    const p = (u: number, y: number): Point => {
      const a = (i * TAU) / 12 + u * (i % 2 ? -1 : 1) * 4.8,
        r = 2.56 - 0.411 * Math.sin(u * Math.PI);
      return [r * Math.sin(a), u * 3.25 + y, r * Math.cos(a)];
    };
    for (let j = 0; j < 32; j++) {
      const a = j / 32,
        b = a + 1 / 32;
      m.panel(p(a, 0), p(a, 0.041), p(b, 0.041), p(b, 0), i % 2 ? ice : snow);
    }
  }
  return m;
}
function beam() {
  const m = new Facets();
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    for (const r of [0.18, 0.306, 0.643]) {
      const p = (a: number, y: number): Point => [Math.sin(a) * r, y, Math.cos(a) * r];
      m.panel(
        p(a, 0),
        p(a, 8),
        p(a + TAU / 16, 8),
        p(a + TAU / 16, 0),
        r < 0.2 ? sun : r < 0.4 ? 0xff6e1a : 0x8c2003,
      );
    }
  }
  return m;
}
export const spiritForms = {
  sword: sword(),
  firebird: bird(),
  flight: wing(false),
  aura: wing(true),
  feather: feather(),
  dragon: head(),
  plate: plate(),
  seal: seal(),
  lattice: lattice(),
  beam: beam(),
};
