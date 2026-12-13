import { Color } from 'three';
import type { Gear } from '../sim/types.ts';
import {
  Casting,
  type Coat,
  type Section,
  type Vec,
  titanium,
  steel,
  graphite,
  recess,
  gold,
  ivory,
  rubber,
} from './gearGeometry.ts';

export type Mount = { x: number; y: number; z: number; r: number };
export interface Kit {
  body: Casting;
  front: Casting;
  cell: Casting;
  wheel: Casting;
  axles: Mount[];
  frontPivot: Vec;
}
type Paint = { main: Coat; light: Coat; trim: Coat; optic: Coat; pin: Coat };
const BLUE: Coat = [0x1744b9, 0.28, 0.34],
  SKY: Coat = [0x3274cf, 0.31, 0.28];
const green: Coat = [0x08a55a, 0.16, 0.4, 0.16];
const PI = Math.PI,
  TAU = 2 * PI;
const enamel = (c: number): Coat => [c, 0.33, 0.26];

function palettes(gear: Gear): Paint {
  if (gear.id === 'phoenix')
    return {
      main: enamel(0x1844c4),
      light: enamel(0x2583e4),
      trim: ivory,
      optic: [0xff1748, 0.2, 0.39, 0.22],
      pin: gold,
    };
  if (gear.id === 'gaiki')
    return {
      main: enamel(0x302041),
      light: enamel(0x503860),
      trim: [0xe6ac42, 0.28, 0.51],
      optic: [0xff1236, 0.21, 0.4, 0.19],
      pin: gold,
    };
  const isEagle = gear.id === 'eagle';
  const c = new Color(gear.color);
  const highlight = c.clone().lerp(new Color(0xf6f0d8), 0.18).getHex();
  return {
    main: isEagle ? BLUE : enamel(gear.color),
    light: isEagle ? SKY : enamel(highlight),
    trim: isEagle ? ivory : enamel(gear.accent),
    optic: isEagle ? green : [gear.accent, 0.2, 0.41, 0.21],
    pin: isEagle ? gold : [gear.accent, 0.29, 0.48],
  };
}

// Gunmetal rails, pinion housing, tabs and spring saddles are deliberately
// visible below the thin shell, especially in the garage and during flips.
function underframe(c: Casting, p: Paint, axles: Mount[]) {
  c.shell(graphite, [
    [-1.12, 0, 0.42, 0.15, 0.33],
    [-0.83, 0, 0.62, 0.1, 0.34],
    [0.76, 0, 0.61, 0.1, 0.34],
    [1.03, 0, 0.35, 0.16, 0.31],
  ]);
  c.shell(recess, [
    [-0.94, 0, 0.48, 0.29, 0.4],
    [-0.45, 0, 0.57, 0.27, 0.51],
    [0.49, 0, 0.51, 0.25, 0.48],
    [0.95, 0, 0.34, 0.24, 0.36],
  ]);
  for (const s of [-1, 1]) {
    c.rod(titanium, [s * 0.56, 0.21, -1.0], [s * 0.56, 0.21, 0.99], 0.047);
    c.rod(recess, [s * 0.59, 0.31, -0.38], [s * 0.59, 0.31, 0.39], 0.139);
    c.rod(titanium, [s * 0.59, 0.31, -0.26], [s * 0.59, 0.31, 0.27], 0.118);
    for (let i = 0; i < 5; i++)
      c.rod(graphite, [s * 0.59, 0.31, -0.2 + i * 0.096], [s * 0.59, 0.31, -0.155 + i * 0.096], 0.143);
    const x = s * 0.66;
    c.rod(gold, [x, 0.24, -0.43], [s * 0.72, 0.4, -0.12], 0.044);
    for (let i = 0; i < 5; i++) {
      const u = i / 5;
      c.rod(
        titanium,
        [x + s * 0.06 * u, 0.24 + 0.16 * u, -0.43 + 0.31 * u],
        [x + s * 0.06 * (u + 0.08), 0.24 + 0.16 * (u + 0.08), -0.43 + 0.31 * (u + 0.08)],
        0.067,
      );
    }
    for (const z of [-0.75, 0.55]) {
      c.box(recess, [s * 0.69, 0.285, z], [0.15, 0.16, 0.29]);
      c.rod(p.pin, [s * 0.69, 0.335, z], [s * 0.7, 0.353, z], 0.041, 0.033, 6);
    }
  }
  const zs = [...new Set(axles.map((a) => a.z))];
  for (const z of zs) c.rod(steel, [-0.83, 0.3, z], [0.83, 0.3, z], 0.072);
  for (let i = 0; i < 4; i++) c.box(titanium, [0, 0.13, -0.68 + i * 0.39], [0.86, 0.04, 0.072]);
}

// Positive X is the outward face of the exemplar. All four wheels share this
// geometry. The left-side instances use a half turn around Y.
function wheelKit(c: Casting, p: Paint, white: boolean, armoured: boolean, id: string) {
  const r = 0.315,
    half = 0.148;
  const tube = (m: Coat, x0: number, x1: number, r0: number, r1 = r0, sides = 24) =>
    c.rod(m, [x0, 0, 0], [x1, 0, 0], r0, r1, sides);
  const tire = white ? ivory : rubber;
  tube(tire, -half + 0.023, half - 0.026, r);
  tube(tire, -half, -half + 0.023, r - 0.019, r);
  tube(tire, half - 0.026, half, r, r - 0.018);
  for (const x of [-0.085, 0.081])
    c.ring(white ? graphite : recess, [x, 0, 0], r - 0.005, 0.007, 'x', 26);
  tube(recess, half, half + 0.012, 0.244);
  c.ring(white ? gold : titanium, [half + 0.017, 0, 0], 0.218, 0.013, 'x');
  tube(graphite, half + 0.013, half + 0.027, 0.174, 0.161, 18);
  for (let i = 0; i < (armoured ? 8 : 6); i++) {
    const a = (i * 2 * PI) / (armoured ? 8 : 6);
    const ca = Math.cos(a),
      sa = Math.sin(a);
    c.box(
      white ? ivory : titanium,
      [half + 0.031, sa * 0.139, ca * 0.139],
      [0.028, 0.038, 0.14],
      [-a + 0.2, 0, 0],
    );
    c.rod(
      gold,
      [half + 0.012, sa * 0.19, ca * 0.19],
      [half + 0.029, sa * 0.19, ca * 0.19],
      0.012,
      0.01,
      6,
    );
  }
  tube(gold, half + 0.028, half + 0.074, 0.076, 0.067, 8);
  tube(p.main, half + 0.074, half + 0.089, 0.05, 0.04, 6);
  if (id === 'phoenix') {
    // Twin crowns of staggered rotating teeth outside the white drums.
    tube(gold, 0.193, 0.284, 0.164, 0.133, 10);
    tube(recess, 0.284, 0.29, 0.106, 0.093, 10);
    for (let i = 0; i < 6; i++) {
      const y = Math.sin((i * PI) / 3),
        z = Math.cos((i * PI) / 3);
      c.rod(gold, [0.213, 0.126 * y, 0.126 * z], [0.432, 0.162 * y, 0.162 * z], 0.061, 0.004, 5);
    }
  } else if (id === 'gaiki') {
    for (let i = 0; i < 8; i++) {
      const y = Math.sin((i * PI) / 4),
        z = Math.cos((i * PI) / 4);
      c.rod(titanium, [0.153, 0.205 * y, 0.205 * z], [0.302, 0.125 * y, 0.125 * z], 0.084, 0.049, 5);
    }
    tube(recess, 0.224, 0.301, 0.169, 0.127, 8);
    tube(graphite, 0.301, 0.311, 0.121, 0.106, 8);
  }
  // Stud tips retract beneath the tread unless the high-speed spiked tire is fitted.
  const stud: Coat = [0xacb7bd, 0.38, 0.75, -1];
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12,
      x = i % 2 === 0 ? 0.058 : -0.058,
      sn = Math.sin(a),
      cs = Math.cos(a);
    c.rod(
      stud,
      [x, r * 0.966 * sn, r * 0.966 * cs],
      [x, (r + 0.027) * sn, (r + 0.027) * cs],
      0.025,
      0.01,
      5,
    );
  }
}

// The cell sits in an exposed longitudinal cradle. Copper terminals and molded
// +/- marks remain readable from above when the carriage snaps fore or aft.
function batteryKit(c: Casting, p: Paint, gear: Gear) {
  c.shell(graphite, [
    [-0.38, 0, 0.158, -0.02, 0.101],
    [-0.3, 0, 0.179, -0.023, 0.136],
    [0.32, 0, 0.179, -0.023, 0.136],
    [0.38, 0, 0.14, -0.014, 0.096],
  ]);
  c.box(recess, [0, 0.137, 0], [0.285, 0.021, 0.6]);
  c.box(titanium, [0, 0.152, -0.072], [0.241, 0.012, 0.382]);
  c.box(p.main, [0, 0.162, -0.116], [0.202, 0.012, 0.216]);
  c.box(ivory, [0, 0.172, -0.107], [0.1, 0.012, 0.024]);
  c.box(ivory, [0, 0.173, -0.107], [0.026, 0.013, 0.092]);
  c.box(p.optic, [0, 0.163, 0.079], [0.19, 0.015, 0.042]);
  // A miniature molded number plate shares the lacquer batch with the rest of the pack.
  const digits = (gear.code.match(/\d+/)?.[0] || '00').slice(-2).padStart(2, '0');
  const patterns = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];
  c.box(graphite, [0, 0.145, 0.217], [0.249, 0.018, 0.151]);
  for (let i = 0; i < 2; i++) {
    const x = (i - 0.5) * 0.094,
      z = 0.215,
      mask = patterns[Number(digits[i])];
    const segments = [
      [0, -0.049],
      [-0.032, -0.025],
      [0.032, -0.025],
      [0, 0],
      [-0.032, 0.025],
      [0.032, 0.025],
      [0, 0.049],
    ];
    for (let j = 0; j < 7; j++)
      if (mask & (1 << j)) {
        const vertical = j === 1 || j === 2 || j === 4 || j === 5;
        c.box(
          ivory,
          [x + segments[j][0], 0.157, z + segments[j][1]],
          [vertical ? 0.012 : 0.063, 0.006, vertical ? 0.045 : 0.012],
        );
      }
  }
  for (const s of [-1, 1]) {
    c.box(gold, [s * 0.08, 0.08, 0.376], [0.077, 0.07, 0.052]);
    c.box(graphite, [s * 0.136, 0.16, -0.279], [0.04, 0.029, 0.065]);
  }
}

function headOptics(c: Casting, p: Paint, x: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    c.jewel(recess, [s * x, y, z], [0.119, 0.056, 0.168]);
    c.jewel(gold, [s * x, y + 0.022, z], [0.098, 0.048, 0.153]);
    c.jewel(p.optic, [s * x, y + 0.043, z], [0.077, 0.044, 0.131]);
  }
}

function raptor(c: Casting, p: Paint, id: string) {
  const phoenix = id === 'phoenix',
    black = id === 'black';
  const stripe = black ? titanium : ivory;
  c.shell(recess, [
    [-0.83, 0, 0.295, 0.34, 0.53],
    [-0.47, 0, 0.46, 0.33, 0.66],
    [0.36, 0, 0.44, 0.32, 0.67],
    [1.08, 0, 0.17, 0.29, 0.42],
  ]);
  c.shell(p.main, [
    [-0.75, 0, 0.22, 0.44, 0.63],
    [-0.44, 0, 0.455, 0.42, 0.835],
    [0.13, 0, 0.418, 0.42, 0.937, 0.44],
    [0.55, 0, 0.29, 0.38, 0.795],
    [0.97, 0, 0.099, 0.38, 0.54],
    [1.092, 0, 0.025, 0.36, 0.412],
  ]);
  c.shell(p.light, [
    [-0.69, 0, 0.031, 0.66, 0.69],
    [-0.32, 0, 0.129, 0.793, 0.894],
    [0.14, 0, 0.127, 0.891, 0.982],
    [0.43, 0, 0.061, 0.803, 0.88],
    [0.65, 0, 0.016, 0.674, 0.735],
  ]);
  c.paired(stripe, [
    [-0.42, 0.36, 0.09, 0.54, 0.69],
    [-0.15, 0.34, 0.13, 0.47, 0.746],
    [0.27, 0.317, 0.116, 0.5, 0.765],
    [0.61, 0.22, 0.063, 0.445, 0.64],
    [0.9, 0.12, 0.019, 0.39, 0.516],
  ]);
  c.paired(gold, [
    [-0.2, 0.406, 0.026, 0.71, 0.758],
    [0.13, 0.373, 0.05, 0.725, 0.804],
    [0.42, 0.29, 0.05, 0.689, 0.782],
    [0.63, 0.197, 0.017, 0.607, 0.659],
  ]);
  headOptics(c, p, 0.328, 0.735, 0.407);
  c.shell(gold, [
    [0.43, 0, 0.079, 0.65, 0.789],
    [0.64, 0, 0.115, 0.518, 0.725],
    [0.96, 0, 0.067, 0.397, 0.562],
    [1.07, 0, 0.012, 0.335, 0.419],
  ]);
  c.shell(stripe, [
    [0.49, 0, 0.055, 0.73, 0.805],
    [0.65, 0, 0.059, 0.662, 0.753],
    [0.91, 0, 0.013, 0.501, 0.566],
  ]);
  c.jewel(gold, [0, 0.927, -0.08], [0.128, 0.064, 0.173]);
  c.jewel(p.optic, [0, 0.952, -0.08], [0.109, 0.061, 0.15]);

  // Swept feathers fork in both height and plan. Phoenix has longer outboard
  // primaries and a staggered additional blade, rather than a recolored body.
  const span = phoenix ? 1.11 : 0.958,
    tail = phoenix ? -1.46 : -1.28;
  c.paired(recess, [
    [tail, span, 0.023, 0.49, 0.58],
    [-0.8, 0.68, 0.23, 0.37, 0.54],
    [-0.2, 0.56, 0.21, 0.37, 0.55],
    [0.37, 0.35, 0.06, 0.36, 0.48],
  ]);
  c.paired(p.main, [
    [tail - 0.034, span, 0.022, 0.64, 0.697],
    [-0.94, 0.825, 0.146, 0.493, 0.726],
    [-0.46, 0.685, 0.207, 0.478, 0.735],
    [-0.03, 0.5, 0.173, 0.47, 0.667],
    [0.35, 0.34, 0.06, 0.427, 0.585],
  ]);
  c.paired(stripe, [
    [tail + 0.012, span, 0.012, 0.674, 0.708],
    [-0.91, 0.866, 0.078, 0.627, 0.746],
    [-0.45, 0.74, 0.091, 0.649, 0.751],
    [-0.13, 0.59, 0.05, 0.65, 0.691],
  ]);
  c.paired(gold, [
    [tail + 0.063, span - 0.032, 0.008, 0.673, 0.722],
    [-0.84, 0.813, 0.022, 0.698, 0.751],
    [-0.49, 0.737, 0.021, 0.716, 0.767],
  ]);
  c.paired(p.light, [
    [-1.24, 0.635, 0.017, 0.59, 0.67],
    [-0.75, 0.527, 0.103, 0.495, 0.735],
    [-0.37, 0.444, 0.133, 0.536, 0.759],
    [-0.14, 0.373, 0.047, 0.533, 0.728],
  ]);
  c.paired(p.main, [
    [-1.35, 0.491, 0.017, 0.775, 0.82],
    [-0.94, 0.453, 0.076, 0.614, 0.899],
    [-0.65, 0.4, 0.082, 0.581, 0.792],
    [-0.39, 0.354, 0.036, 0.581, 0.704],
  ]);
  c.paired(stripe, [
    [-1.31, 0.498, 0.012, 0.799, 0.831],
    [-0.939, 0.471, 0.027, 0.852, 0.913],
    [-0.69, 0.408, 0.02, 0.752, 0.819],
  ]);
  if (phoenix)
    c.paired(p.pin, [
      [-1.58, 0.779, 0.012, 0.847, 0.904],
      [-1.04, 0.659, 0.053, 0.665, 0.887],
      [-0.6, 0.509, 0.063, 0.592, 0.761],
    ]);
  if (black)
    c.paired(p.pin, [
      [-1.34, 0.91, 0.01, 0.56, 0.605],
      [-0.9, 0.89, 0.033, 0.45, 0.601],
      [-0.55, 0.73, 0.079, 0.42, 0.54],
    ]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      c.box(
        graphite,
        [side * (0.5 + 0.03 * i), 0.649, -0.255 - 0.094 * i],
        [0.1, 0.016, 0.021],
        [-0.05, -side * 0.41, -side * 0.15],
      );
    c.rod(titanium, [side * 0.285, 0.435, -0.7], [side * 0.328, 0.456, -1.106], 0.114, 0.138);
    c.rod(gold, [side * 0.323, 0.453, -1.051], [side * 0.329, 0.459, -1.151], 0.145, 0.124);
    c.rod(recess, [side * 0.328, 0.458, -1.145], [side * 0.33, 0.459, -1.16], 0.099, 0.09, 18);
  }
}

// Independent premium castings for the public kit. Layered colour breaks
// preserve the eyes, forehead ridge and blade on small screens.
function phoenixCrest(c: Casting, p: Paint) {
  c.shell(ivory, [
    [-0.39, 0, 0.035, 0.82, 1.14],
    [-0.04, 0, 0.169, 0.86, 1.118],
    [0.29, 0, 0.18, 0.806, 1.012],
    [0.74, 0, 0.053, 0.58, 0.732],
    [1.17, 0, 0.012, 0.318, 0.427],
  ]);
  c.paired(steel, [
    [-0.83, 0.196, 0.01, 1.12, 1.208],
    [-0.346, 0.12, 0.09, 0.88, 1.129],
    [0.152, 0.117, 0.063, 0.905, 1.046],
    [0.42, 0.017, 0.013, 0.799, 0.88],
  ]);
  c.paired(ivory, [
    [-0.3, 0.268, 0.032, 0.83, 0.91],
    [0.025, 0.313, 0.123, 0.701, 0.963],
    [0.378, 0.258, 0.112, 0.592, 0.853],
    [0.675, 0.168, 0.049, 0.505, 0.674],
  ]);
  c.paired(p.optic, [
    [-0.187, 0.344, 0.025, 0.85, 0.934],
    [0.086, 0.409, 0.051, 0.78, 0.907],
    [0.48, 0.28, 0.022, 0.693, 0.732],
  ]);
  c.paired(gold, [
    [-0.902, 0.729, 0.016, 0.757, 0.841],
    [-0.492, 0.572, 0.057, 0.723, 0.846],
    [-0.239, 0.512, 0.027, 0.659, 0.777],
    [0.369, 0.357, 0.036, 0.572, 0.678],
  ]);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      c.box(
        recess,
        [sign * (0.418 - 0.028 * i), 0.702 - 0.021 * i, 0.145 + 0.093 * i],
        [0.032, 0.107, 0.053],
        [-0.32, sign * 0.27, sign * 0.32],
      );
    c.jewel(green, [sign * 0.403, 0.45, 0.925], [0.061, 0.079, 0.117]);
  }
  c.jewel(gold, [0, 0.799, 0.651], [0.083, 0.051, 0.147]);
}

function dragonCrest(c: Casting, p: Paint) {
  c.shell(graphite, [
    [-0.514, 0, 0.269, 0.631, 0.869],
    [0.012, 0, 0.394, 0.771, 1.067],
    [0.531, 0, 0.315, 0.552, 0.872],
    [1.068, 0, 0.047, 0.307, 0.494],
  ]);
  c.paired(gold, [
    [-0.45, 0.122, 0.027, 0.91, 0.934],
    [0.01, 0.166, 0.067, 0.926, 1.035],
    [0.408, 0.187, 0.056, 0.754, 0.921],
    [0.94, 0.094, 0.011, 0.44, 0.582],
  ]);
  c.paired(
    [0xf84916, 0.29, 0.42, 0.09],
    [
      [-0.68, 0.174, 0.018, 1.218, 1.283],
      [-0.316, 0.143, 0.089, 0.862, 1.186],
      [0.083, 0.111, 0.065, 0.923, 1.017],
    ],
  );
  c.paired(p.trim, [
    [-1.28, 0.788, 0.081, 0.488, 0.87],
    [-1.109, 0.73, 0.176, 0.482, 0.912],
    [-0.522, 0.642, 0.189, 0.504, 0.782],
    [-0.178, 0.518, 0.148, 0.572, 0.772],
  ]);
  c.paired(graphite, [
    [-1.292, 0.812, 0.069, 0.643, 0.827],
    [-1.014, 0.783, 0.109, 0.642, 0.804],
    [-0.491, 0.731, 0.065, 0.654, 0.714],
  ]);
  for (const side of [-1, 1]) {
    const x = side * 0.73;
    c.rod(gold, [x, 0.727, -1.11], [x, 0.755, -1.316], 0.175, 0.154, 8);
    c.rod(recess, [x, 0.755, -1.318], [x, 0.78, -1.332], 0.131, 0.128, 8);
    c.jewel(p.optic, [x, 0.763, -1.349], [0.155, 0.143, 0.098]);
    for (let i = 0; i < 4; i++) {
      c.box(
        graphite,
        [side * 0.829, 0.67, -0.45 - 0.112 * i],
        [0.137, 0.18, 0.043],
        [0.23, side * 0.34, -side * 0.11],
      );
    }
  }
}

function bull(c: Casting, p: Paint, bullet: boolean) {
  c.shell(recess, [
    [-1.11, 0, 0.45, 0.32, 0.5],
    [-0.67, 0, 0.678, 0.32, 0.65],
    [0.52, 0, 0.669, 0.31, 0.64],
    [0.99, 0, 0.42, 0.28, 0.48],
  ]);
  c.shell(p.main, [
    [-0.92, 0, 0.459, 0.405, 0.618],
    [-0.64, 0, 0.586, 0.399, 0.808],
    [-0.21, 0, 0.69, 0.395, 0.887],
    [0.355, 0, 0.628, 0.362, 0.795],
    [0.905, 0, 0.404, 0.328, 0.512],
  ]);
  c.shell(p.light, [
    [-0.68, 0, 0.169, 0.716, 0.829],
    [-0.25, 0, 0.33, 0.797, 0.979],
    [0.11, 0, 0.265, 0.795, 0.932],
    [0.629, 0, 0.147, 0.579, 0.712],
  ]);
  c.paired(p.trim, [
    [0.025, 0.385, 0.098, 0.755, 0.875],
    [0.402, 0.405, 0.114, 0.637, 0.765],
    [0.815, 0.269, 0.062, 0.517, 0.607],
    [0.954, 0.204, 0.018, 0.451, 0.495],
  ]);
  c.paired(p.optic, [
    [0.354, 0.432, 0.038, 0.691, 0.753],
    [0.558, 0.371, 0.056, 0.598, 0.696],
    [0.774, 0.278, 0.031, 0.527, 0.589],
  ]);
  for (const s of [-1, 1]) {
    for (const z of [-0.72, 0.01, 0.72]) {
      const x = s * 0.74;
      c.shell(graphite, [
        [z - 0.349, x, 0.133, 0.357, 0.453],
        [z - 0.169, x, 0.224, 0.378, 0.604],
        [z + 0.18, x, 0.22, 0.378, 0.577],
        [z + 0.34, x, 0.152, 0.351, 0.482],
      ]);
      c.shell(p.main, [
        [z - 0.307, x, 0.143, 0.434, 0.504],
        [z - 0.165, x, 0.195, 0.441, 0.652],
        [z + 0.141, x, 0.197, 0.428, 0.636],
        [z + 0.291, x, 0.146, 0.407, 0.519],
      ]);
      c.rod(gold, [x + s * 0.11, 0.594, z + 0.036], [x + s * 0.11, 0.627, z + 0.036], 0.028, 0.029, 6);
    }
    c.rod(graphite, [s * 0.405, 0.523, -0.746], [s * 0.461, 0.824, -1.033], 0.118, 0.114);
    c.rod(titanium, [s * 0.454, 0.774, -0.985], [s * 0.478, 0.862, -1.072], 0.125, 0.126);
    c.rod(recess, [s * 0.474, 0.847, -1.056], [s * 0.481, 0.87, -1.08], 0.093, 0.094, 16);
  }
  if (bullet) {
    c.paired(p.trim, [
      [-1.3, 0.713, 0.019, 0.806, 0.894],
      [-0.897, 0.603, 0.102, 0.578, 0.914],
      [-0.464, 0.515, 0.071, 0.574, 0.703],
    ]);
  }
}

function centurion(c: Casting, p: Paint, phalanx: boolean) {
  const crest = phalanx ? 1.18 : 1.03;
  c.shell(graphite, [
    [-1.02, 0, 0.37, 0.32, 0.54],
    [-0.65, 0, 0.65, 0.32, 0.67],
    [0.57, 0, 0.59, 0.31, 0.62],
    [1.03, 0, 0.29, 0.29, 0.45],
  ]);
  c.shell(p.main, [
    [-0.79, 0, 0.25, 0.43, 0.58],
    [-0.36, 0, 0.47, 0.42, 0.796],
    [0.18, 0, 0.418, 0.4, 0.882],
    [0.59, 0, 0.282, 0.36, 0.725],
    [0.95, 0, 0.153, 0.336, 0.508],
  ]);
  c.shell(p.pin, [
    [-0.85, 0, 0.025, 0.725, crest],
    [-0.38, 0, 0.066, 0.75, crest + 0.042],
    [0.13, 0, 0.063, 0.788, 0.939],
    [0.48, 0, 0.037, 0.662, 0.768],
  ]);
  c.paired(p.trim, [
    [0.05, 0.35, 0.096, 0.632, 0.79],
    [0.41, 0.32, 0.121, 0.558, 0.719],
    [0.8, 0.265, 0.071, 0.414, 0.568],
  ]);
  headOptics(c, p, 0.3, 0.66, 0.399);
  c.paired(p.main, [
    [-1.22, 0.81, 0.045, 0.583, 0.638],
    [-0.844, 0.72, 0.17, 0.442, 0.763],
    [-0.36, 0.549, 0.211, 0.43, 0.763],
    [0.14, 0.437, 0.152, 0.438, 0.624],
  ]);
  c.paired(p.trim, [
    [-1.13, 0.805, 0.019, 0.618, 0.662],
    [-0.77, 0.748, 0.069, 0.641, 0.775],
    [-0.42, 0.642, 0.069, 0.657, 0.761],
  ]);
  for (let j = 0; j < 3; j++) {
    const z = -0.35 + j * 0.35;
    c.paired(phalanx ? (j % 2 === 0 ? p.main : p.trim) : p.trim, [
      [z - 0.27, 0.726, 0.067, 0.372, 0.464],
      [z - 0.12, 0.738, 0.196, 0.403, 0.609],
      [z + 0.13, 0.691, 0.167, 0.388, 0.596],
      [z + 0.23, 0.654, 0.087, 0.377, 0.499],
    ]);
  }
}

function racing(c: Casting, p: Paint, id: string) {
  const phantom = id === 'phantom',
    mach = id === 'mach',
    ice = id === 'fenrer';
  c.shell(recess, [
    [-1.057, 0, 0.369, 0.31, 0.485],
    [-0.56, 0, 0.466, 0.3, 0.592],
    [0.58, 0, 0.416, 0.313, 0.571],
    [1.142, 0, 0.16, 0.287, 0.421],
  ]);
  c.shell(p.main, [
    [-0.83, 0, 0.249, 0.393, 0.612],
    [-0.41, 0, 0.449, 0.397, 0.754],
    [0.08, 0, 0.383, 0.406, 0.831],
    [0.58, 0, 0.217, 0.355, 0.697],
    [1.122, 0, 0.039, 0.303, 0.429],
  ]);
  c.shell(p.trim, [
    [-0.51, 0, 0.045, 0.705, 0.763],
    [-0.19, 0, 0.077, 0.765, 0.846],
    [0.49, 0, 0.055, 0.642, 0.754],
    [0.983, 0, 0.012, 0.429, 0.503],
  ]);
  c.paired(p.optic, [
    [0.086, 0.319, 0.046, 0.637, 0.728],
    [0.394, 0.274, 0.064, 0.581, 0.704],
    [0.696, 0.169, 0.032, 0.463, 0.585],
  ]);
  c.paired(graphite, [
    [-1.22, 0.83, 0.038, 0.354, 0.41],
    [-0.67, 0.704, 0.217, 0.348, 0.566],
    [-0.22, 0.622, 0.182, 0.376, 0.584],
    [0.36, 0.367, 0.065, 0.375, 0.479],
  ]);
  c.paired(p.main, [
    [-1.35, 0.88, 0.018, 0.551, 0.603],
    [-0.82, 0.74, 0.17, 0.431, 0.666],
    [-0.31, 0.596, 0.228, 0.423, 0.69],
    [0.395, 0.347, 0.083, 0.369, 0.546],
  ]);
  c.paired(p.trim, [
    [-1.253, 0.851, 0.015, 0.563, 0.61],
    [-0.81, 0.774, 0.056, 0.604, 0.691],
    [-0.442, 0.661, 0.081, 0.625, 0.715],
    [-0.17, 0.554, 0.043, 0.58, 0.651],
  ]);
  c.paired(p.main, [
    [0.25, 0.606, 0.089, 0.33, 0.507],
    [0.54, 0.698, 0.201, 0.31, 0.614],
    [0.85, 0.693, 0.116, 0.288, 0.506],
    [1.18, 0.582, 0.021, 0.257, 0.334],
  ]);
  if (phantom || ice)
    c.paired(p.trim, [
      [-1.38, 0.47, 0.032, 0.703, 0.778],
      [-0.97, 0.415, 0.09, 0.533, 0.994],
      [-0.42, 0.311, 0.081, 0.526, 0.731],
    ]);
  if (mach) {
    c.box(p.trim, [0, 0.759, -0.952], [1.62, 0.055, 0.233], [-0.095, 0, 0]);
    for (const s of [-1, 1])
      c.box(p.main, [s * 0.516, 0.603, -0.94], [0.061, 0.31, 0.095], [0.235, 0, 0]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      c.box(
        graphite,
        [s * (0.67 + 0.017 * i), 0.57, -0.339 - 0.077 * i],
        [0.132, 0.029, 0.03],
        [-0.23, -s * 0.5, 0],
      );
    }
}

function guardian(c: Casting, p: Paint, id: string) {
  const kabuto = id === 'gougetsu' || id === 'jiraiya';
  c.shell(recess, [
    [-0.96, 0, 0.365, 0.29, 0.545],
    [-0.55, 0, 0.58, 0.313, 0.694],
    [0.56, 0, 0.557, 0.301, 0.625],
    [0.952, 0, 0.272, 0.276, 0.467],
  ]);
  c.shell(p.main, [
    [-0.86, 0, 0.303, 0.412, 0.619],
    [-0.38, 0, 0.482, 0.403, 0.884],
    [0.11, 0, 0.494, 0.395, 1.0],
    [0.57, 0, 0.323, 0.354, 0.741],
    [0.94, 0, 0.138, 0.313, 0.512],
  ]);
  c.paired(p.trim, [
    [0.01, 0.397, 0.081, 0.659, 0.858],
    [0.3, 0.382, 0.103, 0.642, 0.808],
    [0.78, 0.207, 0.076, 0.463, 0.628],
  ]);
  headOptics(c, p, 0.336, 0.677, 0.422);
  c.paired(p.light, [
    [-1.125, 0.709, 0.034, 0.563, 0.631],
    [-0.735, 0.624, 0.201, 0.465, 0.771],
    [-0.335, 0.53, 0.225, 0.451, 0.78],
    [0.2, 0.411, 0.132, 0.409, 0.662],
  ]);
  if (kabuto) {
    for (const s of [-1, 1]) {
      c.rod(p.pin, [s * 0.14, 0.83, 0.24], [s * 0.4, 0.994, 0.211], 0.089, 0.062);
      c.rod(p.pin, [s * 0.4, 0.994, 0.211], [s * 0.556, 1.161, 0.12], 0.063, 0.013);
      c.rod(gold, [s * 0.54, 1.141, 0.13], [s * 0.573, 1.192, 0.095], 0.022, 0.003);
    }
  }
  for (let i = 0; i < 3; i++) {
    const z = -0.6 + i * 0.31,
      x = 0.59 - i * 0.014;
    c.paired(id === 'tigeraid' ? recess : p.trim, [
      [z - 0.13, x + 0.151, 0.041, 0.417, 0.492],
      [z - 0.077, x + 0.107, 0.1, 0.451, 0.703],
      [z + 0.073, x - 0.021, 0.063, 0.564, 0.794],
    ]);
  }
  if (id === 'jiraiya') c.box(p.pin, [0, 0.891, -0.147], [0.109, 0.076, 0.77], [-0.144, 0, 0]);
  if (id === 'gougetsu')
    c.paired(p.main, [
      [-1.37, 0.91, 0.026, 0.683, 0.709],
      [-0.94, 0.724, 0.11, 0.536, 0.912],
      [-0.53, 0.546, 0.09, 0.528, 0.764],
    ]);
}

function blade(
  c: Casting,
  p: Paint,
  x: number,
  start: number,
  length: number,
  breadth: number,
  fork = 0,
) {
  const y = 0.015;
  c.shell(steel, [
    [start, x, breadth * 0.48, y - 0.082, y + 0.059],
    [start + length * 0.18, x, breadth, y - 0.076, y + 0.097, 0.08],
    [start + length * 0.74, x + fork * 0.67, breadth * 0.49, y - 0.052, y + 0.078, 0.09],
    [start + length, x + fork, 0.005, y - 0.015, y + 0.02, 0.18],
  ]);
  c.shell(
    [0xd4e0e8, 0.27, 0.53, 0.018],
    [
      [start + length * 0.13, x, breadth * 0.2, y + 0.05, y + 0.096, 0.12],
      [start + length * 0.49, x + fork * 0.28, breadth * 0.172, y + 0.071, y + 0.118, 0.12],
      [start + length * 0.85, x + fork * 0.83, 0.004, y + 0.027, y + 0.053],
    ],
  );
  c.rod(p.pin, [x, -0.032, start + 0.07], [x, 0.106, start + 0.07], 0.061, 0.051, 8);
}

// Saw petals point forward around the circumference. Their own axle is separate
// from the recoil carriage, so twin discs turn independently and remain meshed.
function saw(c: Casting, p: Paint, x: number, z: number, r: number, direction: number) {
  const center: Vec = [x, 0, z];
  c.joint(center, [0, direction, 0]);
  c.rod(graphite, [x, -0.058, z], [x, 0.047, z], r * 0.79, r * 0.82, 26);
  c.rod(steel, [x, -0.015, z], [x, 0.03, z], r * 0.92, r * 0.9, 24);
  for (let j = 0; j < 14; j++) {
    const a = (2 * PI * j) / 14;
    const cx = x + Math.sin(a) * r * 0.843,
      cz = z + Math.cos(a) * r * 0.843;
    c.box(steel, [cx, 0, cz], [r * 0.215, 0.057, r * 0.32], [0, a + 0.47 * direction, -0.045]);
  }
  c.rod(p.main, [x, 0.027, z], [x, 0.082, z], r * 0.606, r * 0.556, 12);
  c.ring(p.pin, [x, 0.083, z], r * 0.462, 0.016, 'y', 24);
  for (let i = 0; i < 5; i++) {
    const a = (2 * PI * i) / 5;
    c.box(
      graphite,
      [x + Math.sin(a) * r * 0.343, 0.083, z + Math.cos(a) * r * 0.343],
      [r * 0.109, 0.014, r * 0.163],
      [0, a + 0.32, 0],
    );
  }
  c.rod(gold, [x, 0.078, z], [x, 0.109, z], r * 0.196, r * 0.153, 8);
  c.joint();
}

function drill(c: Casting, p: Paint) {
  const center: Vec = [0, 0, 0.19];
  c.joint(center, [0, 0, 1]);
  c.rod(graphite, [0, 0, -0.02], [0, 0, 0.178], 0.19, 0.21, 18);
  c.rod(titanium, [0, 0, 0.16], [0, 0, 0.81], 0.215, 0.014, 22);
  for (let arm = 0; arm < 2; arm++)
    for (let i = 0; i < 24; i++) {
      const from = i / 24,
        to = (i + 1) / 24;
      const pt = (t: number): Vec => {
        const a = PI * (arm + t * 3.75),
          r = 0.223 * (1 - t) + 0.012 * t;
        return [Math.cos(a) * r, Math.sin(a) * r, 0.17 + 0.62 * t];
      };
      c.rod(
        arm ? steel : p.pin,
        pt(from),
        pt(to),
        0.036 * (1 - from) + 0.009 * from,
        0.036 * (1 - to) + 0.009 * to,
        6,
      );
    }
  c.joint();
}

function horns(c: Casting, p: Paint, quake: boolean) {
  c.shell(graphite, [
    [-0.32, 0, 0.42, -0.14, 0.072],
    [0.02, 0, 0.59, -0.138, 0.159],
    [0.27, 0, 0.54, -0.11, 0.105],
    [0.41, 0, 0.37, -0.132, 0.025],
  ]);
  for (const s of [-1, 1]) {
    const chain: Vec[] = [
      [s * 0.42, 0.054, -0.04],
      [s * 0.56, 0.094, 0.127],
      [s * 0.637, 0.177, 0.285],
      [s * 0.669, 0.3, 0.414],
      [s * 0.605, 0.418, 0.522],
      [s * 0.52, 0.493, 0.568],
    ];
    const radii = [0.157, 0.141, 0.117, 0.084, 0.045, 0.004];
    for (let i = 0; i < chain.length - 1; i++)
      c.rod(quake ? steel : gold, chain[i], chain[i + 1], radii[i], radii[i + 1], 12);
    c.rod(recess, [s * 0.391, 0.031, -0.079], chain[1], 0.166, 0.152);
    c.rod(p.pin, [s * 0.49, 0.078, 0.044], [s * 0.53, 0.085, 0.095], 0.169, 0.153);
  }
  if (quake)
    c.shell(titanium, [
      [0.15, 0, 0.157, -0.08, 0.152],
      [0.343, 0, 0.12, -0.05, 0.182],
      [0.615, 0, 0.006, -0.014, 0.063],
    ]);
}

function makeFront(c: Casting, p: Paint, kind: string) {
  switch (kind) {
    case 'BEAK_SWORD':
    case 'BEAK_TRIDENT':
      c.paired(p.trim, [
        [-0.36, 0.385, 0.105, -0.041, 0.161],
        [-0.12, 0.328, 0.158, -0.077, 0.202],
        [0.15, 0.221, 0.082, -0.055, 0.147],
        [0.31, 0.129, 0.029, -0.046, 0.062],
      ]);
      c.paired(p.main, [
        [-0.35, 0.387, 0.055, 0.075, 0.169],
        [-0.12, 0.348, 0.102, 0.126, 0.224],
        [0.116, 0.248, 0.043, 0.086, 0.157],
      ]);
      c.shell(gold, [
        [-0.13, 0, 0.094, -0.086, 0.028],
        [0.12, 0, 0.212, -0.123, 0.12],
        [0.302, 0, 0.099, -0.075, 0.067],
      ]);
      blade(c, p, 0, 0.171, kind === 'BEAK_TRIDENT' ? 0.68 : 0.74, 0.146);
      if (kind === 'BEAK_TRIDENT') {
        blade(c, p, 0.17, 0.052, 0.557, 0.085, 0.124);
        blade(c, p, -0.17, 0.052, 0.557, 0.085, -0.124);
      }
      break;
    case 'RUMBLE_HORN':
    case 'QUAKE_HORN':
      horns(c, p, kind === 'QUAKE_HORN');
      break;
    case 'SPIN_SAW':
    case 'SINGLE_BUZZ_SAW':
      saw(c, p, 0, 0.3, 0.489, 1);
      break;
    case 'DOUBLE_UZZ_SAW':
      saw(c, p, -0.339, 0.245, 0.35, 1);
      saw(c, p, 0.339, 0.245, 0.35, -1);
      break;
    case 'TORNADO_DRILL':
      drill(c, p);
      break;
    case 'DRAGON_WEDGE_ROLLERS':
      c.shell(gold, [
        [-0.112, 0, 0.192, 0.062, 0.205],
        [0.178, 0, 0.344, 0.031, 0.222],
        [0.479, 0, 0.21, -0.065, 0.087],
        [0.799, 0, 0.018, -0.14, -0.091],
      ]);
      c.shell(
        [0xee371c, 0.29, 0.44, 0.09],
        [
          [0.096, 0, 0.072, 0.176, 0.245],
          [0.273, 0, 0.097, 0.116, 0.198],
          [0.691, 0, 0.018, -0.058, -0.017],
        ],
      );
      c.shell(p.main, [
        [-0.22, 0, 0.37, -0.115, 0.208],
        [0.073, 0, 0.52, -0.136, 0.214],
        [0.428, 0, 0.397, -0.164, 0.049],
        [0.659, 0, 0.248, -0.141, -0.074],
      ]);
      for (const s of [-1, 1]) {
        const pivot: Vec = [s * 0.493, 0.018, 0.263];
        c.joint(pivot, [s, 0, 0]);
        c.rod(graphite, [s * 0.39, 0.018, 0.263], [s * 0.644, 0.018, 0.263], 0.243, 0.229, 22);
        c.rod(gold, [s * 0.641, 0.018, 0.263], [s * 0.674, 0.018, 0.263], 0.209, 0.18, 12);
        c.rod(titanium, [s * 0.673, 0.018, 0.263], [s * 0.7, 0.018, 0.263], 0.12, 0.1, 8);
        for (let j = 0; j < 8; j++) {
          const a = (j * PI) / 4;
          c.box(
            steel,
            [s * 0.535, 0.018 + 0.227 * Math.sin(a), 0.263 + 0.227 * Math.cos(a)],
            [0.179, 0.039, 0.054],
            [-a, 0, 0.02],
          );
        }
      }
      c.joint();
      break;
    case 'TENSHOUGEKI':
      c.shell(p.pin, [
        [-0.23, 0, 0.345, -0.088, 0.104],
        [0.119, 0, 0.36, -0.084, 0.137],
        [0.314, 0, 0.25, -0.072, 0.052],
      ]);
      for (const s of [-1, 1]) blade(c, p, s * 0.235, 0.046, 0.6, 0.138, -s * 0.135);
      break;
    case 'SHUANGYAREN':
      c.box(graphite, [0, -0.015, 0.03], [1.15, 0.121, 0.19]);
      for (const s of [-1, 1]) blade(c, p, s * 0.414, -0.062, 0.732, 0.124, s * 0.145);
      break;
    case 'FORMULA_WEDGE':
      c.shell(p.main, [
        [-0.2, 0, 0.23, -0.031, 0.134],
        [0.126, 0, 0.18, -0.079, 0.086],
        [0.632, 0, 0.095, -0.1, -0.038],
      ]);
      c.box(p.trim, [0, -0.128, 0.458], [1.364, 0.064, 0.24], [-0.094, 0, 0]);
      for (const s of [-1, 1])
        c.box(p.main, [s * 0.678, -0.032, 0.456], [0.041, 0.229, 0.282], [-0.09, 0, 0]);
      break;
    case 'VIBRATION_SHIELD':
      c.shell(titanium, [
        [-0.153, 0, 0.476, -0.095, 0.159],
        [0.114, 0, 0.666, -0.162, 0.257],
        [0.371, 0, 0.617, -0.162, 0.159],
        [0.643, 0, 0.39, -0.14, -0.022],
      ]);
      c.shell(p.main, [
        [0.061, 0, 0.35, 0.139, 0.255],
        [0.17, 0, 0.48, 0.15, 0.241],
        [0.532, 0, 0.272, -0.021, 0.074],
      ]);
      c.paired(p.pin, [
        [0.047, 0.473, 0.068, 0.096, 0.195],
        [0.168, 0.491, 0.064, 0.139, 0.219],
        [0.48, 0.347, 0.028, 0.006, 0.091],
      ]);
      break;
  }
}

function rearWeapon(c: Casting, p: Paint, kind: string) {
  if (kind === 'REAR_BOOSTER') {
    for (const s of [-1, 1]) {
      const x = s * 0.312;
      c.rod(graphite, [x, 0.52, -0.68], [x, 0.52, -1.205], 0.185, 0.211, 18);
      c.rod(p.trim, [x, 0.52, -1.05], [x, 0.52, -1.236], 0.23, 0.217, 20);
      c.rod(recess, [x, 0.52, -1.22], [x, 0.52, -1.25], 0.178, 0.172, 22);
      c.joint([x, 0.52, -1.248], [0, 0, s]);
      for (let i = 0; i < 7; i++) {
        const a = (2 * PI * i) / 7;
        c.box(
          steel,
          [x + 0.099 * Math.cos(a), 0.52 + 0.099 * Math.sin(a), -1.253],
          [0.103, 0.027, 0.016],
          [0, 0, a + 0.5],
        );
      }
      c.joint();
    }
  } else if (kind === 'REAR_TIGER_TAIL') {
    c.joint([0, 0.555, -0.71], [0, 3, 0]);
    const chain: Vec[] = [
      [0, 0.59, -0.705],
      [0.105, 0.613, -0.951],
      [0.186, 0.687, -1.14],
      [0.141, 0.769, -1.33],
      [0, 0.794, -1.48],
    ];
    for (let i = 0; i < chain.length - 1; i++)
      c.rod(i % 2 ? p.main : graphite, chain[i], chain[i + 1], 0.109 - i * 0.018, 0.095 - i * 0.02, 8);
    c.jewel(steel, [0, 0.799, -1.48], [0.097, 0.069, 0.194]);
    c.joint();
  } else if (kind === 'REAR_WING_BLADE') {
    c.joint([0, 0.511, -0.94], [3, 0, 0]);
    c.paired(steel, [
      [-1.54, 0.72, 0.023, 0.493, 0.547],
      [-1.195, 0.429, 0.104, 0.459, 0.568],
      [-0.945, 0.236, 0.069, 0.445, 0.521],
    ]);
    c.paired(gold, [
      [-1.4, 0.598, 0.014, 0.524, 0.565],
      [-1.08, 0.328, 0.041, 0.512, 0.573],
    ]);
    c.joint();
  } else {
    c.box(graphite, [0, 0.3, -1.075], [0.806, 0.143, 0.145]);
    for (const s of [-1, 1]) c.box(titanium, [s * 0.305, 0.31, -1.15], [0.105, 0.085, 0.025]);
  }
}

export function castKit(gear: Gear): Kit {
  const p = palettes(gear),
    body = new Casting(),
    front = new Casting(),
    wheel = new Casting(),
    cell = new Casting();
  const wing = ['eagle', 'phoenix', 'black'].includes(gear.id),
    heavy = ['bull', 'bullet', 'fenrer', 'gaiki'].includes(gear.id);
  const axles: Mount[] = [];
  for (const z of [-0.695, 0.665])
    for (const sign of [-1, 1])
      axles.push({ x: sign * (heavy ? 0.814 : 0.757), y: 0.315, z, r: 0.315 });
  underframe(body, p, axles);
  if (wing) raptor(body, p, gear.id);
  else if (gear.id === 'bull' || gear.id === 'bullet') bull(body, p, gear.id === 'bullet');
  else if (gear.id === 'spartan' || gear.id === 'phalanx') centurion(body, p, gear.id === 'phalanx');
  else if (['mirage', 'phantom', 'mach', 'fenrer'].includes(gear.id)) racing(body, p, gear.id);
  else guardian(body, p, gear.id);
  if (gear.id === 'phoenix') phoenixCrest(body, p);
  if (gear.id === 'gaiki') dragonCrest(body, p);
  // Exposed aft slide-way, latch stops and two hard mounting contacts.
  body.box(recess, [0, 0.709, -0.785], [0.44, 0.118, 0.978]);
  for (const s of [-1, 1]) {
    body.rod(titanium, [s * 0.197, 0.73, -1.28], [s * 0.197, 0.88, -0.28], 0.028);
    body.box(gold, [s * 0.195, 0.738, -1.265], [0.075, 0.083, 0.082]);
    body.box(graphite, [s * 0.192, 0.876, -0.291], [0.065, 0.071, 0.075]);
  }
  rearWeapon(body, p, gear.rear);
  batteryKit(cell, p, gear);
  wheelKit(wheel, p, wing, heavy, gear.id);
  makeFront(front, p, gear.weapon);
  return { body, front, cell, wheel, axles, frontPivot: [0, 0.31, 0.88] };
}
