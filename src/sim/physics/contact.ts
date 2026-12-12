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
