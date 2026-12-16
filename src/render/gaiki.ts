// The supplied painted Gaiki has a gold nose and smoke-chrome drums.
// Use that finish with the stepped helmet and cheek pattern of the boxed toy.
import { Casting, graphite, titanium, steel, gold, type Coat, type Vec } from './gearGeometry.ts';

const armour: Coat = [0xf2a727, 0.29, 0.35];
const gilt: Coat = [0xffc142, 0.275, 0.62, 0.065];
const bevel: Coat = [0xffda76, 0.27, 0.48, 0.035];
const bronze: Coat = [0xab5614, 0.38, 0.59];
const black: Coat = [0x0b0e17, 0.25, 0.42];
const smoke: Coat = [0x363340, 0.28, 0.69];
const chrome: Coat = [0xebeff8, 0.26, 0.63];
const red: Coat = [0xcd0c26, 0.2, 0.45, 0.06];
const ruby: Coat = [0xf82737, 0.21, 0.4, 0.1];

function face(c: Casting) {
  // Lamellar mask. Each band follows the same contracting transverse sections.
  c.shell(black, [
    [-0.155, 0, 0.322, 0.412, 0.731],
    [0.081, 0, 0.399, 0.36, 0.759],
    [0.403, 0, 0.316, 0.312, 0.664],
    [0.684, 0, 0.171, 0.291, 0.517],
    [0.809, 0, 0.083, 0.3, 0.385],
  ]);
  c.shell(armour, [
    [-0.183, 0, 0.266, 0.679, 0.773],
    [0.045, 0, 0.37, 0.676, 0.825],
    [0.39, 0, 0.291, 0.564, 0.745],
    [0.69, 0, 0.152, 0.431, 0.578],
    [0.869, 0, 0.046, 0.331, 0.403],
  ]);
  c.shell(black, [
    [-0.11, 0, 0.166, 0.804, 0.832],
    [0.058, 0, 0.192, 0.811, 0.842],
    [0.394, 0, 0.138, 0.713, 0.751],
    [0.607, 0, 0.012, 0.621, 0.639],
  ]);
  c.shell(gilt, [
    [-0.064, 0, 0.033, 0.83, 0.847],
    [0.18, 0, 0.048, 0.783, 0.82],
    [0.393, 0, 0.017, 0.738, 0.755],
  ]);
  // Faceted silver diadem edged in gold.
  c.shell(gilt, [
    [0.27, 0, 0.186, 0.68, 0.784],
    [0.384, 0, 0.263, 0.594, 0.776],
    [0.651, 0, 0.159, 0.463, 0.636],
    [0.743, 0, 0.048, 0.451, 0.522],
  ]);
  c.shell(steel, [
    [0.298, 0, 0.184, 0.675, 0.789],
    [0.394, 0, 0.25, 0.61, 0.781],
    [0.609, 0, 0.17, 0.498, 0.667],
    [0.729, 0, 0.039, 0.477, 0.528],
  ]);
  // Dark inset splits the silver band into two facets, continuing the mask's V.
  c.shell(black, [
    [0.269, 0, 0.123, 0.775, 0.809, 0.84],
    [0.388, 0, 0.101, 0.762, 0.8, 0.85],
    [0.576, 0, 0.006, 0.682, 0.697],
  ]);
  c.paired(bevel, [
    [0.303, 0.111, 0.009, 0.791, 0.813],
    [0.39, 0.088, 0.007, 0.786, 0.805],
    [0.568, 0.006, 0.004, 0.695, 0.708],
  ]);
  c.shell(gilt, [
    [0.41, 0, 0.041, 0.307, 0.36],
    [0.664, 0, 0.19, 0.281, 0.389],
    [0.839, 0, 0.121, 0.222, 0.326],
    [0.93, 0, 0.05, 0.214, 0.263],
  ]);
  c.shell(black, [
    [0.576, 0, 0.12, 0.366, 0.476],
    [0.739, 0, 0.156, 0.309, 0.471],
    [0.886, 0, 0.064, 0.271, 0.341],
  ]);
  for (const side of [-1, 1]) {
    const at = (x: number, y: number, z: number): Vec => [side * x, y, z];
    for (const [x, y, z] of [
      [0.174, 0.766, 0.41],
      [0.113, 0.67, 0.585],
      [0.048, 0.554, 0.698],
    ]) {
      c.rod(bronze, at(x - 0.012, y - 0.02, z - 0.012), at(x, y, z), 0.038, 0.036, 10);
      c.rod(bevel, at(x, y, z), at(x + 0.006, y + 0.012, z + 0.008), 0.033, 0.026, 10);
    }
    // The broad black eye strip sits between two fluted chrome bands.
    const cheek = (z: number, y: number, d = 0): Vec =>
      at(0.435 - 0.116 * z - 0.436 * z * z + 0.13 * (0.58 - y) + d, y, z);
    for (let i = 0; i < 5; i++) {
      const a = 0.024 + i * 0.098,
        b = a + 0.095;
      const lip = (z: number) => 0.559 - 0.231 * z;
      const bottom = (z: number) => 0.379 - 0.198 * z;
      const face = (z: number, y: number) => cheek(z, y, 0.006);
      // Crown each scale. The narrow leading radius catches a moving specular
      // stripe, the trailing bevel sinks into the next dark channel.
      const edge = a + 0.016;
      const crown = (z: number, y: number) => cheek(z, y, 0.016);
      c.panel(steel, [
        face(a, lip(a)),
        crown(edge, lip(edge)),
        crown(edge, bottom(edge)),
        face(a, bottom(a)),
      ]);
      c.panel(chrome, [
        crown(edge, lip(edge)),
        face(b, lip(b)),
        face(b, bottom(b)),
        crown(edge, bottom(edge)),
      ]);
      c.panel(gilt, [
        cheek(a, lip(a) - 0.006, 0.018),
        cheek(b, lip(b) - 0.006, 0.018),
        cheek(b, lip(b) + 0.007, 0.018),
        cheek(a, lip(a) + 0.007, 0.018),
      ]);
      c.panel(titanium, [
        face(a, bottom(a)),
        face(b, bottom(b)),
        cheek(b - 0.023, bottom(b) + 0.024, -0.054),
        cheek(a, bottom(a) + 0.024, -0.054),
      ]);
      c.panel(graphite, [
        face(a, lip(a)),
        face(a, bottom(a)),
        cheek(a + 0.012, bottom(a)),
        cheek(a + 0.012, lip(a)),
      ]);
      c.panel(black, [
        cheek(a, lip(a)),
        cheek(b, lip(b)),
        cheek(b, lip(b) + 0.157),
        cheek(a, lip(a) + 0.157),
      ]);
      c.panel(steel, [
        cheek(a, lip(a) + 0.157),
        cheek(b, lip(b) + 0.157),
        at(0.321 - b * 0.25, 0.81 - b * 0.25, b),
        at(0.321 - a * 0.25, 0.81 - a * 0.25, a),
      ]);
    }
    // Box-art scrolls follow the sloping cheek rather than projecting
    // onto a vertical card. Taper both the curl and the trailing tongue.
    const eye = (angle: number, border: number) => {
      const t = angle / (Math.PI * 2.25);
      const r = 0.012 + 0.048 * t + border * (0.008 + 0.004 * t);
      const z = 0.216 + Math.cos(angle + Math.PI * 0.96) * 1.65 * r;
      return cheek(z, 0.639 - 0.231 * z + Math.sin(angle + Math.PI * 0.96) * r, 0.011);
    };
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI * 2.25) / 20;
      const b = ((i + 1) * Math.PI * 2.25) / 20;
      c.panel(gilt, [eye(a, 1), eye(a, -1), eye(b, -1), eye(b, 1)]);
    }
    c.panel(gilt, [
      cheek(0.124, 0.567, 0.012),
      cheek(0.229, 0.53, 0.012),
      cheek(0.398, 0.503, 0.012),
      cheek(0.306, 0.528, 0.012),
    ]);
    c.panel(bevel, [cheek(0.306, 0.528, 0.012), cheek(0.398, 0.503, 0.012), cheek(0.503, 0.52, 0.012)]);
    c.panel(gilt, [
      cheek(0.072, 0.673, 0.011),
      cheek(0.224, 0.655, 0.011),
      cheek(0.362, 0.607, 0.011),
      cheek(0.211, 0.665, 0.011),
    ]);
  }
  // Thin red horns with a longitudinal highlight and gold mounting cuffs.
  // The crests tip up around the two fixed collars when the rear VT engages.
  c.joint([0, 0.809, 0.024], [4, 0, 0]);
  c.paired(red, [
    [-0.545, 0.295, 0.008, 0.975, 1.003],
    [-0.335, 0.248, 0.049, 0.824, 0.942],
    [-0.133, 0.202, 0.058, 0.763, 0.864],
    [0.097, 0.164, 0.025, 0.788, 0.836],
  ]);
  c.paired(ruby, [
    [-0.515, 0.292, 0.005, 0.98, 0.994],
    [-0.332, 0.246, 0.014, 0.927, 0.95],
    [-0.083, 0.195, 0.012, 0.816, 0.85],
  ]);
  c.joint();
  c.paired(gilt, [
    [-0.03, 0.197, 0.064, 0.729, 0.832],
    [0.049, 0.177, 0.047, 0.756, 0.851],
    [0.116, 0.173, 0.026, 0.759, 0.807],
  ]);
}

export function gaikiBody(c: Casting, hasRear: boolean) {
  c.shell(smoke, [
    [-0.976, 0, 0.203, 0.198, 0.437],
    [-0.731, 0, 0.297, 0.168, 0.533],
    [-0.174, 0, 0.337, 0.239, 0.628],
    [0.22, 0, 0.282, 0.257, 0.559],
  ]);
  c.shell(black, [
    [-1.04, 0, 0.216, 0.238, 0.382],
    [-0.992, 0, 0.257, 0.197, 0.406],
    [-0.825, 0, 0.252, 0.229, 0.491],
  ]);
  // Ridge above the motor and a short armoured backstop. Leave the
  // underside free when the workshop mounts a sliding rear weapon.
  if (!hasRear) {
    c.shell(smoke, [
      [-1.186, 0, 0.139, 0.167, 0.278],
      [-1.124, 0, 0.254, 0.128, 0.352],
      [-0.94, 0, 0.279, 0.157, 0.379],
    ]);
    for (const x of [-0.178, 0, 0.178]) {
      c.rod(graphite, [x, 0.227, -1.121], [x, 0.227, -1.18], 0.093, 0.072, 8);
      c.rod(titanium, [x, 0.227, -1.177], [x, 0.227, -1.247], 0.062, 0.015, 8);
    }
  }
  // Arrow-shaped crown with a long white metal edge on either side.
  c.shell(armour, [
    [-1.232, 0, 0.052, 0.735, 0.751],
    [-1.061, 0, 0.191, 0.599, 0.801],
    [-0.532, 0, 0.198, 0.59, 0.921],
    [-0.189, 0, 0.151, 0.682, 0.869],
    [0.092, 0, 0.097, 0.784, 0.831],
  ]);
  c.paired(chrome, [
    [-1.245, 0.089, 0.007, 0.721, 0.744],
    [-1.033, 0.19, 0.037, 0.631, 0.784],
    [-0.587, 0.18, 0.047, 0.683, 0.854],
    [-0.254, 0.148, 0.034, 0.766, 0.84],
  ]);
  c.shell(bevel, [
    [-1.202, 0, 0.017, 0.746, 0.775],
    [-0.69, 0, 0.082, 0.846, 0.923],
    [-0.436, 0, 0.065, 0.878, 0.93],
    [-0.04, 0, 0.01, 0.82, 0.856],
  ]);
  c.shell(bronze, [
    [-1.133, 0, 0.006, 0.787, 0.808],
    [-0.683, 0, 0.034, 0.897, 0.928],
    [-0.446, 0, 0.027, 0.919, 0.935],
    [-0.183, 0, 0.003, 0.878, 0.897],
  ]);
  for (const s of [-1, 1]) {
    c.rod(titanium, [s * 0.243, 0.292, -0.88], [s * 0.243, 0.595, -0.805], 0.041);
    c.rod(bronze, [s * 0.243, 0.595, -0.805], [s * 0.334, 0.595, -0.805], 0.058, 0.061, 8);
    c.box(gold, [s * 0.308, 0.515, -0.377], [0.066, 0.179, 0.59], [0.19, 0, 0]);
    for (let i = 0; i < 3; i++)
      c.box(black, [s * 0.344, 0.565, -0.304 - i * 0.094], [0.015, 0.142, 0.062], [0.24, 0, 0]);
    c.rod(graphite, [s * 0.19, 0.246, -0.843], [s * 0.324, 0.246, -0.843], 0.109, 0.085, 10);
    c.rod(titanium, [s * 0.324, 0.246, -0.843], [s * 0.345, 0.246, -0.843], 0.075, 0.056, 10);
    c.rod(black, [s * 0.345, 0.246, -0.843], [s * 0.349, 0.246, -0.843], 0.04, 0.04, 6);
    c.rod(steel, [s * 0.128, 0.3, -1.009], [s * 0.128, 0.638, -0.948], 0.033, 0.03, 8);
    // Red roundels sit just behind the rear wheel on individual gimbals.
    c.rod(bronze, [s * 0.374, 0.511, -0.561], [s * 0.557, 0.533, -0.581], 0.091, 0.103, 14);
    c.rod(chrome, [s * 0.553, 0.533, -0.581], [s * 0.647, 0.545, -0.597], 0.096, 0.074, 14);
    c.ring(gilt, [s * 0.609, 0.565, -0.585], 0.09, 0.017, 'y', 16);
    c.rod(red, [s * 0.603, 0.549, -0.582], [s * 0.611, 0.63, -0.585], 0.095, 0.076, 16);
    c.rod(ruby, [s * 0.611, 0.63, -0.585], [s * 0.611, 0.659, -0.585], 0.076, 0.042, 16);
    c.rod(bevel, [s * 0.611, 0.568, -0.677], [s * 0.611, 0.659, -0.625], 0.011, 0.009, 6);
    c.rod(bevel, [s * 0.611, 0.659, -0.625], [s * 0.611, 0.659, -0.546], 0.009, 0.009, 6);
    c.rod(bevel, [s * 0.611, 0.659, -0.546], [s * 0.611, 0.568, -0.493], 0.009, 0.011, 6);
  }
  // Step the upper scale over a cast root and put the spacer under compression.
  c.paired(bronze, [
    [-0.94, 0.292, 0.045, 0.291, 0.367],
    [-0.818, 0.329, 0.09, 0.245, 0.485],
    [-0.578, 0.377, 0.083, 0.306, 0.52],
    [-0.375, 0.308, 0.053, 0.399, 0.545],
  ]);
  c.paired(armour, [
    [-0.973, 0.325, 0.017, 0.33, 0.356],
    [-0.79, 0.385, 0.061, 0.309, 0.556],
    [-0.594, 0.426, 0.043, 0.343, 0.482],
    [-0.419, 0.367, 0.025, 0.418, 0.468],
  ]);
  c.box(black, [0, 0.445, -1.019], [0.273, 0.188, 0.073]);
  for (let j = 0; j < 3; j++)
    c.box(smoke, [0, 0.39 + j * 0.06, -1.07], [0.233, 0.023, 0.05], [0.29, 0, 0]);
  // Split shoulder armour with a recessed channel between scales.
  c.paired(armour, [
    [-1.001, 0.405, 0.03, 0.509, 0.662],
    [-0.818, 0.418, 0.123, 0.435, 0.744],
    [-0.549, 0.418, 0.143, 0.452, 0.697],
    [-0.223, 0.322, 0.07, 0.463, 0.593],
    [0.092, 0.303, 0.043, 0.437, 0.657],
  ]);
  c.paired(gilt, [
    [-0.953, 0.427, 0.018, 0.677, 0.691],
    [-0.826, 0.453, 0.068, 0.686, 0.764],
    [-0.633, 0.415, 0.092, 0.661, 0.724],
    [-0.369, 0.343, 0.017, 0.625, 0.648],
  ]);
  c.paired(bevel, [
    [-0.866, 0.523, 0.017, 0.633, 0.692],
    [-0.692, 0.502, 0.058, 0.654, 0.711],
    [-0.493, 0.464, 0.033, 0.6, 0.644],
    [-0.224, 0.358, 0.013, 0.512, 0.552],
  ]);
  // Underlapping scale and embossed gold channel on each shoulder.
  c.paired(bronze, [
    [-1.095, 0.391, 0.016, 0.512, 0.55],
    [-0.896, 0.449, 0.084, 0.457, 0.598],
    [-0.651, 0.466, 0.097, 0.419, 0.539],
    [-0.434, 0.339, 0.082, 0.46, 0.509],
  ]);
  c.paired(gilt, [
    [-1.14, 0.429, 0.006, 0.532, 0.547],
    [-0.914, 0.448, 0.103, 0.494, 0.58],
    [-0.683, 0.472, 0.086, 0.458, 0.505],
    [-0.556, 0.449, 0.052, 0.451, 0.493],
  ]);
  for (const s of [-1, 1]) {
    const inlay = (x: number, y: number, z: number): Vec => [s * x, y, z];
    c.panel(bronze, [
      inlay(0.417, 0.759, -0.758),
      inlay(0.477, 0.759, -0.758),
      inlay(0.453, 0.727, -0.617),
      inlay(0.386, 0.727, -0.617),
    ]);
    c.panel(bevel, [
      inlay(0.423, 0.763, -0.747),
      inlay(0.466, 0.763, -0.747),
      inlay(0.446, 0.733, -0.629),
      inlay(0.396, 0.733, -0.629),
    ]);
    c.rod(gilt, inlay(0.33, 0.656, -0.344), inlay(0.398, 0.763, -0.84), 0.011, 0.018, 6);
  }
  face(c);
}

// Each side has a fluted rotor with three hollow bores. The common axle
// drives both rotors in the same direction, leaving the centre spear fixed.
export function dragonRollers(c: Casting) {
  c.shell(smoke, [
    [-0.274, 0, 0.185, -0.12, 0.08],
    [0.136, 0, 0.24, -0.128, 0.055],
    [0.54, 0, 0.148, -0.15, 0.007],
    [0.87, 0, 0.005, -0.161, -0.141],
  ]);
  c.shell(gilt, [
    [-0.156, 0, 0.117, -0.091, 0.051],
    [0.248, 0, 0.212, -0.123, 0.069],
    [0.435, 0, 0.178, -0.145, 0.041],
    [0.87, 0, 0.006, -0.153, -0.132],
  ]);
  c.shell(armour, [
    [0.06, 0, 0.091, 0.044, 0.092],
    [0.312, 0, 0.12, 0.055, 0.082],
    [0.782, 0, 0.012, -0.112, -0.067],
  ]);
  c.shell(red, [
    [-0.035, 0, 0.026, 0.064, 0.087],
    [0.237, 0, 0.058, 0.075, 0.102],
    [0.328, 0, 0.126, 0.062, 0.083],
    [0.412, 0, 0.063, 0.026, 0.065],
    [0.677, 0, 0.004, -0.056, -0.026],
  ]);
  c.paired(ruby, [
    [0.19, 0.052, 0.008, 0.078, 0.093],
    [0.295, 0.121, 0.028, 0.055, 0.089],
    [0.421, 0.066, 0.007, 0.041, 0.065],
  ]);
  c.paired(bevel, [
    [0.424, 0.143, 0.014, 0.001, 0.043],
    [0.528, 0.111, 0.021, -0.022, 0.012],
    [0.854, 0.008, 0.001, -0.139, -0.122],
  ]);
  c.rod(graphite, [-0.601, -0.032, 0.376], [0.601, -0.032, 0.376], 0.067);
  for (const s of [-1, 1]) {
    const center: Vec = [s * 0.396, -0.032, 0.376];
    c.rod(gold, [s * 0.171, -0.032, 0.376], [s * 0.246, -0.032, 0.376], 0.154, 0.148, 16);
    c.joint(center, [1, 0, 0]);
    // Deep flutes and offset end collars keep all three lobes legible in motion.
    c.rod(black, [s * 0.228, -0.032, 0.376], [s * 0.584, -0.032, 0.376], 0.109, 0.106, 12);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const at = (x: number, r: number): Vec => [
        s * x,
        -0.032 + Math.sin(a) * r,
        0.376 + Math.cos(a) * r,
      ];
      c.rod(smoke, at(0.233, 0.087), at(0.601, 0.087), 0.086, 0.082, 10);
      c.rod(titanium, at(0.265, 0.087), at(0.285, 0.087), 0.091, 0.088, 10);
      c.rod(graphite, at(0.556, 0.087), at(0.596, 0.087), 0.088, 0.086, 10);
      c.rod(titanium, at(0.598, 0.087), at(0.608, 0.087), 0.079, 0.071, 8);
      c.rod(black, at(0.608, 0.087), at(0.61, 0.087), 0.058, 0.06, 10);
      c.rod(steel, at(0.294, 0.171), at(0.545, 0.166), 0.008, 0.007, 6);
    }
    c.joint();
  }
}
