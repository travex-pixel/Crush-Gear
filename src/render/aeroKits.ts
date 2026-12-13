// Original aero kits. +Z runs along the nose, with the front carriage in
// pivot space. Thin markings and cut lines batch into each fixed shell.
import {
  Casting,
  type Coat,
  type Section,
  type Vec,
  graphite,
  steel,
  titanium,
  ivory,
  gold,
} from './gearGeometry.ts';

const carbon: Coat = [0x121826, 0.47, 0.43];
const violet: Coat = [0x6127bb, 0.27, 0.32];
const lavender: Coat = [0x9751db, 0.28, 0.31];
const midnight: Coat = [0x372086, 0.29, 0.32];
const scarlet: Coat = [0xe52019, 0.29, 0.27];
const vermilion: Coat = [0xff4a24, 0.25, 0.29];
const amber: Coat = [0xffc73d, 0.28, 0.5, 0.06];
const ice: Coat = [0x80deff, 0.19, 0.4, 0.15];
const optic: Coat = [0x10cadf, 0.14, 0.42, 0.32];
const glass: Coat = [0x142d52, 0.13, 0.59];

// Paired trim following the varying camber and sweep of a fairing.
// Each row is longitudinal position, offset from centre, roof height, half-width.
function trim(c: Casting, coat: Coat, path: [number, number, number, number][]) {
  for (const sign of [-1, 1]) {
    let prev: Vec[] = [];
    for (const [z, x, y, w] of path) {
      const left: Vec = [sign * (x - w), y, z],
        right: Vec = [sign * (x + w), y, z];
      if (prev.length) c.panel(coat, [prev[0], prev[1], right, left]);
      prev = [left, right];
    }
  }
}

function tornado(front: Casting, phantom: boolean) {
  const trim = phantom ? brassEdge : ice;
  front.rod(graphite, [0, 0, -0.32], [0, 0, 0.107], 0.143, 0.184, 14);
  front.rod(steel, [0, 0, 0.075], [0, 0, 0.118], 0.193, 0.196, 16);
  front.rod(carbon, [0, 0, 0.119], [0, 0, 0.21], 0.189, 0.16, 16);
  front.ring(trim, [0, 0, 0.153], 0.182, 0.012, 'z', 16);
  // Two helical lands with a bevel on the leading cutting edge. The
  // recess between the lands exposes the spinning gunmetal core.
  front.joint([0, 0, 0.17], [0, 0, 1]);
  front.rod(phantom ? graphite : titanium, [0, 0, 0.17], [0, 0, 0.98], 0.142, 0.004, 16);
  for (let arm = 0; arm < 2; arm++) {
    const point = (t: number, offset: number, height: number): Vec => {
      const a = Math.PI * (arm + t * 3.4) + offset;
      const r = (1 - t) * height + 0.006;
      return [r * Math.cos(a), r * Math.sin(a), 0.18 + 0.785 * t];
    };
    const section = (u: number) => [
      point(u, -1, 0.132),
      point(u, -0.08, 0.198),
      point(u, 0.24, 0.201),
      point(u, 0.62, 0.133),
    ];
    let start = section(0);
    front.panel(titanium, start);
    for (let i = 1; i <= 32; i++) {
      const end = section(i / 32);
      for (let j = 0; j < 3; j++) {
        front.panel(j === 1 ? trim : j === 2 ? graphite : steel, [
          start[j],
          end[j],
          end[j + 1],
          start[j + 1],
        ]);
      }
      start = end;
    }
  }
  front.joint();
}

const brassEdge: Coat = [0xffdb72, 0.23, 0.63];
function exhaust(c: Casting, side: number) {
  const x = side * 0.329;
  const bore = (coat: Coat, z: number, end: number, r: number, r2 = r) =>
    c.rod(coat, [x, 0.559, z], [x, 0.559, end], r, r2, 16);
  bore(graphite, -0.53, -0.93, 0.158, 0.174);
  bore(titanium, -0.89, -1.068, 0.176, 0.151);
  bore(gold, -1.05, -1.106, 0.158, 0.173);
  bore(steel, -1.106, -1.166, 0.172, 0.158);
  bore(carbon, -1.167, -1.176, 0.14);
  c.ring(ice, [x, 0.559, -1.18], 0.115, 0.009, 'z', 18);
  c.joint([x, 0.559, -1.18], [0, 0, side * 1.4]);
  for (let i = 0; i < 7; i++) {
    const a = (2 * Math.PI * i) / 7;
    c.box(
      titanium,
      [x + 0.066 * Math.cos(a), 0.559 + 0.066 * Math.sin(a), -1.184],
      [0.089, 0.029, 0.016],
      [0, 0, a + 0.47],
    );
  }
  bore(amber, -1.178, -1.204, 0.041, 0.023);
  c.joint();
}

function shooting(body: Casting, front: Casting, phantom: boolean) {
  const main = phantom ? midnight : violet;
  const edge = phantom ? amber : ice;
  body.shell(carbon, [
    [-0.774, 0, 0.237, 0.565, 0.62],
    [-0.28, 0, 0.325, 0.56, 0.706],
    [0.075, 0, 0.328, 0.34, 0.634],
    [0.642, 0, 0.174, 0.293, 0.527],
    [0.751, 0, 0.096, 0.377, 0.469],
  ]);
  body.shell(main, [
    [-0.845, 0, 0.093, 0.579, 0.64],
    [-0.34, 0, 0.286, 0.588, 0.783],
    [0.034, 0, 0.305, 0.425, 0.754],
    [0.477, 0, 0.198, 0.4, 0.628],
    [0.792, 0, 0.05, 0.4, 0.46],
  ]);
  body.paired(steel, [
    [0.041, 0.282, 0.048, 0.458, 0.562],
    [0.393, 0.209, 0.061, 0.403, 0.523],
    [0.772, 0.112, 0.029, 0.349, 0.458],
  ]);
  // Glazed central capsule with double edge seals and a swept spear of enamel.
  body.shell(glass, [
    [-0.54, 0, 0.071, 0.71, 0.739],
    [-0.12, 0, 0.212, 0.685, 0.839],
    [0.113, 0, 0.167, 0.662, 0.815],
    [0.461, 0, 0.064, 0.602, 0.665],
  ]);
  body.shell(main, [
    [-0.972, 0, 0.011, 0.729, 0.751],
    [-0.445, 0, 0.104, 0.716, 0.846],
    [-0.211, 0, 0.059, 0.792, 0.875],
    [0.152, 0, 0.019, 0.776, 0.818],
  ]);
  body.shell(edge, [
    [0.16, 0, 0.009, 0.798, 0.816],
    [0.395, 0, 0.071, 0.668, 0.702],
    [0.693, 0, 0.037, 0.464, 0.528],
    [0.821, 0, 0.002, 0.403, 0.431],
  ]);
  body.shell(carbon, [
    [0.327, 0, 0.013, 0.717, 0.742],
    [0.424, 0, 0.026, 0.676, 0.69],
    [0.716, 0, 0.004, 0.469, 0.527],
  ]);
  body.paired(main, [
    [-0.56, 0.198, 0.075, 0.612, 0.726],
    [-0.119, 0.233, 0.094, 0.543, 0.787],
    [0.162, 0.208, 0.082, 0.506, 0.748],
    [0.44, 0.127, 0.052, 0.537, 0.657],
    [0.706, 0.062, 0.023, 0.435, 0.516],
  ]);
  trim(body, edge, [
    [-0.411, 0.213, 0.756, 0.002],
    [-0.119, 0.23, 0.791, 0.038],
    [0.162, 0.208, 0.752, 0.019],
    [0.44, 0.127, 0.66, 0.004],
  ]);
  body.paired(optic, [
    [0.087, 0.287, 0.012, 0.599, 0.657],
    [0.286, 0.246, 0.034, 0.537, 0.643],
    [0.575, 0.162, 0.015, 0.465, 0.545],
  ]);
  // Mirage uses an uninterrupted delta. Phantom replaces its trailing
  // edges with paired jet cowlings and upright swept stabilisers.
  const wing: Section[] = phantom
    ? [
        [-1.154, 0.686, 0.012, 0.671, 0.734],
        [-0.808, 0.478, 0.209, 0.482, 0.698, 0.86],
        [-0.366, 0.432, 0.182, 0.423, 0.637, 0.78],
        [0.108, 0.354, 0.111, 0.439, 0.59],
        [0.486, 0.26, 0.029, 0.413, 0.503],
      ]
    : [
        [-1.172, 0.687, 0.008, 0.692, 0.742],
        [-0.704, 0.477, 0.233, 0.462, 0.708, 0.84],
        [-0.34, 0.434, 0.168, 0.419, 0.653, 0.82],
        [0.072, 0.356, 0.122, 0.429, 0.57],
        [0.581, 0.214, 0.026, 0.381, 0.496],
      ];
  body.paired(main, wing);
  const markings = wing.map(([z, x, w, , roof], i): [number, number, number, number] => [
    z,
    x + (i === 1 ? 0.079 : 0),
    roof + 0.004,
    w * 0.28,
  ]);
  trim(body, edge, markings);
  trim(
    body,
    ivory,
    markings.map(([z, x, y, w]) => [z, x - w * 1.23, y + 0.001, w * 0.12]),
  );
  for (const s of [-1, 1]) {
    // Recessed intake mouth at the wing roots.
    body.rod(titanium, [s * 0.425, 0.51, -0.198], [s * 0.436, 0.506, 0.101], 0.089, 0.078);
    body.rod(carbon, [s * 0.436, 0.506, 0.102], [s * 0.436, 0.506, 0.113], 0.058, 0.061);
    for (let i = -1; i <= 1; i++)
      body.box(steel, [s * 0.436, 0.506 + i * 0.025, 0.117], [0.094, 0.006, 0.009]);
    if (phantom) exhaust(body, s);
  }
  if (phantom) {
    body.paired(violet, [
      [-1.084, 0.312, 0.152, 0.64, 0.716],
      [-0.739, 0.331, 0.197, 0.51, 0.757],
      [-0.291, 0.303, 0.124, 0.533, 0.729],
      [0.008, 0.282, 0.018, 0.566, 0.659],
    ]);
    body.paired(midnight, [
      [-1.188, 0.482, 0.012, 0.814, 0.954],
      [-0.893, 0.417, 0.042, 0.66, 0.901],
      [-0.433, 0.356, 0.069, 0.65, 0.751],
    ]);
    body.paired(amber, [
      [-1.193, 0.482, 0.015, 0.916, 0.957],
      [-0.894, 0.417, 0.044, 0.85, 0.911],
      [-0.517, 0.365, 0.027, 0.736, 0.783],
    ]);
    trim(body, ivory, [
      [-1.052, 0.296, 0.724, 0.036],
      [-0.739, 0.292, 0.761, 0.047],
      [-0.291, 0.303, 0.733, 0.003],
    ]);
  } else {
    body.paired(lavender, [
      [-1.043, 0.255, 0.02, 0.762, 0.825],
      [-0.582, 0.24, 0.101, 0.582, 0.812],
      [-0.092, 0.269, 0.048, 0.587, 0.712],
    ]);
    trim(body, ice, [
      [-1.04, 0.255, 0.828, 0.006],
      [-0.582, 0.24, 0.815, 0.037],
      [-0.154, 0.265, 0.731, 0.003],
    ]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        body.box(
          carbon,
          [s * 0.39, 0.72 - i * 0.011, -0.723 + i * 0.071],
          [0.12, 0.014, 0.032],
          [0.15, s * 0.27, 0],
        );
      }
    }
  }
  tornado(front, phantom);
}

function formula(body: Casting, front: Casting) {
  // A narrow spine exposes the wheels between the front suspension and
  // the radiators. The cockpit sits behind a long, white speed stripe.
  body.shell(scarlet, [
    [-0.97, 0, 0.117, 0.428, 0.635],
    [-0.696, 0, 0.208, 0.462, 0.751],
    [-0.12, 0, 0.318, 0.355, 0.699],
    [0.242, 0, 0.195, 0.358, 0.629],
    [0.557, 0, 0.127, 0.312, 0.499],
    [0.802, 0, 0.084, 0.26, 0.419],
  ]);
  body.shell(ivory, [
    [-0.617, 0, 0.14, 0.643, 0.776],
    [-0.206, 0, 0.231, 0.619, 0.735],
    [0.171, 0, 0.162, 0.574, 0.687],
    [0.431, 0, 0.049, 0.536, 0.56],
  ]);
  body.shell(glass, [
    [-0.371, 0, 0.084, 0.677, 0.796],
    [-0.194, 0, 0.167, 0.639, 0.841],
    [0.082, 0, 0.141, 0.631, 0.732],
    [0.234, 0, 0.079, 0.581, 0.681],
  ]);
  body.shell(vermilion, [
    [-0.904, 0, 0.04, 0.564, 0.699],
    [-0.474, 0, 0.107, 0.656, 0.868],
    [-0.321, 0, 0.098, 0.74, 0.892],
  ]);
  body.rod(carbon, [0, 0.815, -0.322], [0, 0.815, -0.315], 0.066, 0.066, 10);
  body.paired(scarlet, [
    [-0.865, 0.281, 0.054, 0.42, 0.512],
    [-0.395, 0.413, 0.126, 0.408, 0.565],
    [-0.112, 0.407, 0.164, 0.403, 0.621, 0.77],
    [0.138, 0.369, 0.111, 0.401, 0.592, 0.8],
  ]);
  trim(body, ivory, [
    [-0.855, 0.281, 0.518, 0.005],
    [-0.395, 0.413, 0.569, 0.042],
    [-0.112, 0.407, 0.625, 0.071],
    [0.137, 0.369, 0.596, 0.072],
  ]);
  for (const s of [-1, 1]) {
    body.box(carbon, [s * 0.376, 0.498, 0.143], [0.162, 0.107, 0.019]);
    for (let i = -1; i <= 1; i++)
      body.box(titanium, [s * 0.376 + i * 0.035, 0.495, 0.156], [0.008, 0.084, 0.008]);
    body.rod(graphite, [s * 0.17, 0.437, -0.565], [s * 0.288, 0.763, -1.055], 0.032, 0.046, 8);
    body.rod(steel, [s * 0.299, 0.484, -0.399], [s * 0.24, 0.5, -0.925], 0.061, 0.068);
    body.rod(carbon, [s * 0.24, 0.5, -0.925], [s * 0.229, 0.5, -1.015], 0.056, 0.067);
    // Diagonal radiator vanes cross the stripe.
    for (let i = 0; i < 3; i++)
      body.box(
        graphite,
        [s * 0.408, 0.615 - i * 0.011, -0.16 - i * 0.055],
        [0.124, 0.019, 0.024],
        [-0.2, s * 0.29, 0],
      );
  }
  body.shell(ivory, [
    [0.204, 0, 0.069, 0.58, 0.674],
    [0.557, 0, 0.053, 0.46, 0.51],
    [0.806, 0, 0.043, 0.372, 0.427],
  ]);
  body.jewel(amber, [0, 0.531, 0.538], [0.049, 0.019, 0.066]);
  // Two parallel wing elements follow the VT servo as a single assembly.
  body.joint([0, 0.755, -1], [3, 0, 0]);
  body.shell(ivory, [
    [-1.171, 0, 0.636, 0.778, 0.815, 0.98],
    [-0.914, 0, 0.625, 0.703, 0.761, 0.98],
  ]);
  body.shell(scarlet, [
    [-1.202, 0, 0.629, 0.844, 0.873, 0.98],
    [-1.083, 0, 0.629, 0.817, 0.842, 0.98],
  ]);
  body.paired(scarlet, [
    [-1.206, 0.634, 0.033, 0.635, 0.898],
    [-0.946, 0.631, 0.027, 0.626, 0.846],
    [-0.831, 0.62, 0.02, 0.698, 0.732],
  ]);
  trim(body, scarlet, [
    [-1.15, 0.32, 0.816, 0.074],
    [-0.94, 0.23, 0.772, 0.02],
  ]);
  body.joint();
  front.shell(vermilion, [
    [-0.293, 0, 0.146, 0.041, 0.245],
    [0.227, 0, 0.11, 0.035, 0.179],
    [0.719, 0, 0.087, -0.071, 0.018],
    [0.88, 0, 0.052, -0.104, -0.051],
  ]);
  front.shell(ivory, [
    [0.193, 0, 0.042, 0.142, 0.201],
    [0.715, 0, 0.027, -0.021, 0.027],
    [0.867, 0, 0.012, -0.069, -0.039],
  ]);
  front.paired(carbon, [
    [-0.149, 0.132, 0.042, 0.034, 0.113],
    [0.223, 0.337, 0.028, -0.049, 0.021],
    [0.475, 0.56, 0.031, -0.103, -0.051],
  ]);
  front.shell(carbon, [
    [0.362, 0, 0.614, -0.142, -0.094, 0.96],
    [0.714, 0, 0.663, -0.158, -0.118, 0.98],
  ]);
  front.paired(ivory, [
    [0.386, 0.327, 0.256, -0.091, -0.026, 0.96],
    [0.581, 0.354, 0.286, -0.131, -0.092, 0.96],
    [0.713, 0.368, 0.285, -0.143, -0.114, 0.96],
  ]);
  front.paired(scarlet, [
    [0.348, 0.628, 0.039, -0.14, -0.045],
    [0.495, 0.649, 0.034, -0.147, 0.025],
    [0.786, 0.663, 0.029, -0.148, -0.089],
  ]);
  trim(front, scarlet, [
    [0.394, 0.392, -0.023, 0.048],
    [0.579, 0.479, -0.085, 0.054],
    [0.701, 0.532, -0.108, 0.057],
  ]);
}

export function aeroKit(body: Casting, front: Casting, id: string): void {
  if (id === 'mach') formula(body, front);
  else shooting(body, front, id === 'phantom');
}
