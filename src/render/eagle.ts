// Original Garuda Eagle casting based on the supplied three-quarter reference.
// The mask, shoulder plates and tail markings are solid geometry. No external
// texture, model file or runtime catalogue is required by the public build.
import { WHEELBASE } from './modelScale.ts';
import { Casting, graphite, recess, titanium, gold, type Coat, type Vec } from './gearGeometry.ts';
import type { Kit } from './gearKits.ts';

const blue: Coat = [0x1244d4, 0.26, 0.31];
const sky: Coat = [0x679eee, 0.27, 0.29];
const navy: Coat = [0x0b1c5a, 0.34, 0.27];
const white: Coat = [0xf7fbff, 0.33, 0.19];
const silver: Coat = [0xe1e8f2, 0.28, 0.56];
const edge: Coat = [0xf6fbff, 0.24, 0.39, 0.08];
const red: Coat = [0xc40835, 0.29, 0.23];
const yellow: Coat = [0xffb51f, 0.29, 0.43, 0.07];
const radius = 0.194;

function drums(c: Casting, dark: boolean) {
  const barrel = dark ? graphite : silver;
  // Outward is +X. The eccentric dogs turn with the four individual axles.
  const band = (m: Coat, a: number, b: number, r: number, end = r, sides = 16) =>
    c.rod(m, [a, 0, 0], [b, 0, 0], r, end, sides);
  band(graphite, -0.153, -0.1, 0.137);
  band(silver, -0.114, -0.097, 0.172, radius);
  // Split drum with a fine annular shadow and a rolled outer lip.
  band(barrel, -0.097, 0.052, radius);
  band(titanium, 0.052, 0.062, radius - 0.004);
  band(barrel, 0.062, 0.092, radius);
  band(dark ? gold : edge, 0.092, 0.114, radius, 0.175);
  band(barrel, 0.114, 0.125, 0.175, 0.161, 10);
  c.ring(dark ? gold : titanium, [0.126, 0, 0], 0.136, 0.007, 'x', 20);
  band(titanium, 0.125, 0.133, 0.055, 0.047, 8);
  band(recess, 0.133, 0.135, 0.033, 0.029, 8);
  for (let i = 1; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const p = (x: number): Vec => [x, Math.cos(a) * 0.099, Math.sin(a) * 0.099];
    c.rod(titanium, p(0.124), p(0.13), 0.02, 0.014, 6);
    c.rod(graphite, p(0.13), p(0.131), 0.01, 0.008, 6);
  }
  c.rod(titanium, [0.113, 0.105, 0], [0.149, 0.105, 0], 0.066, 0.059, 8);
  c.rod(edge, [0.149, 0.105, 0], [0.264, 0.105, 0], 0.058, 0.049, 6);
  c.rod(silver, [0.264, 0.105, 0], [0.311, 0.105, 0], 0.049, 0.006, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const point = (r: number): Vec => [0, Math.cos(a) * r, Math.sin(a) * r];
    c.rod([0x95adce, 0.32, 0.7, -1], point(0.18), point(radius + 0.025), 0.018, 0.009, 5);
  }
}

function sword(c: Casting, dark: boolean) {
  // Local z=0 is the drive yoke. The point reaches the simulation's
  // forward support distance of 1.53 at full extension.
  c.box(gold, [0, 0, -0.12], [0.6, 0.112, 0.29]);
  c.shell(yellow, [
    [-0.28, 0, 0.198, -0.071, 0.083],
    [-0.03, 0, 0.204, -0.055, 0.092],
    [0.06, 0, 0.098, -0.048, 0.052],
  ]);
  c.box(yellow, [0, 0.042, 0.012], [0.54, 0.126, 0.117]);
  c.ring(gold, [0, 0.107, 0.018], 0.044, 0.009, 'y', 10);
  c.jewel(dark ? [0x25e3e0, 0.24, 0.43, 0.2] : red, [0, 0.112, 0.018], [0.038, 0.016, 0.031]);
  c.box(gold, [0, 0.08, -0.106], [0.391, 0.074, 0.189]);
  c.rod(yellow, [-0.212, 0.11, -0.083], [0.212, 0.11, -0.083], 0.03, 0.03, 8);
  for (const side of [-1, 1]) {
    c.place([0, 0, 0]);
    c.rod(yellow, [0.256 * side, 0.025, -0.16], [0.23 * side, 0.067, 0.108], 0.056, 0.035, 6);
    c.box(gold, [0.215 * side, 0.018, 0.065], [0.113, 0.122, 0.085]);
    c.place([0, 0, 0.118]);
    const face = (m: Coat, x: number, size: number) => {
      const p = (y: number, z: number): Vec => [
        side * (x - z * size * 0.16 - y * size * 0.24),
        y * size,
        z * size,
      ];
      c.panel(m, [p(0, 0.283), p(-0.138, -0.07), p(-0.092, -0.193), p(0.082, -0.193), p(0.158, -0.05)]);
    };
    const hull = (x: number, y: number, z: number): Vec => [side * (x - z * 0.16 - y * 0.24), y, z];
    c.panel(silver, [
      hull(0.212, 0, 0.283),
      hull(0.302, 0, 0.283),
      hull(0.302, 0.158, -0.05),
      hull(0.212, 0.158, -0.05),
    ]);
    c.panel(titanium, [
      hull(0.212, 0, 0.283),
      hull(0.302, 0, 0.283),
      hull(0.302, -0.138, -0.07),
      hull(0.212, -0.138, -0.07),
    ]);
    face(silver, 0.212, 1);
    face(graphite, 0.294, 1.07);
    face(dark ? graphite : silver, 0.307, 1);
    face(dark ? night.crown : red, 0.316, 0.73);
    c.rod(gold, [0.28 * side, 0, 0], [0.324 * side, 0, 0], 0.04, 0.034, 8);
    c.jewel([0x04aa86, 0.2, 0.41, 0.33], [0.33 * side, 0, 0], [0.021, 0.032, 0.032]);
    // White lightning slit against the crimson shield.
    c.panel(edge, [
      hull(0.32, 0.082, -0.04),
      hull(0.32, 0.087, -0.078),
      hull(0.32, -0.095, -0.022),
      hull(0.32, -0.087, 0.023),
    ]);
  }
  c.place([0, 0, 0]);
  c.shell(titanium, [
    [-0.12, 0, 0.104, -0.06, 0.019],
    [0.1, 0, 0.115, -0.048, 0.023],
    [0.175, 0, 0.09, -0.029, 0.026],
  ]);
  c.shell(edge, [
    [-0.04, 0, 0.074, -0.033, 0.034, 0.31],
    [0.095, 0, 0.108, -0.032, 0.04, 0.45],
    [0.18, 0, 0.093, -0.026, 0.038, 0.52],
    [0.847, 0, 0.087, -0.021, 0.028, 0.48],
    [1.05, 0, 0.003, -0.002, 0.005, 0.4],
  ]);
  // A spine catches a moving light, leaving silver bevels visible from above.
  c.shell(silver, [
    [0.146, 0, 0.04, 0.035, 0.057, 0.16],
    [0.633, 0, 0.03, 0.029, 0.047, 0.15],
    [0.96, 0, 0.001, 0.012, 0.02, 0.12],
  ]);
}

const day = { blue, sky, navy, white, red, yellow, crown: blue, vent: navy, nose: sky };
const night: typeof day = {
  blue: [0x121e37, 0.29, 0.34],
  crown: [0xad0a28, 0.24, 0.29],
  sky: [0x667386, 0.27, 0.32],
  vent: red,
  nose: yellow,
  navy: [0x080f1f, 0.36, 0.28],
  white: [0x435677, 0.31, 0.32],
  red: [0xeac253, 0.22, 0.51],
  yellow: [0xffb220, 0.27, 0.49],
};
function helmet(c: Casting, { crown, vent, nose, white, red }: typeof day) {
  // Raised beak with a dark undercut. White brow surrounds a swept
  // cobalt crown. The paired side markings follow the inclined cheek.
  c.shell(recess, [
    [-0.13, 0, 0.254, 0.31, 0.56],
    [0.27, 0, 0.25, 0.249, 0.569],
    [0.612, 0, 0.158, 0.286, 0.467],
    [0.8, 0, 0.019, 0.302, 0.364],
  ]);
  c.shell(white, [
    [-0.153, 0, 0.246, 0.411, 0.646, 0.87],
    [0.039, 0, 0.322, 0.356, 0.648, 0.84],
    [0.358, 0, 0.277, 0.312, 0.594, 0.84],
    [0.655, 0, 0.166, 0.309, 0.493, 0.71],
    [0.928, 0, 0.007, 0.32, 0.329],
  ]);
  c.shell(crown, [
    [-0.252, 0, 0.022, 0.593, 0.826],
    [-0.153, 0, 0.177, 0.578, 0.796],
    [0.015, 0, 0.253, 0.557, 0.765],
    [0.269, 0, 0.228, 0.527, 0.704],
    [0.493, 0, 0.156, 0.464, 0.607],
    [0.64, 0, 0.007, 0.45, 0.514],
  ]);
  c.paired(white, [
    [-0.242, 0.026, 0.019, 0.779, 0.827],
    [-0.127, 0.152, 0.029, 0.721, 0.808],
    [0.07, 0.209, 0.033, 0.639, 0.719],
    [0.275, 0.213, 0.024, 0.572, 0.667],
    [0.496, 0.148, 0.027, 0.52, 0.608],
    [0.652, 0.003, 0.016, 0.461, 0.521],
  ]);
  c.shell(nose, [
    [0.619, 0, 0.071, 0.486, 0.523],
    [0.839, 0, 0.004, 0.364, 0.389],
  ]);
  c.jewel(red, [0, 0.462, 0.74], [0.017, 0.013, 0.024]);
  // A second raked facet breaks up the broad single face of the crown.
  c.shell(crown, [
    [-0.246, 0, 0.016, 0.81, 0.836, 0.15],
    [-0.07, 0, 0.078, 0.77, 0.81, 0.12],
    [0.254, 0, 0.097, 0.695, 0.74, 0.14],
    [0.493, 0, 0.045, 0.594, 0.622, 0.12],
    [0.637, 0, 0.004, 0.506, 0.516, 0.1],
  ]);
  for (const s of [-1, 1]) {
    const patch = (m: Coat, ...points: Vec[]) =>
      c.panel(
        m,
        points.map(([x, y, z]) => [s * x, y, z]),
      );
    patch(
      recess,
      [0.329, 0.586, 0.015],
      [0.296, 0.518, 0.293],
      [0.269, 0.427, 0.43],
      [0.177, 0.338, 0.68],
      [0.276, 0.35, 0.4],
      [0.316, 0.39, 0.127],
    );
    patch(
      vent,
      [0.293, 0.558, 0.318],
      [0.278, 0.541, 0.396],
      [0.253, 0.428, 0.507],
      [0.273, 0.432, 0.426],
    );
    patch(
      vent,
      [0.271, 0.535, 0.438],
      [0.248, 0.516, 0.506],
      [0.208, 0.431, 0.614],
      [0.126, 0.383, 0.78],
      [0.224, 0.399, 0.598],
    );
    patch(
      white,
      [0.147, 0.743, 0.128],
      [0.122, 0.754, 0.102],
      [0.101, 0.732, 0.216],
      [0.141, 0.692, 0.38],
      [0.16, 0.693, 0.338],
    );
  }
}

function plumage(c: Casting, { blue, sky, navy, red, yellow }: typeof day, dark: boolean) {
  // Short transverse winglets above the axles. Keep the gap to the
  // vertical tail feathers open so the deck remains visible from above.
  c.paired(sky, [
    [-0.15, 0.436, 0.186, 0.352, 0.432],
    [-0.064, 0.443, 0.182, 0.351, 0.429],
    [0.162, 0.314, 0.067, 0.36, 0.387],
  ]);
  for (const s of [-1, 1]) {
    const decal = (m: Coat, ...points: Vec[]) =>
      c.panel(
        m,
        points.map(([x, y, z]) => [s * x, y, z]),
      );
    for (const x of [0.309, 0.39])
      decal(
        dark ? night.crown : navy,
        [x, 0.437, -0.144],
        [x + 0.05, 0.437, -0.144],
        [x + 0.017, 0.404, 0.094],
        [x - 0.027, 0.392, 0.127],
      );
    c.jewel(red, [s * 0.546, 0.43, -0.09], [0.025, 0.014, 0.026]);
    // Two independently folded feathers. The stagger leaves both gold
    // flight marks readable from the front and keeps their tips separate.
    for (let i = 0; i < 2; i++) {
      c.joint([s * (0.43 + i * 0.06), 0.426 + i * 0.057, -0.15 - i * 0.409], [4, 0, 0]);
      const point = (z: number, y: number, layer = 0): Vec => [
        s * (0.426 + 0.035 * i - z * 0.071 - (y - 0.4) * 0.172 + layer),
        y + i * 0.057,
        z - i * 0.409,
      ];
      const profile = [
        [-0.094, 0.399],
        [-0.116, 0.56],
        [-0.208, 0.69],
        [-0.619, 0.817],
        [-0.591, 0.683],
        [-0.815, 0.696],
        [-0.554, 0.461],
      ];
      const outside = profile.map(([z, y]) => point(z, y));
      const inside = profile.map(([z, y]) => point(z, y, -0.078));
      // Split at the notch so the valley in the folded edge stays open.
      for (const face of [outside, inside]) {
        c.panel(blue, [face[0], face[1], face[2], face[3], face[4]]);
        c.panel(blue, [face[0], face[4], face[5], face[6]]);
      }
      for (let j = 0; j < profile.length; j++) {
        const k = (j + 1) % profile.length;
        c.panel(j < 3 ? blue : navy, [outside[j], outside[k], inside[k], inside[j]]);
      }
      // Fold a slender highlight along the leading edge instead of leaving
      // a perfectly flat cut across the top of both fins.
      c.panel(sky, [outside[1], outside[2], point(-0.594, 0.801, 0.004), point(-0.235, 0.663, 0.004)]);
      c.rod(sky, outside[2], outside[3], 0.009, 0.003, 5);
      c.rod(navy, outside[5], outside[6], 0.012, 0.009, 5);
      c.panel(yellow, [
        point(-0.177, 0.462, 0.005),
        point(-0.236, 0.63, 0.005),
        point(-0.551, 0.748, 0.005),
        point(-0.48, 0.573, 0.005),
      ]);
      c.panel(yellow, [
        point(-0.134, 0.419, 0.006),
        point(-0.29, 0.54, 0.006),
        point(-0.578, 0.635, 0.006),
        point(-0.499, 0.533, 0.006),
      ]);
      // Negative-space barbs cut into the stepped feather insignia.
      for (const y of [0.58, 0.637]) {
        c.panel(blue, [
          point(-0.54, y + 0.054, 0.011),
          point(-0.346, y - 0.043, 0.011),
          point(-0.54, y + 0.015, 0.011),
        ]);
      }
      if (dark)
        c.panel(night.crown, [
          point(-0.202, 0.479, 0.008),
          point(-0.25, 0.612, 0.008),
          point(-0.524, 0.716, 0.008),
          point(-0.455, 0.588, 0.008),
        ]);
      c.joint();
    }
  }
}
export function eagleKit(dark = false): Kit {
  const palette = dark ? night : day;
  const { blue, navy } = palette;
  const body = new Casting(),
    front = new Casting(),
    cell = new Casting(),
    wheel = new Casting();
  const stations = [-WHEELBASE / 2, WHEELBASE / 2];
  const axles = stations.flatMap((z) => [-1, 1].map((s) => ({ x: s * 0.521, y: radius, z, r: radius })));
  body.shell(graphite, [
    [-0.875, 0, 0.233, 0.106, 0.309],
    [-0.55, 0, 0.315, 0.039, 0.373],
    [0.285, 0, 0.316, 0.032, 0.31],
    [0.445, 0, 0.235, 0.065, 0.219],
  ]);
  body.shell(blue, [
    [-0.919, 0, 0.193, 0.22, 0.452],
    [-0.645, 0, 0.297, 0.212, 0.487],
    [0.099, 0, 0.308, 0.306, 0.49],
  ]);
  for (const z of stations) body.rod(titanium, [-0.52, radius, z], [0.52, radius, z], 0.068);
  for (const s of [-1, 1]) {
    body.rod(gold, [0.239 * s, 0.32, 0.244], [0.209 * s, 0.204, 0.413], 0.045);
    body.rod(titanium, [0.275 * s, 0.363, 0.05], [0.275 * s, 0.363, -0.83], 0.024);
  }
  // Fixed normal chassis, with a detachable cross-braced deck insert.
  cell.box(recess, [0, -0.31, 0.324], [0.366, 0.092, 0.666]);
  for (const s of [-1, 1]) {
    cell.box(graphite, [0.174 * s, -0.25, 0.324], [0.025, 0.046, 0.653]);
    cell.box(titanium, [0.166 * s, -0.224, 0.324], [0.013, 0.012, 0.581]);
    for (const z of [0.051, 0.587])
      cell.rod(gold, [0.14 * s, -0.27, z], [0.14 * s, -0.239, z], 0.022, 0.02, 6);
    for (const z of [0.023, 0.315])
      cell.rod(titanium, [0.157 * s, -0.262, z], [-0.157 * s, -0.262, z + 0.285], 0.014, 0.014, 5);
  }
  cell.box(navy, [0, -0.249, 0.316], [0.137, 0.035, 0.135], [0, Math.PI / 4, 0]);
  cell.rod(titanium, [0, -0.243, 0.316], [0, -0.224, 0.316], 0.047, 0.042, 8);
  cell.rod(recess, [0, -0.224, 0.316], [0, -0.22, 0.316], 0.026, 0.025, 6);
  body.box(navy, [0, 0.32, -0.92], [0.272, 0.099, 0.021]);
  for (const x of [-0.09, -0.045, 0, 0.045, 0.09])
    body.box(titanium, [x, 0.32, -0.939], [0.018, 0.065, 0.018]);
  body.rod([0x206377, 0.31, 0.6], [-0.293, 0.156, -0.89], [0.293, 0.156, -0.89], 0.049, 0.049, 8);
  body.place([0, 0.101, -0.11], [1.18, 0.965, 0.99]);
  helmet(body, palette);
  body.place([0, 0, 0]);
  // Swept roots tie the rear feathers into the deck, leaving daylight
  // between the leading winglets and the drums.
  body.paired(navy, [
    [-1.124, 0.442, 0.006, 0.562, 0.61],
    [-0.652, 0.342, 0.116, 0.305, 0.56],
    [-0.17, 0.36, 0.114, 0.321, 0.473],
    [0.272, 0.32, 0.061, 0.33, 0.423],
  ]);
  body.paired(blue, [
    [-1.224, 0.462, 0.007, 0.645, 0.668],
    [-0.73, 0.402, 0.095, 0.401, 0.585],
    [-0.319, 0.381, 0.092, 0.398, 0.54],
    [0.12, 0.327, 0.064, 0.39, 0.448],
  ]);
  body.paired(palette.white, [
    [-0.242, 0.403, 0.017, 0.45, 0.587],
    [0.012, 0.39, 0.052, 0.426, 0.581],
    [0.312, 0.322, 0.046, 0.39, 0.494],
    [0.52, 0.239, 0.009, 0.408, 0.427],
  ]);
  plumage(body, palette, dark);
  if (dark) {
    body.paired(navy, [
      [-1.147, 0.5, 0.008, 0.454, 0.5],
      [-0.74, 0.421, 0.112, 0.392, 0.474],
      [-0.19, 0.384, 0.085, 0.383, 0.422],
    ]);
  }
  sword(front, dark);
  wheel.place([0, 0, 0], [1.115, 1, 1]);
  drums(wheel, dark);
  return { body, front, cell, wheel, axles, frontPivot: [0, 0.194, 0.48] };
}
