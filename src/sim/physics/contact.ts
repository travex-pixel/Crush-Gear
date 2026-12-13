import type { GearState } from '../types.ts';
export interface ContactPoint {
  x: number;
  z: number;
  nx: number;
  nz: number;
  depth: number;
}
export interface MovingBody {
  x: number;
  z: number;
  vx: number;
  vz: number;
}
export function discContact(
  a: MovingBody,
  b: MovingBody,
  radiusA: number,
  radiusB: number,
  out?: ContactPoint,
): ContactPoint | null {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const square = dx * dx + dz * dz,
    radii = radiusA + radiusB;
  if (square >= radii * radii) return null;
  const distance = Math.sqrt(square);
  // For perfect coincidence, prefer the incoming line of travel over a fixed
  // world direction. Two bodies at rest still have a defined separation axis.
  const relativeX = a.vx - b.vx,
    relativeZ = a.vz - b.vz;
  const speed = Math.hypot(relativeX, relativeZ);
  const nx = distance > 1e-7 ? dx / distance : speed > 1e-7 ? relativeX / speed : 1;
  const nz = distance > 1e-7 ? dz / distance : speed > 1e-7 ? relativeZ / speed : 0;
  const depth = radii - distance;
  const result = out || { x: 0, z: 0, nx: 0, nz: 0, depth: 0 };
  result.nx = nx;
  result.nz = nz;
  result.depth = depth;
  result.x = a.x + nx * (radiusA - depth / 2);
  result.z = a.z + nz * (radiusA - depth / 2);
  return result;
}

// Convex front profiles in ring units. Long tips need alignment, saws and
// horns can make earlier contact off-axis. The rear chassis is shared.
export function support(f: GearState, n: number) {
  const hull = 0.74 + 0.48 * Math.abs(n);
  if (n < 0) return hull;
  switch (f.gear.weapon) {
    case 'BEAK_SWORD':
    case 'TORNADO_DRILL':
      return hull + 0.31 * n * n;
    case 'BEAK_TRIDENT':
    case 'SHUANGYAREN':
      return hull + 0.25 * n;
    case 'RUMBLE_HORN':
    case 'QUAKE_HORN':
    case 'VIBRATION_SHIELD':
    case 'DRAGON_WEDGE_ROLLERS':
      return hull + Math.min(1, n * 4) * (0.2 + 0.16 * n * (1 - n));
    case 'SINGLE_BUZZ_SAW':
    case 'SPIN_SAW':
    case 'DOUBLE_UZZ_SAW':
      return hull + Math.min(1, n * 4) * (0.2 + (f.vt === 'REAR_SPIN' ? 0.14 * (1 - n) : 0));
    default:
      return hull + 0.17 * n;
  }
}

// Collision dimensions are shared by stock, painted and imported rigs. Positions
// are in the carrier's local frame (+Z nose, +X right). Several overlapping
// small circles approximate a swept edge without replacing it with one big hull.
export type ContactKind = 'front' | 'wheel' | 'chassis' | 'rear';
export interface ContactPart {
  readonly kind: ContactKind;
  readonly x: number;
  readonly z: number;
  readonly r: number;
}
export interface WeaponDefinition {
  readonly action: 'pierce' | 'lift' | 'grind' | 'hook' | 'shield' | 'wedge';
  readonly parts: readonly ContactPart[];
}
export interface ContactProfile {
  readonly parts: readonly ContactPart[];
  readonly weapon: WeaponDefinition;
}
function nose(
  action: WeaponDefinition['action'],
  ...sections: [number, number, number][]
): WeaponDefinition {
  const parts: ContactPart[] = [];
  for (const [x, z, r] of sections) {
    parts.push({ kind: 'front', x, z, r });
    if (x) parts.push({ kind: 'front', x: -x, z, r });
  }
  return { action, parts };
}
const tools: Record<string, WeaponDefinition> = {
  BEAK_SWORD: nose('pierce', [0, 1.4, 0.13], [0, 1.19, 0.15], [0, 0.97, 0.18], [0.205, 0.74, 0.162]),
  BEAK_TRIDENT: nose(
    'pierce',
    [0, 1.33, 0.14],
    [0, 1.1, 0.17],
    [0.235, 0.68, 0.14],
    [0, 0.92, 0.153],
    [0, 0.78, 0.21],
  ),
  DRAGON_WEDGE_ROLLERS: nose(
    'lift',
    [0, 1.26, 0.16],
    [0, 0.997, 0.22],
    [0.254, 0.93, 0.177],
    [0.485, 0.93, 0.167],
    [0, 0.684, 0.19],
  ),
  RUMBLE_HORN: nose('lift', [0, 1.2, 0.22], [0.265, 1.17, 0.205], [0.395, 0.963, 0.19], [0, 0.8, 0.26]),
  QUAKE_HORN: nose(
    'lift',
    [0.243, 1.235, 0.185],
    [0, 1.08, 0.224],
    [0.34, 0.935, 0.21],
    [0, 0.737, 0.22],
  ),
  SPIN_SAW: nose('grind', [0, 1.073, 0.347], [0, 0.72, 0.21]),
  DOUBLE_UZZ_SAW: nose('grind', [0.284, 1.14, 0.28], [0, 0.795, 0.251]),
  SINGLE_BUZZ_SAW: nose('grind', [0, 1.1, 0.32], [0.185, 0.813, 0.211]),
  TORNADO_DRILL: nose('pierce', [0, 1.41, 0.12], [0, 1.21, 0.163], [0, 0.951, 0.245], [0, 0.698, 0.22]),
  TENSHOUGEKI: nose('hook', [0.202, 1.24, 0.15], [0.286, 0.997, 0.198], [0, 0.771, 0.262]),
  SHUANGYAREN: nose(
    'hook',
    [0.26, 1.33, 0.14],
    [0.399, 1.095, 0.17],
    [0.326, 0.842, 0.18],
    [0, 0.716, 0.216],
  ),
  FORMULA_WEDGE: nose(
    'wedge',
    [0, 1.21, 0.18],
    [0.279, 1.203, 0.182],
    [0.539, 1.184, 0.164],
    [0, 0.93, 0.14],
    [0, 0.73, 0.152],
  ),
  VIBRATION_SHIELD: nose('shield', [0, 1.114, 0.306], [0.277, 1.018, 0.291], [0, 0.758, 0.24]),
};
const profiles = new WeakMap<GearState['gear'], Map<GearState['wheel'], ContactProfile>>();
export function contactProfile(f: GearState): ContactProfile {
  const { gear, wheel } = f;
  let variants = profiles.get(gear);
  if (!variants) profiles.set(gear, (variants = new Map()));
  let p = variants.get(wheel);
  if (!p) {
    const weapon = tools[gear.weapon];
    if (!weapon) throw Error('Unknown contact profile ' + gear.weapon);
    const parts: ContactPart[] = [...weapon.parts];
    const x = gear.id === 'eagle' || gear.id === 'black' ? 0.521 : gear.id === 'phoenix' ? 0.481 : 0.49;
    const hub = wheel === 'WIDE_GRIP' ? 0.26 : wheel === 'HIGH_SPEED_SPIKE' ? 0.216 : 0.235;
    for (const side of [-1, 1]) {
      for (const z of [-0.335, 0.335]) parts.push({ kind: 'wheel', x: side * x, z, r: hub });
    }
    // Bearing plates bridge the two wheel mounts and catch a blade passing
    // directly between the tyres. Keep them inside the outer wheel radius.
    for (const side of [-1, 1]) parts.push({ kind: 'chassis', x: side * 0.381, z: 0, r: 0.2 });
    parts.push(
      { kind: 'chassis', x: 0, z: 0.385, r: 0.38 },
      { kind: 'chassis', x: 0, z: 0, r: 0.49 },
      { kind: 'chassis', x: 0, z: -0.397, r: 0.406 },
      { kind: 'chassis', x: 0, z: -0.703, r: 0.305 },
    );
    if (gear.rear === 'REAR_WING_BLADE')
      parts.push(
        { kind: 'rear', x: 0, z: -1.114, r: 0.178 },
        { kind: 'rear', x: 0.202, z: -0.918, r: 0.163 },
        { kind: 'rear', x: -0.202, z: -0.918, r: 0.163 },
      );
    if (gear.rear === 'REAR_BOOSTER')
      for (const side of [-1, 1]) parts.push({ kind: 'rear', x: side * 0.251, z: -1.028, r: 0.158 });
    if (gear.rear === 'REAR_TIGER_TAIL') parts.push({ kind: 'rear', x: 0, z: -1.083, r: 0.137 });
    p = { weapon, parts };
    variants.set(wheel, p);
  }
  return p;
}

export interface ComponentContact extends ContactPoint {
  aPart: ContactKind;
  bPart: ContactKind;
  time: number;
}
export interface ContactPose {
  x: number;
  z: number;
  yaw: number;
}
export function contactYaw(f: GearState) {
  return f.yaw + (f.spinYaw ?? 0);
}

const staticPoint: ComponentContact = {
  x: 0,
  z: 0,
  nx: 0,
  nz: 0,
  depth: 0,
  aPart: 'chassis',
  bPart: 'chassis',
  time: 0,
};
const sweptPoint = { ...staticPoint };
class Sweep {
  x = new Float64Array(24);
  z = new Float64Array(24);
  dx = new Float64Array(24);
  dz = new Float64Array(24);
  prepare(f: GearState, parts: readonly ContactPart[], start?: ContactPose) {
    const angle = contactYaw(f),
      prev = start?.yaw ?? angle;
    const s0 = Math.sin(prev),
      c0 = Math.cos(prev),
      s = Math.sin(angle),
      c = Math.cos(angle);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const x = (this.x[i] = (start?.x ?? f.x) + c0 * p.x + s0 * p.z);
      const z = (this.z[i] = (start?.z ?? f.z) + c0 * p.z - s0 * p.x);
      this.dx[i] = f.x + c * p.x + s * p.z - x;
      this.dz[i] = f.z + c * p.z - s * p.x - z;
    }
  }
}
const A = new Sweep(),
  B = new Sweep();
// Borrowed until the next call. Omit the previous transforms for static
// queries. Motion of each region is approximated by the chord of one 60 Hz
// step, then a quadratic solves the first contact along the relative path.
export function componentContact(
  a: GearState,
  b: GearState,
  pad = 0,
  fromA?: ContactPose,
  fromB?: ContactPose,
): ComponentContact | null {
  const scratch = fromA || fromB ? sweptPoint : staticPoint;
  const x = b.x - a.x,
    z = b.z - a.z;
  const maxTravel =
    3.18 +
    pad +
    Math.abs((fromA?.x ?? a.x) - a.x) +
    Math.abs((fromA?.z ?? a.z) - a.z) +
    Math.abs((fromB?.x ?? b.x) - b.x) +
    Math.abs((fromB?.z ?? b.z) - b.z);
  if (x * x + z * z > maxTravel * maxTravel) return null;
  const pa = contactProfile(a).parts,
    pb = contactProfile(b).parts;
  A.prepare(a, pa, fromA);
  B.prepare(b, pb, fromB);
  let earliest = 2,
    deepest = -1;
  for (let i = 0; i < pa.length; i++) {
    for (let j = 0; j < pb.length; j++) {
      const r = pa[i].r + pb[j].r + pad;
      const dx = B.x[j] - A.x[i],
        dz = B.z[j] - A.z[i],
        vx = B.dx[j] - A.dx[i],
        vz = B.dz[j] - A.dz[i];
      if (Math.abs(dx) > r + Math.abs(vx) || Math.abs(dz) > r + Math.abs(vz)) continue;
      const d2 = dx * dx + dz * dz;
      let t = 0;
      if (d2 > r * r) {
        if (earliest === 0) continue;
        const bdot = dx * vx + dz * vz;
        if (bdot >= 0) continue;
        const v2 = vx * vx + vz * vz;
        const disc = bdot * bdot - v2 * (d2 - r * r);
        if (disc < 0) continue;
        t = (-bdot - Math.sqrt(disc)) / v2;
        if (t > 1 || t > earliest) continue;
      }
      const hx = dx + vx * t,
        hz = dz + vz * t;
      const len = Math.sqrt(hx * hx + hz * hz);
      let nx: number, nz: number;
      // An already overlapping pair can have crossed centres, particularly
      // after a recovery or a snapshot restore. Never push one hull through the other.
      if (len < 1e-7 || (t === 0 && hx * x + hz * z < 0)) {
        const d = Math.sqrt(x * x + z * z);
        nx = d < 1e-7 ? 1 : x / d;
        nz = d < 1e-7 ? 0 : z / d;
      } else {
        nx = hx / len;
        nz = hz / len;
      }
      // Resolve only the remaining distance through the contact plane. A pair
      // that was overlapped but has since separated needs no impulse.
      const depth = r - ((dx + vx) * nx + (dz + vz) * nz);
      if (depth < -1e-8 || (t === earliest && depth <= deepest)) continue;
      earliest = t;
      deepest = depth;
      const arm = pa[i].r + (pad - (r - len)) * 0.5;
      scratch.x = A.x[i] + t * A.dx[i] + arm * nx;
      scratch.z = A.z[i] + t * A.dz[i] + arm * nz;
      scratch.nx = nx;
      scratch.nz = nz;
      scratch.aPart = pa[i].kind;
      scratch.bPart = pb[j].kind;
      scratch.time = t;
      scratch.depth = Math.max(0, depth);
    }
  }
  return earliest <= 1 ? scratch : null;
}
