import { cupHub, cupKit, yuuyaTrim } from './cupKits.ts';
import { phoenixChassis, trident } from './phoenix.ts';
import { eagleKit } from './eagle.ts';
import { dragonRollers, gaikiBody } from './gaiki.ts';
import { powerKit } from './powerKits.ts';
import { aeroKit } from './aeroKits.ts';
import { rivalKit } from './rivalKits.ts';
import type { Gear } from '../sim/types.ts';
import {
  Casting,
  type Vec,
  type Coat,
  graphite,
  steel,
  titanium,
  gold,
  rubber,
} from './gearGeometry.ts';
import { WHEELBASE } from './modelScale.ts';

export type Mount = { x: number; y: number; z: number; r: number };
export interface Kit {
  body: Casting;
  front: Casting;
  rear?: Casting;
  cell: Casting;
  wheel: Casting;
  axles: Mount[];
  frontPivot: Vec;
}

const carbon: Coat = [0x121522, 0.39, 0.44];
const stud: Coat = [0xd6dee8, 0.31, 0.61, -1];
const sides = [-1, 1];

// Compact motor block, VT rails, bearing blocks and rear latch. All dimensions
// follow the axle spacing of the Garudas. The carrier origin is on the floor.
function chassis(body: Casting, cell: Casting, axles: Mount[], id: string) {
  body.shell(carbon, [
    [-0.785, 0, 0.201, 0.139, 0.314],
    [-0.554, 0, 0.315, 0.056, 0.365],
    [0.458, 0, 0.329, 0.047, 0.363],
    [0.629, 0, 0.243, 0.114, 0.271],
  ]);
  body.shell(graphite, [
    [-0.721, 0, 0.163, 0.245, 0.386],
    [-0.371, 0, 0.268, 0.295, 0.468],
    [0.23, 0, 0.29, 0.287, 0.504],
    [0.545, 0, 0.181, 0.221, 0.412],
  ]);
  for (const s of sides) {
    body.box(graphite, [s * 0.329, 0.202, 0], [0.042, 0.185, 0.699]);
    body.rod(titanium, [s * 0.301, 0.247, -0.537], [s * 0.301, 0.247, 0.512], 0.034);
    for (let i = -2; i <= 2; i++)
      body.box(carbon, [s * 0.351, 0.191, i * 0.051], [0.016, 0.134, 0.022], [0.17, 0, 0]);
    body.rod(steel, [s * 0.187, 0.395, -0.785], [s * 0.187, 0.427, -0.033], 0.019);
    body.box(gold, [s * 0.187, 0.384, -0.765], [0.059, 0.076, 0.056]);
    body.rod(titanium, [s * 0.26, 0.209, -0.532], [s * 0.21, 0.216, -0.755], 0.052, 0.069, 8);
  }
  for (const z of [-WHEELBASE / 2, WHEELBASE / 2]) {
    body.rod(titanium, [-0.497, 0.195, z], [0.497, 0.195, z], 0.071);
    for (const s of sides) {
      axles.push({ x: s * 0.49, y: 0.195, z, r: 0.195 });
      body.rod(gold, [s * 0.329, 0.195, z], [s * 0.355, 0.195, z], 0.127, 0.119, 12);
    }
  }
  cell.place([0, -0.345, 0.27]);
  cell.box(carbon, [0, 0, 0], [0.332, 0.133, 0.436]);
  cell.box(graphite, [0, 0.067, 0], [0.316, 0.022, 0.417]);
  cell.box([id === 'gaiki' ? 0x9c1625 : 0x315cad, 0.37, 0.45], [0, 0.081, 0], [0.281, 0.013, 0.287]);
  for (const s of sides) cell.box(gold, [s * 0.103, 0.079, 0.179], [0.048, 0.016, 0.039]);
  cell.box(steel, [0, 0.091, 0], [0.068, 0.004, 0.014]);
  cell.box(steel, [0, 0.091, 0], [0.014, 0.004, 0.068]);
}

// The X axis points out of a wheel. Reuse a single roller casting four times
// and vary the outboard mechanism and finish for each machine family.
function hub(c: Casting, g: Gear) {
  const heavy = ['gaiki', 'bull', 'bullet', 'fenrer'].includes(g.id);
  const racer = ['mach', 'mirage', 'phantom'].includes(g.id);
  const saw = ['spartan', 'phalanx', 'jiraiya'].includes(g.id);
  const pin: Coat = [g.accent, 0.29, 0.46];
  const outer: Coat = g.id === 'gaiki' ? [0x46474c, 0.27, 0.72] : heavy ? titanium : steel;
  const band = (m: Coat, x: number, end: number, r: number, r1 = r, n = 20) =>
    c.rod(m, [x, 0, 0], [end, 0, 0], r, r1, n);
  band(graphite, -0.141, 0.124, 0.148, 0.168);
  band(rubber, -0.125, racer ? 0.119 : 0.02, 0.195);
  band(outer, -0.012, 0.124, 0.187, 0.156, 16);
  band(heavy ? gold : pin, -0.022, -0.008, 0.194);
  band(outer, 0.113, 0.148, 0.164, 0.152, 16);
  band(carbon, 0.149, 0.156, 0.132);
  band(heavy ? gold : pin, 0.156, 0.171, 0.088, 0.082, 12);
  band(graphite, 0.171, 0.186, 0.068, 0.057, 8);
  band(steel, 0.186, 0.19, 0.046, 0.04, 6);
  const point = (x: number, r: number, a: number): Vec => [x, r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    c.rod(stud, point(-0.065, 0.174, a), point(-0.065, 0.22, a), 0.016, 0.008, 5);
    if (!racer) c.rod(outer, point(0, 0.184, a), point(0.117, 0.156, a), 0.009, 0.007, 5);
  }
  if (cupHub(c, g.id)) return;
  if (racer) {
    c.ring(steel, [0.155, 0, 0], 0.137, 0.009, 'x', 16);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.rod(steel, point(0.176, 0.054, a), point(0.157, 0.135, a + 0.35), 0.017, 0.014, 5);
    }
    if (g.id !== 'mach') band(steel, 0.193, 0.307, 0.052, 0.006, 6);
    return;
  }
  const n = g.id === 'gaiki' ? 2 : saw ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    if (saw) {
      c.panel(steel, [
        point(0.135, 0.135, a),
        point(0.181, 0.184, a + 0.21),
        point(0.248, 0.12, a + 0.98),
        point(0.186, 0.08, a + 0.52),
      ]);
      c.rod(titanium, point(0.135, 0.133, a), point(0.223, 0.106, a + 0.63), 0.031, 0.022, 6);
    } else {
      // Forked silver drive dogs. Leave a gap at the centre of the drum.
      const tip = point(0.334, 0.107, a);
      for (const s of sides) {
        const shoulder = point(0.245, 0.146, a + s * 0.323),
          base = point(0.124, 0.152, a + s * 0.416);
        c.panel(outer, [base, shoulder, point(0.259, 0.156, a), point(0.124, 0.163, a)]);
        c.panel(steel, [shoulder, tip, point(0.259, 0.156, a)]);
        c.panel(graphite, [
          base,
          point(0.123, 0.061, a + s * 0.42),
          point(0.223, 0.066, a + s * 0.36),
          shoulder,
        ]);
        c.panel(titanium, [shoulder, point(0.223, 0.066, a + s * 0.36), tip]);
        c.rod(titanium, base, shoulder, 0.012, 0.007, 5);
      }
      c.panel(carbon, [point(0.223, 0.066, a - 0.36), point(0.223, 0.066, a + 0.36), tip]);
    }
  }
}
// A roll exposes the service side in close-up. Keep the access cover,
// contacts and runners inside the original wheel envelope, in the body batch.
function undertray(body: Casting, gear: Gear) {
  body.joint();
  body.place([0, 0, 0]);
  const stripe: Coat = [gear.accent, 0.34, 0.32];
  body.box(graphite, [0, 0.046, -0.055], [0.47, 0.041, 0.77]);
  body.box(carbon, [0, 0.026, -0.04], [0.328, 0.008, 0.538]);
  for (const s of sides) {
    const x = s * 0.184;
    body.box(titanium, [x, 0.024, -0.066], [0.028, 0.016, 0.527]);
    body.box(stripe, [s * 0.114, 0.018, 0.123], [0.039, 0.01, 0.116], [0, s * 0.53, 0]);
    body.box(gold, [s * 0.079, 0.024, -0.365], [0.051, 0.011, 0.073]);
    for (const z of [-0.382, 0.27]) {
      body.rod(steel, [x, 0.03, z], [x, 0.012, z], 0.034, 0.028, 6);
      body.box(carbon, [x, 0.011, z], [0.035, 0.003, 0.009]);
    }
  }
  for (let i = 0; i < 5; i++)
    body.box(titanium, [0, 0.021, -0.25 + 0.057 * i], [0.235, 0.013, 0.021], [0.38, 0, 0]);
}

export function castKit(gear: Gear): Kit {
  const id = gear.id;
  if (id === 'eagle' || id === 'black' || id === 'yuuya') {
    const kit = eagleKit(id === 'black');
    if (id === 'yuuya') yuuyaTrim(kit.body);
    undertray(kit.body, gear);
    return kit;
  }
  const body = new Casting(),
    cell = new Casting(),
    wheel = new Casting(),
    front = new Casting(),
    axles: Mount[] = [];
  if (id === 'phoenix') phoenixChassis(body, cell, wheel, axles);
  else {
    chassis(body, cell, axles, id);
    hub(wheel, gear);
    if (id === 'gaiki') gaikiBody(body, !!gear.rear);
    else if (['bull', 'bullet', 'spartan', 'phalanx'].includes(id)) powerKit(body, front, id);
    else if (['mirage', 'phantom', 'mach'].includes(id)) aeroKit(body, front, id);
    else if (!cupKit(body, front, gear)) rivalKit(body, front, id);
  }
  undertray(body, gear);
  if (gear.weapon === 'BEAK_TRIDENT') {
    const rear = new Casting();
    trident(front, rear);
    return { body, front, rear, cell, wheel, axles, frontPivot: [0, 0.2, 0.5] };
  }
  if (gear.weapon === 'DRAGON_WEDGE_ROLLERS') dragonRollers(front);
  return { body, front, cell, wheel, axles, frontPivot: [0, 0.235, 0.55] };
}
