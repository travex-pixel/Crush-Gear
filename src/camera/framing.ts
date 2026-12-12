// Keep camera-space framing independent of display aspect and of either gear's heading.
import { Vector3 } from 'three';

const forward = new Vector3();
const right = new Vector3();
const up = new Vector3();
const delta = new Vector3();

export interface Subject {
  x: number;
  y: number;
  z: number;
}

export function fitSubjects(
  position: Vector3,
  target: Vector3,
  fov: number,
  aspect: number,
  subjects: readonly Subject[],
  radius: number,
): void {
  forward.subVectors(target, position);
  const distance = forward.length();
  forward.divideScalar(distance || 1);
  right.set(-forward.z, 0, forward.x).normalize();
  up.crossVectors(right, forward);
  const tanY = Math.tan((fov * Math.PI) / 360);
  const tanX = tanY * aspect;
  let required = distance;
  for (const body of subjects) {
    delta.set(body.x, body.y + 0.38, body.z).sub(target);
    const depth = delta.dot(forward);
    const h = (Math.abs(delta.dot(right)) + radius * Math.hypot(1, tanX)) / (tanX * 0.91);
    const v = (Math.abs(delta.dot(up)) + radius * Math.hypot(1, tanY)) / (tanY * 0.77);
    required = Math.max(required, h - depth, v - depth);
  }
  position.addScaledVector(forward, distance - required);
}
