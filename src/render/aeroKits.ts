// Original aero kits. +Z runs along the nose, with the front carriage in
// pivot space. Thin markings and cut lines batch into each fixed shell.
import { Casting, type Coat, type Vec, graphite, steel, titanium, ivory, gold } from './gearGeometry.ts';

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
  const trim = phantom ? steel : brassEdge;
  if (phantom) {
    front.paired(steel, [
      [-0.18, 0.281, 0.16, -0.08, 0.117],
      [0.143, 0.298, 0.15, -0.097, 0.074],
      [0.507, 0.267, 0.064, -0.052, 0.035],
    ]);
    front.paired(violet, [
      [0.119, 0.268, 0.123, -0.046, 0.118],
      [0.361, 0.318, 0.079, -0.056, 0.089],
      [0.741, 0.352, 0.021, -0.038, -0.01],
    ]);
    front.paired(lavender, [
      [0.256, 0.364, 0.031, 0.044, 0.102],
      [0.341, 0.329, 0.069, 0.056, 0.093],
      [0.708, 0.352, 0.011, -0.028, -0.002],
    ]);
  }
  const radialScale = phantom ? 0.56 : 0.76;
  front.place([0, 0, 0], [radialScale, radialScale, 1]);
  front.rod(graphite, [0, 0, -0.32], [0, 0, 0.107], 0.143, 0.184, 14);
  front.rod(steel, [0, 0, 0.075], [0, 0, 0.118], 0.193, 0.196, 16);
  front.rod(carbon, [0, 0, 0.119], [0, 0, 0.21], 0.189, 0.16, 16);
  front.ring(trim, [0, 0, 0.153], 0.182, 0.012, 'z', 16);
  // Two helical lands with a bevel on the leading cutting edge. The
  // recess between the lands exposes the spinning gunmetal core.
  front.joint([0, 0, 0.17], [0, 0, 1]);
  // The moving chuck catches the light independently of the coloured lands.
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4;
    front.box(
      i % 2 ? graphite : steel,
      [0.167 * Math.cos(a), 0.167 * Math.sin(a), 0.213],
      [0.027, 0.069, 0.066],
      [0, 0, a],
    );
  }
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
  front.place([0, 0, 0]);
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

// Recessed, raked intake louvers on the broad delta shoulders. The grooves
// are part of the shell batch, so they remain visible at grazing angles.
function intakes(body: Casting, phantom: boolean) {
  for (const s of [-1, 1]) {
    const x = phantom ? 0.399 : 0.383;
    const z = phantom ? -0.644 : -0.366;
    const y = phantom ? 0.774 : 0.713;
    const skew = phantom ? 0.43 : 0.115;
    body.box(carbon, [s * x, y, z], [0.133, 0.048, 0.309], [skew, 0, 0]);
    for (let i = -1; i <= 1; i++) {
      const t = i * 0.081;
      body.box(
        phantom ? lavender : violet,
        [s * x, y + 0.03 - t * Math.sin(skew), z + t * Math.cos(skew)],
        [0.152, 0.024, 0.048],
        [skew + 0.33, 0, 0],
      );
    }
  }
}

function shooting(body: Casting, front: Casting, phantom: boolean) {
  const main = phantom ? midnight : violet;
  body.shell(carbon, [
    [-0.894, 0, 0.274, 0.403, 0.679],
    [-0.28, 0, 0.325, 0.36, 0.706],
    [0.075, 0, 0.328, 0.34, 0.634],
    [0.642, 0, 0.174, 0.293, 0.527],
    [0.751, 0, 0.096, 0.377, 0.469],
  ]);
  body.shell(main, [
    [-1.036, 0, 0.231, 0.465, 0.692],
    [-0.34, 0, 0.286, 0.515, 0.783],
    [0.034, 0, 0.305, 0.425, 0.754],
    [0.477, 0, 0.198, 0.4, 0.628],
    [0.792, 0, 0.05, 0.4, 0.46],
  ]);
  if (phantom) {
    // Low delta fuselage and canards around the twin booster nacelles.
    body.paired(lavender, [
      [-0.982, 0.334, 0.061, 0.525, 0.714],
      [-0.524, 0.397, 0.156, 0.391, 0.755],
      [-0.136, 0.349, 0.134, 0.404, 0.594],
      [0.443, 0.269, 0.118, 0.389, 0.507],
    ]);
    body.paired(midnight, [
      [-1.026, 0.44, 0.049, 0.607, 0.711],
      [-0.772, 0.423, 0.117, 0.56, 0.846],
      [-0.219, 0.364, 0.101, 0.445, 0.672],
      [0.216, 0.246, 0.094, 0.419, 0.548],
    ]);
    body.paired(ivory, [
      [-0.624, 0.373, 0.048, 0.562, 0.663],
      [-0.283, 0.448, 0.136, 0.455, 0.643],
      [0.388, 0.412, 0.121, 0.384, 0.535],
      [0.643, 0.276, 0.056, 0.347, 0.444],
    ]);
    body.paired(lavender, [
      [-0.96, 0.793, 0.009, 0.649, 0.697],
      [-0.723, 0.564, 0.198, 0.57, 0.716],
      [-0.492, 0.437, 0.135, 0.51, 0.682],
    ]);
    body.paired(ice, [
      [-0.944, 0.788, 0.009, 0.68, 0.702],
      [-0.724, 0.591, 0.034, 0.69, 0.723],
      [-0.503, 0.431, 0.019, 0.651, 0.687],
    ]);
    body.shell(lavender, [
      [-0.667, 0, 0.186, 0.683, 0.771],
      [-0.274, 0, 0.243, 0.597, 0.879],
      [0.035, 0, 0.214, 0.63, 0.771],
      [0.53, 0, 0.094, 0.531, 0.604],
    ]);
    body.shell(glass, [
      [-0.54, 0, 0.097, 0.761, 0.843],
      [-0.28, 0, 0.147, 0.719, 0.905],
      [0.047, 0, 0.116, 0.656, 0.817],
      [0.189, 0, 0.042, 0.622, 0.723],
    ]);
    body.paired(ivory, [
      [-0.372, 0.167, 0.031, 0.792, 0.875],
      [-0.122, 0.164, 0.047, 0.726, 0.861],
      [0.111, 0.119, 0.026, 0.655, 0.773],
    ]);
    const berry: Coat = [0xac134a, 0.26, 0.32];
    body.paired(berry, [
      [-0.153, 0.319, 0.018, 0.627, 0.866],
      [0.127, 0.212, 0.088, 0.503, 0.744],
      [0.469, 0.121, 0.056, 0.478, 0.574],
    ]);
    body.shell(amber, [
      [-0.041, 0, 0.024, 0.705, 0.822],
      [0.223, 0, 0.168, 0.582, 0.764],
      [0.494, 0, 0.059, 0.533, 0.626],
      [0.617, 0, 0.009, 0.492, 0.569],
    ]);
    body.shell(optic, [
      [0.514, 0, 0.026, 0.502, 0.621],
      [0.601, 0, 0.071, 0.459, 0.567],
      [0.83, 0, 0.011, 0.424, 0.472],
    ]);
    // Thin frost-blue speed flash over the ivory pods, continuing onto
    // the violet tails. Bordered panels preserve contrast under bright lights.
    body.paired(midnight, [
      [-0.318, 0.506, 0.013, 0.528, 0.627],
      [-0.115, 0.548, 0.036, 0.479, 0.607],
      [0.382, 0.516, 0.019, 0.427, 0.489],
      [0.531, 0.409, 0.004, 0.406, 0.428],
    ]);
    trim(body, ice, [
      [-0.277, 0.477, 0.647, 0.006],
      [-0.202, 0.455, 0.635, 0.044],
      [0.373, 0.397, 0.542, 0.015],
      [0.563, 0.32, 0.477, 0.003],
    ]);
    for (const s of [-1, 1]) exhaust(body, s);
  } else {
    // Rounded blue canopy, red lower sill and a tall, single pedestal
    // stabilizer. The crossbar sits aft of the sliding battery's full travel.
    body.paired(scarlet, [
      [-0.839, 0.399, 0.113, 0.395, 0.492],
      [-0.248, 0.38, 0.176, 0.371, 0.527],
      [0.313, 0.372, 0.162, 0.384, 0.504],
      [0.671, 0.254, 0.083, 0.288, 0.397],
    ]);
    body.paired(violet, [
      [-1.091, 0.352, 0.121, 0.418, 0.684],
      [-0.783, 0.405, 0.165, 0.416, 0.748, 0.72],
      [-0.339, 0.346, 0.177, 0.417, 0.734],
      [0.135, 0.353, 0.127, 0.418, 0.61],
      [0.631, 0.267, 0.049, 0.387, 0.492],
    ]);
    body.paired(amber, [
      [-1.012, 0.422, 0.016, 0.599, 0.679],
      [-0.78, 0.469, 0.052, 0.642, 0.755],
      [-0.643, 0.419, 0.086, 0.535, 0.75],
      [-0.539, 0.457, 0.012, 0.569, 0.734],
    ]);
    // Bordered spear graphics wrap around the raised shoulders. A dark
    // lip between the sill and cowl makes the two cast pieces legible.
    body.paired(midnight, [
      [-1.05, 0.445, 0.032, 0.454, 0.592],
      [-0.759, 0.535, 0.049, 0.445, 0.624],
      [-0.34, 0.494, 0.05, 0.474, 0.631],
      [0.177, 0.436, 0.039, 0.438, 0.566],
      [0.548, 0.313, 0.017, 0.383, 0.465],
    ]);
    body.paired(amber, [
      [-1.025, 0.46, 0.013, 0.538, 0.586],
      [-0.756, 0.539, 0.048, 0.493, 0.626],
      [-0.521, 0.532, 0.034, 0.536, 0.654],
      [-0.343, 0.505, 0.034, 0.548, 0.596],
      [0.183, 0.447, 0.017, 0.49, 0.529],
      [0.507, 0.326, 0.003, 0.442, 0.458],
    ]);
    for (const s of [-1, 1]) {
      // Chamfered collars seat the silver side pods in the red valance.
      body.rod(graphite, [s * 0.228, 0.279, 0.479], [s * 0.257, 0.262, 0.741], 0.098, 0.087, 12);
      body.rod(gold, [s * 0.257, 0.262, 0.737], [s * 0.259, 0.256, 0.782], 0.09, 0.078, 12);
      body.rod(steel, [s * 0.258, 0.257, 0.777], [s * 0.259, 0.253, 0.87], 0.068, 0.061, 12);
      body.rod(titanium, [s * 0.259, 0.253, 0.87], [s * 0.264, 0.244, 1.053], 0.085, 0.003, 8);
      // Raised nose slots. Previous louvers were buried inside the fender.
      for (let i = 0; i < 4; i++) {
        body.box(
          carbon,
          [s * (0.351 - i * 0.016), 0.602 - i * 0.018, 0.189 + i * 0.073],
          [0.132 - i * 0.011, 0.024, 0.03],
          [0.24, s * 0.23, 0],
        );
      }
      body.rod(graphite, [s * 0.354, 0.524, -0.862], [s * 0.354, 0.538, -1.117], 0.103, 0.098, 12);
      body.rod(steel, [s * 0.354, 0.538, -1.114], [s * 0.354, 0.538, -1.172], 0.102, 0.083, 12);
      body.rod(carbon, [s * 0.354, 0.538, -1.172], [s * 0.354, 0.538, -1.18], 0.068, 0.065, 12);
    }
    body.shell(glass, [
      [-0.303, 0, 0.164, 0.676, 0.799],
      [-0.134, 0, 0.245, 0.63, 0.871],
      [0.093, 0, 0.243, 0.577, 0.826],
      [0.323, 0, 0.186, 0.504, 0.736],
      [0.539, 0, 0.091, 0.452, 0.59],
    ]);
    trim(body, ice, [
      [-0.239, 0.072, 0.83, 0.004],
      [-0.134, 0.076, 0.876, 0.023],
      [0.093, 0.095, 0.831, 0.012],
      [0.287, 0.071, 0.756, 0.004],
    ]);
    body.paired(scarlet, [
      [-0.456, 0.181, 0.017, 0.729, 0.793],
      [-0.112, 0.239, 0.042, 0.672, 0.837],
      [0.289, 0.193, 0.042, 0.557, 0.711],
      [0.577, 0.107, 0.032, 0.446, 0.576],
    ]);
    body.paired(amber, [
      [0.228, 0.228, 0.011, 0.546, 0.627],
      [0.443, 0.181, 0.065, 0.434, 0.591],
      [0.706, 0.069, 0.008, 0.431, 0.491],
    ]);
    body.shell(steel, [
      [-1.13, 0, 0.066, 0.48, 0.978],
      [-1.03, 0, 0.077, 0.494, 1.018],
      [-0.918, 0, 0.042, 0.56, 0.661],
    ]);
    body.rod(graphite, [-0.297, 0.935, -1.063], [0.297, 0.935, -1.063], 0.046, 0.046, 10);
    body.joint([0, 0.935, -1.063], [3, 0, 0]);
    body.shell(midnight, [
      [-1.249, 0, 0.548, 0.954, 1.039, 0.94],
      [-1.036, 0, 0.548, 0.917, 1.002, 0.94],
      [-0.898, 0, 0.428, 0.91, 0.941, 0.91],
    ]);
    trim(body, amber, [
      [-1.228, 0.349, 1.04, 0.081],
      [-1.041, 0.218, 1.008, 0.154],
      [-0.932, 0.176, 0.962, 0.043],
    ]);
    body.paired(lavender, [
      [-1.257, 0.536, 0.014, 0.936, 1.058],
      [-1.034, 0.536, 0.024, 0.884, 1.043],
      [-0.876, 0.429, 0.01, 0.896, 0.938],
    ]);
    trim(body, ivory, [
      [-1.239, 0.459, 1.042, 0.016],
      [-1.036, 0.425, 1.006, 0.021],
      [-0.936, 0.311, 0.962, 0.005],
    ]);
    body.joint();
  }
  intakes(body, phantom);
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
    // Expose the pushrods and upper wishbones in the open nose.
    for (const offset of [-0.137, 0.137]) {
      body.rod(carbon, [s * 0.11, 0.396, 0.39 + offset], [s * 0.443, 0.252, 0.348], 0.022, 0.024, 8);
    }
    body.rod(steel, [s * 0.124, 0.474, 0.352], [s * 0.428, 0.277, 0.348], 0.026, 0.021, 8);
    body.rod(amber, [s * 0.148, 0.455, 0.352], [s * 0.241, 0.402, 0.35], 0.041, 0.041, 8);
    body.rod(graphite, [s * 0.155, 0.591, 0.115], [s * 0.28, 0.66, 0.121], 0.017, 0.016, 7);
    body.box(scarlet, [s * 0.298, 0.676, 0.12], [0.116, 0.059, 0.051], [0, -0.32 * s, 0]);
    body.box(steel, [s * 0.3, 0.677, 0.099], [0.092, 0.046, 0.011], [0, -0.32 * s, 0]);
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
