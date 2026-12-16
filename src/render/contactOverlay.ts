import { Vector3, type Camera } from 'three';
import { contactProfile, contactYaw } from '../sim/physics/contact.ts';
import type { World } from '../sim/types.ts';

const point = new Vector3();
const colors = { front: '#ffe052', chassis: '#ffffff', wheel: '#35f3ff', rear: '#fc79ed' };
// Optional inspection pass. Projects the simulation's actual collision discs,
// including the angular pose of an active Spin. Never writes to the world.
export function drawContacts(w: World, canvas: HTMLCanvasElement, camera: Camera) {
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.resetTransform();
  ctx.lineWidth = Math.max(1, canvas.height / 560);
  for (const f of w.fighters) {
    if (f.ko) continue;
    const a = contactYaw(f),
      c = Math.cos(a),
      s = Math.sin(a);
    for (const p of contactProfile(f).parts) {
      const x = f.x + c * p.x + s * p.z,
        z = f.z + c * p.z - s * p.x;
      ctx.strokeStyle = colors[p.kind];
      ctx.beginPath();
      for (let j = 0; j <= 24; j++) {
        const v = (j * Math.PI) / 12;
        point.set(x + Math.sin(v) * p.r, f.y + 0.26, z + Math.cos(v) * p.r).project(camera);
        if (point.z > 1 || point.z < -1) break;
        ctx.lineTo((1 + point.x) * canvas.width * 0.5, (1 - point.y) * canvas.height * 0.5);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
