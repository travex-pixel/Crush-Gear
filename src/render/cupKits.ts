// Hand-built championship machines. Families share tooling (including the
// spinning hub and the silver blade), with separate enamel and body stampings.
// All tooling stays in the existing four draw batches. The front casting is
// described at ride height like the body, then hung on the actuator at z=.55.
import type { Gear } from '../sim/types.ts';
import {
  Casting,
  type Coat,
  type Vec,
  type Section,
  graphite,
  steel,
  titanium,
  gold,
} from './gearGeometry.ts';

const sides = [-1, 1];
const ice: Coat = [0xf1fbff, 0.22, 0.49, 0.07];
const ink: Coat = [0x11172c, 0.31, 0.4];
const amber: Coat = [0xffb31d, 0.26, 0.48, 0.11];

function hinge(f: Casting, at: Vec, axis: Vec) {
  f.joint([at[0], at[1] - 0.235, at[2] - 0.55], axis);
}

// Bevelled jewel socket and its two-step steel bezel.
function lens(c: Casting, at: Vec, lens: Coat, radius: number) {
  const [x, y, z] = at;
  c.rod(ink, [x, y - radius * 0.44, z], at, radius * 1.22, radius * 1.1, 10);
  c.ring(steel, at, radius, radius * 0.15, 'y', 12);
  c.jewel(lens, at, [radius * 1.21, radius * 0.58, radius * 1.21]);
}

function feather(c: Casting, enamel: Coat, trim: Coat, rows: Section[], flex = 4) {
  for (const s of sides) {
    c.joint([s * 0.32, 0.5, -0.05], [0, 0, s * flex]);
    c.shell(
      enamel,
      rows.map(([z, x, ...rest]) => [z, s * x, ...rest]),
    );
  }
  c.joint();
  // Match the pivot on both layers so the trim travels with the vane.
  for (const s of sides) {
    c.joint([s * 0.32, 0.5, -0.05], [0, 0, s * flex]);
    c.shell(
      trim,
      rows.map(([z, x, w, , y, brow = 0.53]) => [z, x * s, w * brow * 0.72, y - 0.012, y + 0.008, 0.76]),
    );
  }
  c.joint();
}

const plum: Coat = [0x641445, 0.3, 0.43];
const ruby: Coat = [0xf72c4f, 0.22, 0.36, 0.09];
const teal: Coat = [0x20f4b9, 0.21, 0.44, 0.34];
const violet: Coat = [0x47166a, 0.31, 0.44];
const bronze: Coat = [0xd27c32, 0.32, 0.59];

// The two Eagles use the same family drive. Yuuya's older shell has a
// yellow twin pennant and a projecting pair of tail stabilizers.
export function yuuyaTrim(b: Casting) {
  b.paired(
    [0x113e9e, 0.32, 0.3],
    [
      [-1.27, 0.43, 0.005, 0.79, 0.86],
      [-0.9, 0.413, 0.057, 0.55, 0.77],
      [-0.45, 0.39, 0.07, 0.48, 0.66],
      [-0.16, 0.35, 0.04, 0.47, 0.51],
    ],
  );
  for (const s of sides) {
    for (const z of [-0.87, -0.58]) {
      const x = s * 0.49;
      b.panel(amber, [
        [x, 0.56, z],
        [x, 0.74, z - 0.21],
        [x, 0.66, z + 0.04],
        [x, 0.537, z + 0.12],
      ]);
      b.rod(amber, [x, 0.57, z], [x, 0.568, z + 0.09], 0.008, 0.008, 5);
    }
    b.rod([0x047e6d, 0.31, 0.54], [s * 0.137, 0.24, -0.79], [s * 0.137, 0.24, -1.056], 0.095, 0.058, 8);
  }
}

// The outboard assembly spins with the wheel, including its off-centre pins.
export function cupHub(c: Casting, id: string): boolean {
  const scoop = id === 'stag' || id === 'griffon',
    saw = id === 'tiger' || id === 'zebra',
    silver = ['aero', 'shoukou', 'breakburn', 'kaiser'].includes(id);
  if (!scoop && !saw && !silver && !['blitz', 'tentacle', 'suzaku'].includes(id)) return false;
  const pos = (x: number, r: number, a: number): Vec => [x, r * Math.cos(a), r * Math.sin(a)];
  if (scoop) {
    c.rod(steel, [0.118, 0, 0], [0.38, 0, 0], 0.168, 0.045, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      c.rod(titanium, pos(0.14, 0.149, a), pos(0.347, 0.061, a + 0.32), 0.021, 0.012, 5);
    }
    c.rod(amber, [0.37, 0, 0], [0.46, 0, 0], 0.04, 0.004, 6);
    return true;
  }
  if (id === 'tentacle') {
    c.rod(gold, [0.113, 0, 0], [0.217, 0, 0], 0.171, 0.118, 8);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.rod(steel, pos(0.157, 0.117, a), pos(0.228, 0.118, a), 0.048, 0.037, 8);
      c.rod(ink, pos(0.222, 0.118, a), pos(0.231, 0.118, a), 0.024, 0.024, 8);
    }
    c.rod(plum, [0.181, 0, 0], [0.311, 0.032, 0.021], 0.065, 0.008, 7);
    return true;
  }
  if (saw) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      c.box(ice, pos(0.104, 0.175, a), [0.211, 0.029, 0.069], [a, 0.04, 0.12]);
    }
    c.rod(steel, [0.153, 0, 0], [0.333, 0, 0], 0.077, 0.008, 8);
    return true;
  }
  const color: Coat = silver ? violet : id === 'suzaku' ? [0x1747d9, 0.28, 0.35] : graphite;
  c.rod(color, [0.084, 0, 0], [0.176, 0, 0], 0.178, 0.148, 14);
  c.ring(id === 'suzaku' ? amber : steel, [0.176, 0, 0], 0.143, 0.008, 'x', 16);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.26;
    c.rod(
      silver ? color : id === 'blitz' ? ruby : titanium,
      pos(0.156, 0.089, a),
      pos(silver ? 0.335 : 0.271, 0.092, a + 0.17),
      0.067,
      0.007,
      5,
    );
  }
  if (silver) c.rod(amber, [0.163, 0, 0], [0.37, 0, 0], 0.05, 0.004, 5);
  return true;
}

function suzaku(b: Casting, f: Casting, paint: Coat, trim: Coat) {
  b.paired(paint, [
    [-0.98, 0.234, 0.131, 0.421, 0.7],
    [-0.33, 0.341, 0.092, 0.414, 0.652],
    [0.24, 0.321, 0.095, 0.392, 0.664],
    [0.66, 0.352, 0.032, 0.385, 0.439],
  ]);
  b.shell(paint, [
    [-0.33, 0, 0.031, 0.649, 0.723],
    [0.04, 0, 0.208, 0.455, 0.782],
    [0.41, 0, 0.203, 0.397, 0.672],
    [0.86, 0, 0.01, 0.391, 0.406],
  ]);
  b.shell(trim, [
    [-0.41, 0, 0.005, 0.645, 0.89],
    [0.05, 0, 0.058, 0.715, 0.807],
    [0.512, 0, 0.014, 0.563, 0.685],
    [0.851, 0, 0.005, 0.42, 0.433],
  ]);
  feather(b, paint, trim, [
    [-1.173, 0.72, 0.006, 0.929, 0.989],
    [-0.929, 0.48, 0.126, 0.58, 0.857],
    [-0.624, 0.375, 0.215, 0.393, 0.702],
    [-0.483, 0.257, 0.059, 0.567, 0.601],
  ]);
  feather(b, paint, ice, [
    [-0.07, 0.509, 0.01, 0.728, 0.89],
    [0.18, 0.427, 0.146, 0.472, 0.687],
    [0.535, 0.369, 0.163, 0.389, 0.553],
    [0.829, 0.295, 0.006, 0.363, 0.377],
  ]);
  for (const side of sides)
    for (let i = 0; i < 3; i++) {
      b.box(
        steel,
        [side * (0.446 + i * 0.047), 0.692 + i * 0.04, -0.858 - i * 0.055],
        [0.11, 0.029, 0.037],
        [0.22, side * 0.585, -side * 0.36],
      );
    }
  b.paired(ice, [
    [0.292, 0.124, 0.058, 0.602, 0.696],
    [0.496, 0.125, 0.045, 0.555, 0.64],
    [0.655, 0.053, 0.01, 0.501, 0.528],
  ]);
  b.paired(titanium, [
    [-1.103, 0.29, 0.106, 0.147, 0.203],
    [-0.727, 0.215, 0.134, 0.139, 0.326],
  ]);
  b.box(gold, [0, 0.609, -0.663], [0.41, 0.072, 0.146]);
  f.box(graphite, [0, 0.222, 0.568], [0.66, 0.153, 0.295]);
  for (const s of sides) {
    hinge(f, [s * 0.216, 0.244, 0.564], [0, 3 * s, 0]);
    f.shell(graphite, [
      [0.478, s * 0.217, 0.149, 0.145, 0.328],
      [0.87, s * 0.245, 0.105, 0.13, 0.289],
      [1.042, s * 0.259, 0.082, 0.136, 0.247],
    ]);
    lens(f, [s * 0.221, 0.308, 0.727], ruby, 0.049);
    f.shell(ice, [
      [0.915, s * 0.25, 0.093, 0.146, 0.241],
      [1.221, s * 0.306, 0.122, 0.132, 0.224, 0.19],
      [1.47, s * 0.34, 0.003, 0.121, 0.143],
    ]);
    f.shell(titanium, [
      [0.923, s * 0.25, 0.041, 0.202, 0.265],
      [1.21, s * 0.306, 0.018, 0.201, 0.238],
      [1.416, s * 0.34, 0.002, 0.136, 0.16],
    ]);
    for (let i = 0; i < 4; i++)
      f.box(
        steel,
        [s * (0.372 + i * 0.013), 0.163, 0.982 + i * 0.064],
        [0.122, 0.04, 0.025],
        [0, s * 0.285, 0],
      );
    f.shell(titanium, [
      [0.642, s * 0.324, 0.036, 0.14, 0.19],
      [0.734, s * 0.485, 0.004, 0.087, 0.119],
      [0.951, s * 0.303, 0.028, 0.132, 0.174],
    ]);
  }
}

// Four independently sprung tips flank a vented, jewel-faced mantle.
function tentacle(b: Casting, f: Casting, paint: Coat, trim: Coat) {
  const velvet: Coat = [0x9d5377, 0.3, 0.39];
  b.shell(paint, [
    [-0.835, 0, 0.243, 0.29, 0.637],
    [-0.27, 0, 0.359, 0.3, 0.607],
    [0.32, 0, 0.413, 0.252, 0.713],
    [0.802, 0, 0.241, 0.269, 0.6],
    [0.891, 0, 0.01, 0.322, 0.531],
  ]);
  b.shell(velvet, [
    [-0.332, 0, 0.019, 0.711, 0.812],
    [-0.102, 0, 0.268, 0.639, 0.984],
    [0.29, 0, 0.393, 0.477, 0.938],
    [0.665, 0, 0.279, 0.532, 0.768],
    [0.813, 0, 0.035, 0.51, 0.62],
  ]);
  b.box(ink, [0, 0.61, -0.559], [0.417, 0.089, 0.479]);
  for (const sign of sides) {
    b.rod(velvet, [sign * 0.186, 0.659, -0.76], [-sign * 0.186, 0.659, -0.383], 0.024, 0.024, 5);
    b.rod(velvet, [sign * 0.186, 0.659, -0.76], [sign * 0.186, 0.659, -0.346], 0.021, 0.021, 5);
  }
  b.paired(trim, [
    [0.383, 0.347, 0.058, 0.589, 0.697],
    [0.538, 0.317, 0.057, 0.574, 0.682],
    [0.757, 0.19, 0.022, 0.527, 0.546],
  ]);
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const y = 0.987 - 0.006 * i;
      b.box(ink, [s * 0.099, y, 0.038 + i * 0.076], [0.151, 0.016, 0.02], [0.12, 0.7 * s, 0]);
      const z = -0.585 + i * 0.237;
      b.rod(gold, [s * 0.31, 0.499, z], [s * 0.641, 0.625, z - 0.143], 0.123, 0.121, 4);
      b.rod(ink, [s * 0.637, 0.625, z - 0.143], [s * 0.65, 0.63, z - 0.148], 0.079, 0.081, 4);
    }
    b.rod(velvet, [s * 0.148, 0.395, -0.681], [s * 0.191, 0.219, -1.024], 0.105, 0.059, 8);
    b.rod(paint, [s * 0.191, 0.219, -1.024], [s * 0.217, 0.311, -1.195], 0.061, 0.005, 7);
    for (const outer of [false, true]) {
      const x = (outer ? 0.29 : 0.09) * s;
      f.rod(ink, [x, 0.298, 0.501], [x, 0.278, 0.854], outer ? 0.126 : 0.059, outer ? 0.123 : 0.047, 8);
      hinge(f, [x, 0.281, 0.747], [s * (outer ? 3 : -3), 0, 0]);
      const point: Vec = [x * 1.56, outer ? 0.163 : 0.116, 1.253];
      f.rod(velvet, [x, 0.278, 0.817], point, outer ? 0.109 : 0.047, outer ? 0.058 : 0.029, 8);
      f.rod(
        paint,
        point,
        [x * 1.95, outer ? 0.251 : 0.18, outer ? 1.52 : 1.35],
        outer ? 0.06 : 0.029,
        0.005,
        7,
      );
      f.joint();
    }
  }
}

// Shared crusher mechanism with counter-swinging, toothed bronze mandibles.
function crusher(b: Casting, f: Casting, paint: Coat, trim: Coat, stag: boolean) {
  b.paired(paint, [
    [-0.873, 0.28, 0.109, 0.417, 0.629],
    [-0.16, 0.346, 0.097, 0.415, 0.653],
    [0.425, 0.339, 0.062, 0.406, 0.576],
    [0.741, 0.01, 0.01, 0.389, 0.438],
  ]);
  b.shell(ice, [
    [-0.093, 0, 0.208, 0.489, 0.655],
    [0.326, 0, 0.282, 0.411, 0.678],
    [0.643, 0, 0.008, 0.388, 0.485],
  ]);
  b.paired(trim, [
    [0.268, 0.25, 0.064, 0.548, 0.599],
    [0.401, 0.222, 0.046, 0.504, 0.581],
    [0.634, 0.016, 0.013, 0.443, 0.475],
  ]);
  b.shell(paint, [
    [-0.411, 0, 0.108, 0.64, 0.769],
    [-0.03, 0, 0.251, 0.54, 0.839],
    [0.309, 0, 0.259, 0.591, 0.825],
  ]);
  for (const x of [-0.148, 0, 0.148]) {
    b.rod(titanium, [x, 0.715, 0.241], [x, 0.713, 0.332], 0.078, 0.075, 10);
    b.rod(ink, [x, 0.713, 0.327], [x, 0.713, 0.339], 0.058, 0.055, 10);
  }
  for (const s of sides) {
    const detent = stag ? 0.18 : 0.27;
    b.rod(bronze, [s * 0.191, 0.158, -0.643], [s * 0.247, 0.183, -0.984], 0.096, 0.058, 6);
    b.rod(ink, [s * 0.211, 0.18, -0.982], [s * 0.294, 0.18, -0.982], 0.069, 0.068, 10);
    for (let i = 0; i < 4; i++) {
      const z = -0.41 + i * 0.202;
      const tip: Vec = [s * (0.639 - 0.06 * i), 0.781 - 0.046 * i, z - 0.214];
      b.rod(paint, [s * 0.356, 0.479, z], tip, 0.102, 0.071, 4);
      b.rod(ink, tip, [tip[0] + s * 0.012, tip[1] + 0.011, tip[2] - 0.011], 0.051, 0.049, 4);
    }
    b.shell(paint, [
      [-1.19, s * (detent + 0.095), 0.031, 0.886, 1.021],
      [-0.84, s * detent, 0.089, 0.555, 0.823],
      [-0.586, s * 0.226, 0.054, 0.49, 0.574],
    ]);
    b.shell(steel, [
      [-1.129, s * (detent + 0.092), 0.012, 0.91, 0.972],
      [-0.844, s * detent, 0.032, 0.774, 0.842],
      [-0.733, s * 0.211, 0.011, 0.657, 0.704],
    ]);
    f.box(bronze, [s * 0.267, 0.204, 0.618], [0.349, 0.238, 0.292], [0, -s * 0.37, 0]);
    lens(f, [s * 0.29, 0.326, 0.667], trim, 0.066);
    hinge(f, [s * 0.29, 0.203, 0.665], [0, -s * 3, 0]);
    const jaw: Section[] = [
      [0.599, s * 0.273, 0.111, 0.16, 0.281],
      [0.911, s * 0.355, 0.114, 0.139, 0.237],
      [1.201, s * 0.314, 0.098, 0.12, 0.237],
      [1.46, s * 0.081, 0.003, 0.145, 0.163],
    ];
    f.shell(bronze, jaw);
    f.shell(
      [0x861f32, 0.3, 0.42],
      jaw.map(([z, x, w, y, h]) => [z, x, w * 0.92, y + 0.041, h + 0.012]),
    );
    for (const z of [0.909, 1.089, 1.265])
      f.shell(plum, [
        [z - 0.067, s * 0.28, 0.038, 0.153, 0.207],
        [z, s * (z < 1.2 ? 0.198 : 0.143), 0.023, 0.138, 0.203],
        [z + 0.059, s * 0.256, 0.026, 0.145, 0.198],
      ]);
    f.joint();
  }
}

function cutter(b: Casting, f: Casting, paint: Coat, trim: Coat, tiger: boolean) {
  // Sample the mould profile on both sides of each stripe. Stagger
  // the meeting points at the shoulder for the hooked black markings.
  const stripes = (rows: Section[], count: number, step: number, offset: number) => {
    const point = (z: number, s: number, edge: number): Vec => {
      const index = rows.findIndex((r) => r[0] >= z);
      const a = rows[index - 1],
        d = rows[index],
        t = (z - a[0]) / (d[0] - a[0]);
      const lerp = (n: number) => (a[n] ?? 0.53) * (1 - t) + (d[n] ?? 0.53) * t;
      const x = lerp(1),
        w = lerp(2),
        bottom = lerp(3),
        roof = lerp(4),
        limit = w * lerp(5);
      switch (edge) {
        case 0:
          return [s * (x + (x ? -0.038 : 0.111)), roof + 0.009, z];
        case 1:
          return [s * (x + limit + 0.005), roof + 0.01, z];
        case 2:
          return [s * (x + w + 0.011), bottom + (roof - bottom) * 0.58, z];
        default:
          return [s * (x + w * 0.88 + 0.004), bottom, z];
      }
    };
    for (let i = 0; i < count; i++)
      for (const sign of sides) {
        const z = offset + step * i;
        const pts = tiger ? [-0.049, 0.027, 0.061, 0.042] : [-0.038, 0.054, 0.025, 0.096];
        const sizes = [0.003, 0.042, 0.059, 0.003];
        for (let e = 0; e < 3; e++) {
          const a = z + pts[e],
            d = z + pts[e + 1];
          b.panel(ink, [
            point(a, sign, e),
            point(a + sizes[e], sign, e),
            point(d + sizes[e + 1], sign, e + 1),
            point(d, sign, e + 1),
          ]);
        }
      }
  };
  const cowl: Section[] = [
    [-0.145, 0, 0.305, 0.44, 0.727, 0.8],
    [0.133, 0, 0.347, 0.371, 0.701, 0.78],
    [0.424, 0, 0.278, 0.342, 0.568, 0.75],
    [0.788, 0, 0.005, 0.284, 0.337],
  ];
  b.shell(paint, cowl);
  stripes(cowl, 5, 0.116, -0.066);
  b.paired(ink, [
    [-0.249, 0.292, 0.032, 0.696, 0.773],
    [0.069, 0.114, 0.087, 0.609, 0.711],
    [0.534, 0.087, 0.06, 0.389, 0.54],
    [0.796, 0.008, 0.005, 0.289, 0.326],
  ]);
  b.paired(trim, [
    [-0.227, 0.292, 0.012, 0.711, 0.782],
    [0.069, 0.114, 0.039, 0.669, 0.721],
    [0.534, 0.087, 0.019, 0.421, 0.55],
    [0.696, 0.039, 0.007, 0.335, 0.413],
  ]);
  const rail: Section[] = [
    [-1.142, 0.298, 0.018, 0.723, 0.757],
    [-0.822, 0.301, 0.115, 0.457, 0.707],
    [-0.197, 0.272, 0.092, 0.4, 0.637],
    [0.234, 0.302, 0.088, 0.452, 0.653],
  ];
  b.paired(paint, rail);
  stripes(rail, 7, 0.129, -0.893);
  b.box(paint, [0, 0.621, -0.827], [0.593, 0.137, 0.145]);
  for (const s of sides) {
    b.rod(gold, [s * 0.159, 0.235, -0.717], [s * 0.167, 0.169, -1.099], 0.065, 0.109, 5);
    b.rod(steel, [s * 0.213, 0.689, -0.1], [s * 0.464, 0.871, -0.478], 0.071, 0.036, 5);
    b.rod(trim, [s * 0.419, 0.837, -0.429], [s * 0.635, tiger ? 0.951 : 1.032, -0.799], 0.05, 0.001, 5);
  }
  // Floating side deflectors stay with the chassis while the punch travels.
  feather(b, trim, ice, [
    [0.105, 0.323, 0.048, 0.514, 0.637],
    [0.398, 0.41, 0.041, 0.436, 0.585],
    [0.834, 0.425, 0.029, 0.073, 0.217],
    [1.02, 0.408, 0.007, 0.062, 0.082],
  ]);
  f.rod(gold, [0, 0.199, 0.525], [0, 0.179, 1.075], 0.084, 0.064, 8);
  for (let i = 0; i < 4; i++) f.box(steel, [0, 0.195, 0.69 + i * 0.061], [0.184, 0.142, 0.033]);
  f.shell(ice, [
    [0.918, 0, 0.067, 0.125, 0.244],
    [1.031, 0, 0.341, 0.1, 0.209, 0.26],
    [1.42, 0, 0.006, 0.101, 0.119],
  ]);
  f.shell(steel, [
    [0.984, 0, 0.101, 0.111, 0.246],
    [1.159, 0, 0.096, 0.156, 0.234],
    [1.368, 0, 0.002, 0.109, 0.14],
  ]);
  lens(f, [0, 0.25, 1.076], trim, 0.051);
}

// Four tournament grades share a hooked segmented silver ram. Keep the crest
// as part of the moving head, with the two plum skids clearing its stroke.
function silverBlade(b: Casting, f: Casting, paint: Coat, trim: Coat, id: string) {
  const height = id === 'aero' ? 1 : id === 'shoukou' ? 0.935 : id === 'breakburn' ? 0.884 : 0.819;
  const width = id === 'aero' ? 0.612 : id === 'breakburn' ? 0.531 : 0.468;
  b.box(ink, [0, 0.592, -0.329], [0.29, 0.064, 0.71]);
  b.shell(graphite, [
    [-0.842, 0, 0.323, 0.397, 0.613],
    [-0.302, 0, 0.367, 0.362, 0.589],
    [0.301, 0, 0.359, 0.331, 0.538],
    [0.645, 0, 0.167, 0.264, 0.394],
  ]);
  b.paired(plum, [
    [-1.125, 0.208, 0.019, 0.121, 0.149],
    [-0.713, 0.212, 0.119, 0.159, 0.311],
  ]);
  feather(b, paint, trim, [
    [-1.203, 0.168, 0.004, height - 0.041, height],
    [-0.904, 0.223, 0.184, 0.534, 0.822],
    [-0.621, 0.122, 0.103, 0.521, 0.702],
    [-0.404, 0.012, 0.006, 0.597, 0.619],
  ]);
  feather(b, paint, trim, [
    [-0.994, width, 0.024, 0.788, 0.821],
    [-0.74, 0.428, 0.113, 0.506, 0.699],
    [-0.191, 0.362, 0.079, 0.418, 0.564],
    [0.101, 0.35, 0.008, 0.409, 0.449],
  ]);
  b.paired(paint, [
    [-0.375, width - 0.025, 0.013, 0.667, 0.839],
    [-0.082, 0.389, 0.104, 0.415, 0.714],
    [0.268, 0.247, 0.151, 0.387, 0.624],
    [0.512, 0.026, 0.024, 0.353, 0.497],
  ]);
  b.paired(trim, [
    [-0.303, width - 0.041, 0.009, 0.679, 0.823],
    [-0.074, 0.389, 0.039, 0.687, 0.722],
    [0.268, 0.247, 0.06, 0.593, 0.638],
    [0.518, 0.053, 0.018, 0.482, 0.517],
  ]);
  b.paired(steel, [
    [-0.124, 0.422, 0.006, 0.471, 0.529],
    [0.213, 0.383, 0.055, 0.388, 0.539],
    [0.667, 0.211, 0.014, 0.252, 0.317],
  ]);
  for (const s of sides) {
    b.rod(steel, [s * 0.172, 0.612, -0.665], [s * 0.172, 0.589, 0.192], 0.018);
    for (const z of [-0.69, -0.31])
      b.rod(titanium, [s * 0.144, 0.629, z], [-s * 0.144, 0.618, z + 0.331], 0.023, 0.021, 6);
    b.rod(steel, [s * 0.282, 0.432, 0.343], [s * 0.251, 0.333, 0.674], 0.043, 0.039, 7);
    b.rod(titanium, [s * 0.243, 0.34, 0.689], [s * 0.055, 0.453, 0.809], 0.059, 0.035, 7);
    for (let i = 0; i < 3; i++) {
      const z = -0.091 + 0.069 * i;
      b.box(ink, [s * (0.488 - i * 0.026), 0.564, z], [0.017, 0.115, 0.029], [0.29, -s * 0.386, 0]);
    }
  }
  b.paired(plum, [
    [0.484, 0.588, 0.019, 0.206, 0.238],
    [0.639, 0.513, 0.122, 0.059, 0.279],
    [0.978, 0.294, 0.064, 0.068, 0.136],
    [1.186, 0.226, 0.003, 0.05, 0.073],
  ]);
  b.paired(
    [0xff5ab9, 0.29, 0.33, 0.14],
    [
      [0.513, 0.562, 0.005, 0.201, 0.255],
      [0.68, 0.472, 0.047, 0.198, 0.265],
      [0.943, 0.307, 0.003, 0.116, 0.162],
    ],
  );
  f.shell(plum, [
    [0.456, 0, 0.129, 0.075, 0.283],
    [0.93, 0, 0.246, 0.067, 0.179],
    [1.348, 0, 0.148, 0.064, 0.137],
    [1.49, 0, 0.003, 0.063, 0.094],
  ]);
  f.shell(titanium, [
    [0.182, 0, 0.004, 0.906, 1.041],
    [0.497, 0, 0.046, 0.792, 0.946],
    [0.682, 0, 0.088, 0.634, 0.819],
    [0.963, 0, 0.157, 0.381, 0.672],
    [1.228, 0, 0.137, 0.107, 0.33],
    [1.487, 0, 0.006, 0.075, 0.109],
  ]);
  for (const s of sides) {
    f.rod(steel, [s * 0.061, 0.247, 0.656], [s * 0.121, 0.607, 0.782], 0.059, 0.041, 8);
    f.shell(steel, [
      [0.273, s * 0.088, 0.002, 0.792, 0.857],
      [0.54, s * 0.083, 0.035, 0.691, 0.809],
      [0.732, s * 0.053, 0.039, 0.579, 0.74],
    ]);
    f.shell(ice, [
      [0.751, s * 0.151, 0.005, 0.717, 0.771],
      [0.944, s * 0.163, 0.051, 0.481, 0.623],
      [1.222, s * 0.123, 0.034, 0.162, 0.314],
    ]);
    f.rod(ink, [s * 0.104, 0.611, 0.825], [s * 0.165, 0.194, 1.199], 0.043, 0.036, 6);
    for (let i = 0; i < 4; i++) {
      const x = s * (0.061 + 0.024 * i),
        z = 0.766 + i * 0.143,
        h = 0.788 - i * 0.123;
      f.shell(ice, [
        [z - 0.148, x, 0.003, h + 0.037, h + 0.071],
        [z, x, 0.077, h - 0.174, h - 0.03],
        [z + 0.181, x, 0.039, h - 0.302, h - 0.224],
      ]);
    }
  }
  lens(f, [0, 0.678, 0.927], trim, 0.049);
}

function blitz(b: Casting, f: Casting, paint: Coat, trim: Coat) {
  const lemon: Coat = [0xffef00, 0.2, 0.23, 0.21];
  b.shell(paint, [
    [-0.753, 0, 0.179, 0.33, 0.539],
    [-0.078, 0, 0.31, 0.284, 0.581],
    [0.436, 0, 0.252, 0.303, 0.615],
    [0.802, 0, 0.021, 0.354, 0.428],
  ]);
  b.paired(titanium, [
    [-1.081, 0.179, 0.004, 0.212, 0.218],
    [-0.596, 0.231, 0.123, 0.155, 0.311],
  ]);
  feather(b, trim, lemon, [
    [-1.238, 0.517, 0.009, 0.979, 1.035],
    [-0.752, 0.455, 0.151, 0.47, 0.871],
    [-0.413, 0.374, 0.128, 0.359, 0.707],
    [0.101, 0.204, 0.031, 0.487, 0.57],
  ]);
  feather(b, trim, lemon, [
    [-0.932, 0.591, 0.011, 0.665, 0.734],
    [-0.591, 0.481, 0.084, 0.377, 0.672],
    [0.013, 0.316, 0.012, 0.486, 0.517],
  ]);
  b.shell(lemon, [
    [-1.036, 0, 0.004, 0.941, 0.96],
    [-0.783, 0, 0.197, 0.614, 0.821],
    [-0.243, 0, 0.004, 0.535, 0.579],
  ]);
  b.paired(gold, [
    [-0.212, 0.512, 0.011, 0.591, 0.665],
    [0.073, 0.386, 0.092, 0.384, 0.603],
    [0.501, 0.216, 0.01, 0.533, 0.569],
  ]);
  b.shell(paint, [
    [-0.188, 0, 0.003, 0.563, 0.667],
    [0.126, 0, 0.183, 0.538, 0.704],
    [0.501, 0, 0.181, 0.557, 0.759],
    [1.011, 0, 0.004, 0.536, 0.571],
  ]);
  b.shell(teal, [
    [0.387, 0, 0.006, 0.711, 0.901],
    [0.647, 0, 0.093, 0.611, 0.759],
    [0.924, 0, 0.003, 0.571, 0.616],
  ]);
  b.paired(ice, [
    [-0.168, 0.261, 0.003, 0.711, 0.969],
    [0.318, 0.172, 0.047, 0.623, 0.771],
    [0.775, 0.086, 0.019, 0.624, 0.671],
  ]);
  b.paired(ruby, [
    [0.28, 0.151, 0.029, 0.58, 0.692],
    [0.519, 0.185, 0.043, 0.608, 0.673],
    [0.871, 0.031, 0.005, 0.56, 0.578],
  ]);
  f.paired(steel, [
    [0.356, 0.131, 0.049, 0.123, 0.297],
    [0.511, 0.241, 0.083, 0.108, 0.232],
    [1.024, 0.324, 0.006, 0.115, 0.127],
  ]);
  hinge(f, [0, 0.238, 0.597], [0, 0, 0.67]);
  f.rod(steel, [0, 0.238, 0.498], [0, 0.238, 0.777], 0.147, 0.162, 6);
  f.rod(ice, [0, 0.238, 0.776], [0, 0.238, 1.53], 0.163, 0.005, 6);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    const p = (z: number, r: number): Vec => [Math.sin(a) * r, 0.238 + Math.cos(a) * r, z];
    f.rod(ruby, p(0.669, 0.159), p(1.222, 0.066), 0.036, 0.012, 5);
  }
}

export function cupKit(b: Casting, f: Casting, g: Gear): boolean {
  const paint: Coat = [g.color, 0.26, 0.29],
    trim: Coat = [g.accent, 0.26, 0.42, 0.1];
  f.place([0, -0.235, -0.55]);
  switch (g.id) {
    case 'suzaku':
      suzaku(b, f, paint, trim);
      break;
    case 'tentacle':
      tentacle(b, f, paint, trim);
      break;
    case 'stag':
    case 'griffon':
      crusher(b, f, paint, trim, g.id === 'stag');
      break;
    case 'zebra':
    case 'tiger':
      cutter(b, f, paint, trim, g.id === 'tiger');
      break;
    case 'aero':
    case 'shoukou':
    case 'breakburn':
    case 'kaiser':
      silverBlade(b, f, paint, trim, g.id);
      break;
    case 'blitz':
      blitz(b, f, paint, trim);
      break;
    default:
      f.place([0, 0, 0]);
      return false;
  }
  f.joint();
  return true;
}
