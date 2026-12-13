import { cue } from '../sim/combat/choreography.ts';
import type { GearState } from '../sim/types.ts';
import type { Ink } from './projector.ts';
const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** All geometry here lives in deck coordinates, including the corkscrews on the airborne strikes. */
export function signatureInk(ink: Ink, f: GearState, target: GearState | undefined, time: number) {
  // Models with an authored spirit receive depth-tested 3D effects.
  if (!f.phase || f.phase === 'RECOVERY' || cue(f)) return;
  const name = (f.signature || f.gear.moves[f.moveIndex] || '').toLowerCase();
  const { x, z } = f,
    y = f.y + 0.16;
  const rightX = Math.cos(f.yaw),
    rightZ = -Math.sin(f.yaw);
  const foreX = Math.sin(f.yaw),
    foreZ = Math.cos(f.yaw);
  const hot = f.phase === 'STRIKE' || f.phase === 'HITSTOP' || f.phase === 'APEX';
  const strength = hot ? 1 : 0.38;
  const turn = time * 6;
  const enemy = target ?? f;
  if (/sword|shining|phoenix/.test(name)) {
    const length = hot ? 4.7 : 1.6;
    // Tapering blade of light and a pair of feather vanes, following the actual air arc.
    ink.trace(
      4,
      (n) => {
        const i = Math.round(4 * n),
          side = [0, -0.28, 0, 0.28, 0][i],
          dy = [0, 0.8, length, 0.8, 0][i];
        ink.project(
          x + foreX * (1 + dy * 0.23) + rightX * side,
          y + 0.35 + dy,
          z + foreZ * (1 + dy * 0.23) + rightZ * side,
        );
      },
      '#ffb31e',
      1,
      0.82 * strength,
      true,
    );
    ink.line(
      x + foreX,
      y + 0.4,
      z + foreZ,
      x + foreX * (1 + length * 0.23),
      y + 0.35 + length,
      z + foreZ * (1 + length * 0.23),
      '#fffaf0',
      2,
      0.95 * strength,
    );
    if (hot) {
      ink.ring(x + foreX, y + 0.32, z + foreZ, 1.35, '#ffbd38', 2.8, 0.9, turn, 5.3);
      for (const offset of [0, Math.PI])
        ink.trace(
          18,
          (n) => {
            const r = (1 - n) * 0.52,
              angle = offset + turn + n * Math.PI * 2.4;
            ink.project(
              x + foreX * (1 + 0.23 * n * length) + Math.cos(angle) * r,
              y + 0.35 + n * length,
              z + foreZ * (1 + 0.23 * n * length) + Math.sin(angle) * r,
            );
          },
          '#ffce52',
          1.7,
          0.9,
        );
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const span = side * (1.3 + i * 0.22),
          sweep = 0.75 + i * 0.32;
        ink.line(
          x + rightX * 0.3 * side,
          y + 0.4,
          z + rightZ * 0.3 * side,
          x + rightX * span - foreX * sweep,
          y + 1.1 + i * 0.12,
          z + rightZ * span - foreZ * sweep,
          '#ffc84f',
          2.1,
          strength * 0.65,
        );
      }
  } else if (/dragon/.test(name)) {
    const cx = enemy.x,
      cz = enemy.z,
      cy = enemy.y + 0.04;
    ink.ring(cx, cy, cz, 2.65, '#ebc660', 1.4, 0.75 * strength);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 0.25;
      for (let k = 0; k < 3; k++) {
        const radius = 2.15 + k * 0.15;
        if ((i >> k) & 1) {
          ink.ring(cx, cy, cz, radius, '#fff3a8', 2, 0.74 * strength, a + 0.09, 0.19);
          ink.ring(cx, cy, cz, radius, '#fff3a8', 2, 0.74 * strength, a + 0.35, 0.19);
        } else ink.ring(cx, cy, cz, radius, '#ffd16a', 2, 0.74 * strength, a + 0.09, 0.45);
      }
    }
    if (hot)
      for (let i = 0; i < (name.includes('multi') ? 3 : 1); i++)
        ink.trace(
          26,
          (n) => {
            const a = turn + n * TAU + (i * TAU) / 3,
              r = Math.sin(n * Math.PI) * 1.45;
            ink.project(
              mix(x, cx, n) + Math.cos(a) * r,
              mix(y, cy, n) + 0.35 + r * 0.78,
              mix(z, cz, n) + Math.sin(a) * r,
            );
          },
          i === 1 ? '#ffe493' : '#4de8d1',
          3,
          0.88,
        );
  } else if (/hurricane|tornado|slam/.test(name)) {
    for (let i = 0; i < 3; i++)
      ink.trace(
        32,
        (n) => {
          const a = turn * 1.6 + n * TAU * 1.2 + (i * TAU) / 3,
            r = 0.5 + n * (hot ? 1.55 : 0.68);
          ink.project(x + Math.cos(a) * r, y + n * 2.6, z + Math.sin(a) * r);
        },
        i === 1 ? '#e7faf9' : '#76bac8',
        2,
        strength * (1 - i * 0.12),
      );
  } else if (/spinner|inferno/.test(name)) {
    for (let i = 0; i < 3; i++) {
      const r = 0.95 + i * 0.37 + Math.sin(turn) * 0.04;
      ink.ring(
        x,
        y + i * 0.2,
        z,
        r,
        i % 2 ? '#ffce60' : '#ff7335',
        3 - i * 0.4,
        strength,
        turn + i * 2,
        4.8,
      );
    }
  } else if (/tiger|killer paw/.test(name)) {
    for (let i = -1; i <= 1; i++)
      ink.trace(
        12,
        (n) => {
          const side = i * 0.31 + (n - 0.5) * 1.3,
            depth = 0.2 + 3.7 * n;
          ink.project(
            x + foreX * depth + rightX * side,
            y + 0.38 + Math.sin(n * Math.PI) * 0.8,
            z + foreZ * depth + rightZ * side,
          );
        },
        i === 0 ? '#fff8b5' : '#ffb53d',
        3,
        strength,
      );
  } else if (/kougessen/.test(name)) {
    const cx = enemy.x,
      cz = enemy.z;
    for (let i = -2; i <= 2; i++) {
      ink.line(
        cx + i * 0.65,
        enemy.y + 0.05,
        cz - 1.45,
        cx + i * 0.65,
        enemy.y + 0.05,
        cz + 1.45,
        '#6cf595',
        1,
        0.68 * strength,
      );
      ink.line(
        cx - 1.45,
        enemy.y + 0.05,
        cz + i * 0.65,
        cx + 1.45,
        enemy.y + 0.05,
        cz + i * 0.65,
        '#6cf595',
        1,
        0.68 * strength,
      );
    }
    ink.line(x, y + 0.4, z, cx, enemy.y + 0.23, cz, '#b8ffae', 2, 0.9 * strength);
  } else if (/slipstream|mach|apex/.test(name)) {
    for (let i = 0; i < 3; i++)
      ink.trace(
        32,
        (n) => {
          const a = n * TAU,
            depth = -0.7 - i * 0.95 - ((time * 5) % 1),
            r = 0.55 + i * 0.25;
          ink.project(
            x + foreX * depth + rightX * Math.cos(a) * r,
            y + 0.35 + Math.sin(a) * r,
            z + foreZ * depth + rightZ * Math.cos(a) * r,
          );
        },
        i === 0 ? '#fffbe1' : '#8fe4fa',
        1.8,
        strength * (1 - i * 0.22),
      );
  } else if (/upper/.test(name)) {
    for (let i = 0; i < 3; i++)
      ink.trace(
        18,
        (n) => {
          const a = turn + n * 3 + (i * TAU) / 3,
            r = 1.1 - n * 0.65;
          ink.project(
            x + foreX + Math.cos(a) * r,
            y + 0.3 + n * (hot ? 4 : 1.5),
            z + foreZ + Math.sin(a) * r,
          );
        },
        '#d0e8ff',
        2.4,
        strength,
      );
  }
}
