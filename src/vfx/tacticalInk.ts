import type { GearState, World } from '../sim/types.ts';
import { suggestion } from '../sim/game/guidance.ts';
import { bankHeight, rimDistance } from '../sim/physics/bowlSdf.ts';
import type { Ink } from './projector.ts';

// The whole hull is projected so the marker clears the machine even in a top-down shot.
function playerTag(ink: Ink, w: World, launch: boolean) {
  const f = w.fighters[0];
  if (!ink.project(f.x, f.y + 0.46, f.z)) return;
  const x = ink.sx,
    c = ink.ctx;
  if (x < 28 || x > ink.w - 28) return;
  let top = ink.sy,
    bottom = ink.sy;
  for (let i = 0; i < 8; i++) {
    if (
      !ink.project(f.x + (i & 1 ? 0.87 : -0.87), f.y + (i & 2 ? 0.98 : 0), f.z + (i & 4 ? 0.87 : -0.87))
    )
      return;
    top = Math.min(top, ink.sy);
    bottom = Math.max(bottom, ink.sy);
  }
  const wide = ink.h < 480;
  const promptBand = ink.h * 0.06 + 32;
  const below = top < (wide ? 115 : 158) || (launch && Math.abs(top - 24 - ink.h * 0.36) < promptBand);
  const y = below ? bottom + 6 : top - 6;
  const labelY = y + (below ? 18 : -18);
  if (
    labelY > ink.h - (wide ? 92 : launch ? 174 : 132) ||
    (launch && Math.abs(labelY - ink.h * 0.36) < promptBand)
  )
    return;
  for (const r of w.fighters) {
    if (r === f || r.ko) continue;
    if (Math.hypot(r.x - f.x, r.z - f.z) < 2.9) return;
    if (ink.project(r.x, r.y + 0.46, r.z) && Math.abs(ink.sx - x) < 60 && Math.abs(ink.sy - labelY) < 51)
      return;
  }
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.globalAlpha = Math.min(1, 6 - w.time);
  c.scale(1, below ? -1 : 1);
  c.beginPath();
  c.moveTo(-20, -29);
  c.lineTo(24, -29);
  c.lineTo(20, -10);
  c.lineTo(10, -10);
  c.lineTo(0, 0);
  c.lineTo(-10, -10);
  c.lineTo(-24, -10);
  c.closePath();
  c.lineWidth = 2;
  c.strokeStyle = '#061c32';
  c.stroke();
  c.fillStyle = '#59edff';
  c.fill();
  c.beginPath();
  c.moveTo(-19, -27);
  c.lineTo(22, -27);
  c.lineTo(19, -11);
  c.lineTo(-22, -11);
  c.closePath();
  c.fillStyle = '#071f38';
  c.fill();
  if (below) c.scale(1, -1);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  c.font = 'italic 900 15px "Barlow Condensed", sans-serif';
  c.fillText('YOU', 0, below ? 19 : -19, 35);
  c.restore();
}

// Project each vertex onto the actual bank. Avoid long lines across the camera near plane.
function chevron(ink: Ink, f: GearState, yaw: number, dist: number, width: number, color: string) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw),
    c = ink.ctx;
  c.beginPath();
  for (let side = -1; side <= 1; side++) {
    const d = side ? dist - width * 0.68 : dist;
    const x = f.x + dx * d + side * dz * width,
      z = f.z + dz * d - side * dx * width;
    if (rimDistance(x, z) < 0 || !ink.project(x, bankHeight(x, z) + 0.05, z)) return;
    if (side === -1) c.moveTo(ink.sx, ink.sy);
    else c.lineTo(ink.sx, ink.sy);
  }
  c.strokeStyle = '#10132ed6';
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 3.5;
  c.stroke();
}

export function tacticalInk(ink: Ink, w: World, launch: boolean, reduced: boolean, hideTag: boolean) {
  const f = w.fighters[0];
  if (f.ai || f.ko || f.clash || f.phase || f.rim || f.airborne) return;
  if (f.inverted) {
    if (f.surgeHeld && Math.hypot(f.vx, f.vz) > 0.4) {
      ink.ctx.save();
      chevron(ink, f, Math.atan2(f.vx, f.vz), 1.7, 0.45, '#50edff');
      ink.ctx.restore();
    }
    return;
  }
  if (w.time < 6 && !hideTag) playerTag(ink, w, launch);
  if (launch) return;
  const rival = w.fighters[f.target];
  if (!rival || rival.ko || rival.clash || rival.rim || rival.inverted) return;
  const distance = Math.hypot(f.x - rival.x, f.z - rival.z);
  if (distance < 2.65) return;
  if (rival.target === f.id && rival.telegraph > 0 && !rival.phase) {
    const tip = Math.min(
      distance - 0.95,
      reduced ? 2.1 : 1.75 + 0.8 * Math.min(1, rival.telegraph / 0.32),
    );
    ink.ctx.save();
    chevron(ink, rival, rival.yaw, tip, 0.42, '#ff443b');
    if (tip > 2) chevron(ink, rival, rival.yaw, tip - 0.42, 0.32, '#ffbe79');
    ink.ctx.restore();
  } else if (distance < 8 && suggestion(w)?.key === 'dash') {
    // Amber lock brackets share the exact legal punish/flank window with guidance.
    const a = Math.atan2(f.z - rival.z, f.x - rival.x);
    const c = ink.ctx;
    c.save();
    c.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      let pen = false;
      for (let i = -4; i <= 4; i++) {
        const angle = a + side * 0.79 + i * 0.085;
        const x = rival.x + 1.35 * Math.cos(angle),
          z = rival.z + 1.35 * Math.sin(angle);
        if (rimDistance(x, z) < 0 || !ink.project(x, bankHeight(x, z) + 0.05, z)) {
          pen = false;
          continue;
        }
        if (pen) c.lineTo(ink.sx, ink.sy);
        else c.moveTo(ink.sx, ink.sy);
        pen = true;
      }
    }
    c.strokeStyle = '#4a2708cd';
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = '#ffbe28';
    c.lineWidth = 3.5;
    c.stroke();
    c.restore();
  }
}
