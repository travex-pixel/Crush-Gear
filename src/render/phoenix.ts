// Garuda Phoenix. Authored against the supplied toy turnarounds and anime still.
// Coordinates are in ring units, with +Z forward and +Y above the deck.
import { WHEELBASE } from './modelScale.ts';
import {
  Casting,
  type Coat,
  type Vec,
  steel,
  titanium,
  graphite,
  gold,
  ivory,
  rubber,
} from './gearGeometry.ts';
import type { Mount } from './gearKits.ts';

const cobalt: Coat = [0x0c43ba, 0.28, 0.32];
const sapphire: Coat = [0x065ac9, 0.38, 0.27];
const indigo: Coat = [0x102676, 0.32, 0.29];
const ink: Coat = [0x0d111b, 0.49, 0.17];
const vermilion: Coat = [0xd40629, 0.27, 0.23, 0.08];
const amber: Coat = [0xffbb11, 0.38, 0.4, 0.105];
const brass: Coat = [0xffce53, 0.28, 0.61, 0.05];
const lens: Coat = [0x00c585, 0.15, 0.42, 0.19];
const pearl: Coat = [0xf4f5f3, 0.26, 0.38];
const lip: Coat = [0x65a2ed, 0.34, 0.57, 0.035];
const glint: Coat = [0xffe08a, 0.33, 0.47, 0.06];

type Profile = [number, number][]; // longitudinal position, height

// Fold a side plate in towards the spine. Graphics share the same rake as
// their support so the pinstripes stay registered at grazing camera angles.
function plating(c: Casting, side: number, width: number, sweep: number, lean: number) {
  const skin = (points: Profile, lift: number) =>
    points.map(([z, y]): Vec => [side * (width - sweep * z - lean * (y - 0.5) + lift), y, z]);
  return {
    enamel(coat: Coat, points: Profile, lift = 0.002) {
      c.panel(coat, skin(points, lift));
    },
    plate(coat: Coat, edge: Coat, points: Profile, thickness: number) {
      const top = skin(points, 0),
        bottom = skin(points, -thickness);
      // The folded edge runs down to a knife point on acute corners.
      const bevel: Vec[] = [];
      for (let i = 0; i < top.length; i++) {
        const a = points[(i + points.length - 1) % points.length],
          b = points[i],
          d = points[(i + 1) % points.length];
        const la = Math.hypot(a[0] - b[0], a[1] - b[1]),
          ld = Math.hypot(d[0] - b[0], d[1] - b[1]);
        const cosine = ((a[0] - b[0]) * (d[0] - b[0]) + (a[1] - b[1]) * (d[1] - b[1])) / (la * ld);
        const w = thickness * Math.min(1, Math.max(0.09, 1 - 1.25 * cosine));
        bottom[i][0] = top[i][0] - side * w;
        const rim = w * 0.32;
        bevel.push([
          top[i][0] - side * rim,
          top[i][1] + rim * ((b[1] - a[1]) / la + (b[1] - d[1]) / ld) * 0.6,
          top[i][2] + rim * ((b[0] - a[0]) / la + (b[0] - d[0]) / ld) * 0.6,
        ]);
      }
      c.panel(coat, top);
      c.panel(edge, bottom);
      for (let i = 0; i < top.length; i++) {
        const j = (i + 1) % top.length;
        c.panel(coat, [top[i], top[j], bevel[j], bevel[i]]);
        c.panel(edge, [bevel[i], bevel[j], bottom[j], bottom[i]]);
      }
    },
  };
}

function mask(c: Casting) {
  // Dark inner skull, long silver keel and separate raised brow feathers.
  c.shell(ink, [
    [-0.47, 0, 0.19, 0.38, 0.56],
    [0, 0, 0.264, 0.32, 0.748],
    [0.37, 0, 0.211, 0.289, 0.622],
    [0.746, 0, 0.055, 0.255, 0.389],
  ]);
  c.shell(pearl, [
    [-0.798, 0, 0.026, 0.793, 0.867],
    [-0.387, 0, 0.099, 0.797, 0.939],
    [-0.094, 0, 0.166, 0.718, 0.897],
    [0.19, 0, 0.152, 0.595, 0.794],
    [0.474, 0, 0.126, 0.441, 0.656],
    [0.781, 0, 0.048, 0.353, 0.405],
  ]);
  c.paired(ivory, [
    [-0.885, 0.105, 0.009, 0.857, 0.878],
    [-0.443, 0.096, 0.086, 0.78, 0.943],
    [-0.117, 0.109, 0.071, 0.786, 0.908],
    [0.091, 0.138, 0.044, 0.767, 0.818],
    [0.401, 0.101, 0.021, 0.629, 0.708],
  ]);
  // Fold the leading edges around a silver reveal to separate the two long
  // white feathers at eye level and from overhead.
  c.paired(steel, [
    [-0.772, 0.068, 0.004, 0.842, 0.897],
    [-0.49, 0.057, 0.012, 0.917, 0.95],
    [-0.251, 0.065, 0.006, 0.897, 0.936],
    [0.048, 0.084, 0.002, 0.828, 0.846],
  ]);
  // Sapphire dorsal plume in the centre of the bifurcated white brow.
  c.shell(indigo, [
    [-0.307, 0, 0.005, 1.083, 1.108],
    [-0.155, 0, 0.036, 0.901, 1.008],
    [0.118, 0, 0.071, 0.795, 0.904],
    [0.346, 0, 0.062, 0.677, 0.794],
    [0.632, 0, 0.005, 0.527, 0.55],
  ]);
  c.shell(cobalt, [
    [-0.295, 0, 0.004, 1.076, 1.105],
    [-0.158, 0, 0.024, 0.96, 1.021],
    [0.114, 0, 0.048, 0.873, 0.923],
    [0.341, 0, 0.034, 0.757, 0.807],
    [0.506, 0, 0.004, 0.655, 0.669],
  ]);
  c.shell(sapphire, [
    [-0.134, 0, 0.003, 1.007, 1.017],
    [0.116, 0, 0.015, 0.916, 0.93],
    [0.313, 0, 0.002, 0.811, 0.826],
  ]);
  c.shell(brass, [
    [0.306, 0, 0.009, 0.692, 0.746],
    [0.467, 0, 0.067, 0.648, 0.68],
    [0.638, 0, 0.041, 0.512, 0.548],
    [0.766, 0, 0.007, 0.406, 0.425],
  ]);
  c.shell(gold, [
    [0.367, 0, 0.005, 0.704, 0.727],
    [0.468, 0, 0.026, 0.675, 0.687],
    [0.67, 0, 0.004, 0.502, 0.525],
  ]);
  for (const side of [-1, 1]) {
    const face = plating(c, side, 0.316, 0.303, 0.375);
    face.plate(
      pearl,
      ivory,
      [
        [0.691, 0.402],
        [0.401, 0.683],
        [0.123, 0.822],
        [-0.21, 0.872],
        [-0.236, 0.659],
        [0.036, 0.471],
      ],
      0.096,
    );
    face.enamel(
      [0x720f1d, 0.35, 0.41],
      [
        [0.407, 0.666],
        [0.11, 0.798],
        [-0.155, 0.85],
        [-0.195, 0.723],
        [0.063, 0.666],
      ],
    );
    face.enamel(
      vermilion,
      [
        [0.375, 0.672],
        [0.092, 0.789],
        [-0.142, 0.836],
        [-0.171, 0.739],
        [0.042, 0.68],
      ],
      0.005,
    );
    face.enamel(
      [0xff6346, 0.26, 0.41, 0.16],
      [
        [0.222, 0.727],
        [0.088, 0.787],
        [-0.133, 0.83],
        [0.084, 0.761],
      ],
      0.008,
    );
    face.enamel(
      ivory,
      [
        [0.295, 0.681],
        [0.182, 0.707],
        [0.196, 0.691],
        [0.051, 0.689],
      ],
      0.008,
    );
    face.enamel(
      pearl,
      [
        [0.203, 0.692],
        [0.016, 0.702],
        [-0.112, 0.755],
        [-0.092, 0.707],
        [0.046, 0.689],
      ],
      0.009,
    );
    for (let i = 0; i < 3; i++) {
      const z = 0.382 - 0.145 * i,
        base = 0.434 + 0.019 * i;
      face.enamel(titanium, [
        [z + 0.215, base],
        [z + 0.024, 0.636],
        [z - 0.072, 0.65],
        [z + 0.107, base + 0.013],
      ]);
      face.enamel(
        ink,
        [
          [z + 0.195, base + 0.011],
          [z + 0.019, 0.631],
          [z - 0.059, 0.643],
          [z + 0.114, base + 0.018],
        ],
        0.005,
      );
    }
    plating(c, side, 0.325, 0.303, 0.375).plate(
      pearl,
      steel,
      [
        [0.457, 0.664],
        [0.193, 0.821],
        [-0.359, 0.958],
        [-0.196, 0.874],
        [0.138, 0.79],
      ],
      0.071,
    );
  }
}

function plumage(c: Casting) {
  // Leave daylight below the trailing crest. The last pair of flight
  // feathers extends beyond the rear blade, with a shorter lower tier.
  c.paired(indigo, [
    [-1.286, 0.31, 0.009, 0.629, 0.645],
    [-0.947, 0.272, 0.117, 0.498, 0.692],
    [-0.572, 0.218, 0.157, 0.394, 0.663],
    [-0.265, 0.22, 0.086, 0.416, 0.576],
  ]);
  c.paired(cobalt, [
    [-1.117, 0.39, 0.007, 0.794, 0.798],
    [-0.784, 0.323, 0.124, 0.53, 0.748],
    [-0.39, 0.275, 0.164, 0.439, 0.614],
    [0.115, 0.252, 0.044, 0.367, 0.488],
  ]);
  c.paired(sapphire, [
    [-0.997, 0.238, 0.006, 0.724, 0.754],
    [-0.658, 0.206, 0.059, 0.661, 0.705],
    [-0.319, 0.181, 0.053, 0.584, 0.636],
  ]);
  c.paired(amber, [
    [-0.919, 0.239, 0.003, 0.748, 0.752],
    [-0.658, 0.21, 0.033, 0.703, 0.713],
    [-0.449, 0.199, 0.022, 0.649, 0.667],
  ]);
  for (const side of [-1, 1]) {
    const outer = plating(c, side, 0.43, 0.171, 0.234);
    plating(c, side, 0.41, 0.171, 0.234).plate(
      indigo,
      ink,
      [
        [0.273, 0.358],
        [-0.326, 0.647],
        [-1.126, 0.818],
        [-0.727, 0.531],
        [-0.326, 0.384],
      ],
      0.098,
    );
    outer.plate(
      cobalt,
      indigo,
      [
        [0.225, 0.394],
        [-0.384, 0.683],
        [-0.952, 0.835],
        [-0.754, 0.617],
        [-0.171, 0.405],
      ],
      0.071,
    );
    // Dark relief separates the overlapping blue shell from the gold stripe.
    outer.enamel(
      indigo,
      [
        [0.134, 0.405],
        [-0.571, 0.594],
        [-0.824, 0.744],
        [-0.742, 0.623],
        [-0.186, 0.413],
      ],
      0.001,
    );
    outer.enamel(pearl, [
      [0.191, 0.411],
      [-0.338, 0.654],
      [-0.873, 0.798],
      [-0.571, 0.595],
      [-0.119, 0.444],
    ]);
    outer.enamel(
      amber,
      [
        [0.173, 0.414],
        [-0.316, 0.623],
        [-0.855, 0.782],
        [-0.544, 0.599],
        [-0.118, 0.457],
      ],
      0.005,
    );
    outer.enamel(
      amber,
      [
        [-0.199, 0.51],
        [-0.548, 0.607],
        [-0.33, 0.415],
        [-0.202, 0.468],
      ],
      0.007,
    );
    // One moving upper vane per side, hinged inside the fixed outer wing.
    // Joint coordinates include the shell's rest placement in phoenixChassis.
    c.joint([side * 0.44, 0.612, -0.312], [4, 0, 0]);
    const sail = plating(c, side, 0.438, 0.17, 0.237);
    sail.plate(
      sapphire,
      cobalt,
      [
        [-0.268, 0.579],
        [-0.405, 0.769],
        [-0.925, 0.968],
        [-0.804, 0.789],
      ],
      0.058,
    );
    sail.enamel(lip, [
      [-0.306, 0.61],
      [-0.406, 0.77],
      [-0.925, 0.968],
      [-0.42, 0.752],
    ]);
    sail.enamel(pearl, [
      [-0.381, 0.688],
      [-0.44, 0.757],
      [-0.86, 0.916],
      [-0.779, 0.806],
    ]);
    sail.enamel(
      amber,
      [
        [-0.402, 0.703],
        [-0.459, 0.751],
        [-0.836, 0.894],
        [-0.769, 0.814],
      ],
      0.005,
    );
    sail.enamel(
      glint,
      [
        [-0.446, 0.75],
        [-0.831, 0.893],
        [-0.78, 0.861],
        [-0.514, 0.71],
      ],
      0.009,
    );
    c.joint();
    const cheek = plating(c, side, 0.399, 0.238, 0.247);
    plating(c, side, 0.39, 0.238, 0.247).plate(
      sapphire,
      indigo,
      [
        [0.598, 0.347],
        [0.458, 0.472],
        [0.005, 0.556],
        [0.17, 0.412],
      ],
      0.088,
    );
    cheek.plate(
      sapphire,
      indigo,
      [
        [0.231, 0.419],
        [-0.044, 0.678],
        [-0.381, 0.797],
        [-0.217, 0.598],
        [-0.067, 0.474],
      ],
      0.086,
    );
    plating(c, side, 0.39, 0.238, 0.247).enamel(amber, [
      [0.516, 0.395],
      [0.429, 0.446],
      [0.041, 0.531],
      [0.096, 0.469],
    ]);
    cheek.enamel(
      amber,
      [
        [0.121, 0.458],
        [-0.068, 0.655],
        [-0.294, 0.747],
        [-0.139, 0.611],
        [0.025, 0.496],
      ],
      0.005,
    );
    cheek.enamel(
      amber,
      [
        [0.055, 0.5],
        [-0.068, 0.604],
        [-0.198, 0.631],
        [-0.098, 0.557],
      ],
      0.006,
    );
  }
}

function drum(c: Casting) {
  const sleeve = (coat: Coat, a: number, b: number, r: number, r1 = r, n = 24) =>
    c.rod(coat, [a, 0, 0], [b, 0, 0], r, r1, n);
  sleeve(rubber, -0.137, -0.054, 0.189);
  sleeve(titanium, -0.061, 0.125, 0.183, 0.155);
  sleeve(steel, -0.056, -0.032, 0.189, 0.184);
  sleeve(pearl, -0.032, 0.113, 0.184, 0.156, 24);
  sleeve(steel, 0.113, 0.137, 0.156, 0.148, 16);
  sleeve(graphite, 0.138, 0.142, 0.134);
  sleeve(gold, 0.142, 0.216, 0.116, 0.101, 12);
  sleeve(ink, 0.217, 0.222, 0.083);
  sleeve(titanium, 0.222, 0.225, 0.069, 0.064, 12);
  sleeve(brass, 0.222, 0.236, 0.041, 0.029, 8);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * (0.25 + 0.5 * i);
    const point = (x: number, r: number, offset = 0): Vec => [
      x,
      Math.sin(a + offset) * r,
      Math.cos(a + offset) * r,
    ];
    const tip = point(0.523, 0.14);
    // The cast prongs have a narrow arris on top and a hollow underside.
    c.panel(glint, [point(0.142, 0.156), point(0.287, 0.154, 0.086), tip, point(0.287, 0.154, -0.086)]);
    c.panel(ink, [
      point(0.141, 0.116),
      point(0.206, 0.131, 0.49),
      point(0.224, 0.113),
      point(0.206, 0.131, -0.49),
    ]);
    for (const s of [-1, 1]) {
      const root = point(0.128, 0.144, s * 0.486),
        heel = point(0.225, 0.134, s * 0.505);
      c.panel(brass, [point(0.126, 0.154), point(0.301, 0.15), heel, root]);
      c.panel(gold, [point(0.301, 0.15), tip, heel]);
      c.panel(brass, [heel, tip, point(0.218, 0.083)]);
      c.panel(gold, [root, heel, point(0.218, 0.083), point(0.122, 0.089)]);
      c.rod(steel, point(-0.026, 0.182, s * 0.5), point(0.115, 0.155, s * 0.5), 0.009, 0.008, 6);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6;
    c.rod(
      [0xbac8cf, 0.34, 0.68, -1],
      [-0.097, 0.171 * Math.sin(a), 0.171 * Math.cos(a)],
      [-0.097, 0.213 * Math.sin(a), 0.213 * Math.cos(a)],
      0.019,
      0.005,
      5,
    );
  }
}

export function phoenixChassis(body: Casting, cell: Casting, wheel: Casting, axles: Mount[]) {
  body.shell(ink, [
    [-0.72, 0, 0.167, 0.139, 0.32],
    [-0.461, 0, 0.345, 0.047, 0.438],
    [0.431, 0, 0.344, 0.047, 0.39],
    [0.558, 0, 0.134, 0.143, 0.234],
  ]);
  for (const side of [-1, 1]) {
    body.box(graphite, [side * 0.337, 0.208, 0], [0.036, 0.23, 0.82]);
    for (let i = 0; i < 7; i++)
      body.box(ink, [side * 0.358, 0.202, i * 0.044 - 0.132], [0.015, 0.158, 0.022], [0.2, 0, 0]);
    body.rod(titanium, [side * 0.31, 0.295, 0.16], [side * 0.31, 0.295, -0.161], 0.023, 0.023, 8);
    body.rod(steel, [side * 0.184, 0.438, -0.876], [side * 0.184, 0.438, -0.067], 0.023);
    body.box(graphite, [side * 0.183, 0.408, -0.78], [0.065, 0.109, 0.13]);
  }
  for (const z of [-WHEELBASE / 2, WHEELBASE / 2]) {
    body.rod(titanium, [-0.496, 0.189, z], [0.496, 0.189, z], 0.094);
    for (const side of [-1, 1]) axles.push({ x: side * 0.481, y: 0.189, z, r: 0.189 });
  }
  cell.place([0, -0.323, 0.283]);
  cell.box(graphite, [0, 0, 0], [0.334, 0.151, 0.458]);
  cell.box(ink, [0, 0.076, 0], [0.309, 0.019, 0.43]);
  cell.box(cobalt, [0, 0.09, 0], [0.24, 0.012, 0.291]);
  for (const s of [-1, 1]) cell.box(brass, [s * 0.115, 0.094, 0.185], [0.046, 0.021, 0.051]);
  // Close the sightline through the aft mount, leaving room for the sliding cell.
  body.box(indigo, [0, 0.318, -0.807], [0.395, 0.105, 0.061]);
  body.box(ink, [0, 0.32, -0.842], [0.313, 0.076, 0.015]);
  for (const x of [-0.111, -0.056, 0, 0.056, 0.111])
    body.box(titanium, [x, 0.32, -0.855], [0.029, 0.06, 0.023], [0, 0, 0.17]);
  // Set the mask back over the deck, leaving the forward drive visible.
  body.place([0, 0.046, -0.163], [1, 0.908, 0.925]);
  mask(body);
  body.place([0, 0.019, 0], [1, 0.969, 0.983]);
  plumage(body);
  drum(wheel);
}

function guards(c: Casting, direction: number) {
  const forward = direction > 0;
  const width = forward ? 0.693 : 0.738;
  const z = (d: number) =>
    direction * ((forward ? 0.497 : 0.566) + (d - 0.51) * (forward ? 0.638 : 0.93));
  for (const s of [-1, 1]) {
    const cheek = plating(c, s, width, 0.625 * direction, 0);
    cheek.plate(
      pearl,
      steel,
      [
        [z(0.999), 0.135],
        [z(0.786), 0.323],
        [z(0.597), 0.354],
        [z(0.528), 0.278],
        [z(0.536), 0.084],
        [z(0.828), 0.05],
      ],
      0.065,
    );
    cheek.enamel(vermilion, [
      [z(0.953), 0.143],
      [z(0.771), 0.296],
      [z(0.616), 0.319],
      [z(0.568), 0.255],
      [z(0.576), 0.108],
      [z(0.811), 0.081],
    ]);
    for (let j = 0; j < 3; j++) {
      const edge = 0.603 + j * 0.042;
      cheek.enamel(
        brass,
        [
          [z(edge), 0.299],
          [z(edge + 0.028), 0.294],
          [z(edge + 0.081), 0.19],
          [z(edge + 0.057), 0.113],
          [z(edge + 0.032), 0.116],
          [z(edge + 0.053), 0.19],
        ],
        0.005,
      );
    }
    cheek.enamel(
      gold,
      [
        [z(0.958), 0.134],
        [z(0.694), 0.223],
        [z(0.546), 0.218],
        [z(0.548), 0.181],
        [z(0.712), 0.157],
      ],
      0.008,
    );
    cheek.enamel(
      pearl,
      [
        [z(0.931), 0.143],
        [z(0.688), 0.197],
        [z(0.69), 0.174],
      ],
      0.011,
    );
    const x = width - 0.625 * Math.abs(z(0.689));
    const mount = (d: number): Vec => [s * (x + d), 0.191, z(0.689) + direction * 0.625 * d];
    c.rod(graphite, mount(-0.014), mount(0.017), 0.073, 0.072, 16);
    c.rod(steel, mount(0.017), mount(0.034), 0.071, 0.058, 16);
    c.rod(lens, mount(0.034), mount(0.05), 0.048, 0.036, 16);
    c.rod([0x50edbd, 0.24, 0.4, 0.13], mount(0.05), mount(0.056), 0.036, 0.024, 12);
    // A hard glint on the convex lens reads at arena scale.
    const highlight = mount(0.052);
    highlight[1] += 0.017;
    c.jewel([0xe8fffb, 0.15, 0.4, 0.6], highlight, [0.009, 0.009, 0.012]);
    c.rod(titanium, [s * 0.14, 0.175, z(0.686)], mount(-0.056), 0.038);
  }
}

// Keep both ends on the same workshop part, but on separate sliding joints.
export function trident(front: Casting, rear: Casting) {
  front.place([0, -0.2, -0.5]);
  guards(front, 1);
  front.shell(graphite, [
    [0.314, 0, 0.152, 0.083, 0.283],
    [0.554, 0, 0.164, 0.091, 0.245],
    [0.722, 0, 0.08, 0.098, 0.178],
  ]);
  front.paired(steel, [
    [0.478, 0.149, 0.079, 0.083, 0.258],
    [0.618, 0.157, 0.067, 0.08, 0.196],
    [0.717, 0.117, 0.018, 0.092, 0.134],
  ]);
  // Full-length bevel under a raised central facet. The gold inlay stops
  // short of the silver point, as on the painted model.
  front.shell(steel, [
    [0.488, 0, 0.121, 0.096, 0.204],
    [0.746, 0, 0.103, 0.074, 0.151],
    [1.145, 0, 0.079, 0.047, 0.104],
    [1.254, 0, 0.104, 0.044, 0.105],
    [1.47, 0, 0.002, 0.059, 0.063],
  ]);
  front.shell(pearl, [
    [0.488, 0, 0.117, 0.121, 0.252, 0.71],
    [0.746, 0, 0.098, 0.094, 0.189, 0.69],
    [1.145, 0, 0.072, 0.058, 0.136, 0.72],
    [1.254, 0, 0.093, 0.056, 0.132, 0.66],
    [1.47, 0, 0.002, 0.059, 0.063],
  ]);
  front.shell(brass, [
    [0.512, 0, 0.094, 0.226, 0.27],
    [0.743, 0, 0.052, 0.175, 0.205],
    [1.147, 0, 0.003, 0.124, 0.141],
  ]);
  front.shell(amber, [
    [1.114, 0, 0.003, 0.136, 0.146],
    [1.249, 0, 0.058, 0.122, 0.143],
    [1.412, 0, 0.004, 0.077, 0.088],
  ]);
  front.rod(titanium, [-0.172, 0.245, 0.551], [0.172, 0.245, 0.551], 0.041);
  for (const side of [-1, 1]) {
    front.rod(steel, [side * 0.112, 0.245, 0.551], [side * 0.162, 0.245, 0.551], 0.047, 0.048, 10);
  }
  guards(rear, -1);
  rear.shell(pearl, [
    [-1.136, 0, 0.006, 0.074, 0.077],
    [-0.953, 0, 0.123, 0.052, 0.128],
    [-0.681, 0, 0.207, 0.079, 0.189],
    [-0.329, 0, 0.103, 0.095, 0.207],
  ]);
  rear.shell(vermilion, [
    [-1.001, 0, 0.024, 0.101, 0.125],
    [-0.793, 0, 0.126, 0.126, 0.18],
    [-0.648, 0, 0.052, 0.156, 0.203],
  ]);
  rear.shell(brass, [
    [-1.268, 0, 0.003, 0.062, 0.065],
    [-1.054, 0, 0.056, 0.074, 0.132],
    [-0.798, 0, 0.068, 0.128, 0.209],
    [-0.422, 0, 0.09, 0.129, 0.221],
  ]);
  rear.ring(gold, [0, 0.212, -0.786], 0.056, 0.009, 'y', 14);
  rear.jewel(lens, [0, 0.218, -0.786], [0.056, 0.028, 0.056]);
}
