import * as T from 'three';
import type { Arena, World } from '../sim/types.ts';
import type { SimEvent } from '../sim/events.ts';
import {
  ARENA_RADIUS as R,
  BANK_START,
  BANK_HEIGHT,
  SPINE_HALF as S,
  bankHeight,
  bankNormal,
} from '../sim/physics/bowlSdf.ts';
import {
  ROLLER_HALF_LENGTH,
  ROLLER_RADIUS,
  ROLLER_HEIGHT,
  rollerAngle,
  bumpers,
  BUMPER_RADIUS,
  bumperHeight,
  speedStrips,
  STRIP_HALF_LENGTH,
  STRIP_HALF_WIDTH,
  BLOCK_HALF_WIDTH,
  BLOCK_HEIGHT,
} from '../sim/data/hazards.ts';
import { asset } from './assetManifest.ts';
import { CrestIgnition, stadiumLED } from './venueEffects.ts';
import { VenueBatch } from './venueBatch.ts';

const TAU = Math.PI * 2,
  W = 2 * (R + S),
  D = 2 * R;
type Point = [number, number];
type Palette = {
  sky: number;
  ground: number;
  frame: number;
  steel: number;
  light: number;
  accent: number;
  deck: string;
  ink: string;
  edge: string;
  paper: string;
};
const palettes: Record<string, Palette> = {
  tobita: {
    sky: 0xbed3d9,
    ground: 0x647779,
    frame: 0x284852,
    steel: 0x829695,
    light: 0xffebc5,
    accent: 0xe45d36,
    deck: '#e0dcc6',
    ink: '#275869',
    edge: '#8eafa5',
    paper: '#d44c32',
  },
  manganji: {
    sky: 0x432536,
    ground: 0x343846,
    frame: 0x282f40,
    steel: 0x5f6371,
    light: 0xffcb9a,
    accent: 0xfa5034,
    deck: '#7f8c9b',
    ink: '#2d3444',
    edge: '#536377',
    paper: '#b8342b',
  },
  illusion: {
    sky: 0x27223e,
    ground: 0x383a54,
    frame: 0x443951,
    steel: 0x8a81a2,
    light: 0xefddff,
    accent: 0xa986ff,
    deck: '#d3cad9',
    ink: '#50456f',
    edge: '#947ea7',
    paper: '#734f9b',
  },
  asia: {
    sky: 0x3c4550,
    ground: 0x453738,
    frame: 0x682f31,
    steel: 0xa18a6c,
    light: 0xffdbab,
    accent: 0x3ef0cb,
    deck: '#d4c9a8',
    ink: '#534c42',
    edge: '#939c83',
    paper: '#ad462f',
  },
  world: {
    sky: 0x101b30,
    ground: 0x24323d,
    frame: 0x273847,
    steel: 0x798999,
    light: 0xe2f0ff,
    accent: 0x63d1fa,
    deck: '#c2cbd1',
    ink: '#344659',
    edge: '#8193a1',
    paper: '#286c97',
  },
};
function seeded(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function outline(radius: number): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 36;
    pts.push([S + radius * Math.cos(a), radius * Math.sin(a)]);
  }
  for (let i = 1; i < 12; i++) pts.push([S - (2 * S * i) / 12, radius]);
  for (let i = 0; i <= 36; i++) {
    const a = Math.PI / 2 + (Math.PI * i) / 36;
    pts.push([-S + radius * Math.cos(a), radius * Math.sin(a)]);
  }
  for (let i = 1; i < 12; i++) pts.push([-S + (2 * S * i) / 12, -radius]);
  return pts;
}
function ridingSurface() {
  const pos: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const rings = [
    0,
    BANK_START,
    ...Array.from({ length: 12 }, (_, i) => BANK_START + ((R - BANK_START) * (i + 1)) / 12),
  ];
  for (let row = 0; row < rings.length; row++) {
    const p = outline(rings[row]),
      n = p.length;
    for (let i = 0; i < n; i++) {
      const [x, z] = p[i],
        v = bankNormal(x, z);
      pos.push(x, bankHeight(x, z), z);
      normal.push(v.x, v.y, v.z);
      uv.push(0.5 + x / W, 0.5 - z / D);
      if (row) {
        const a = (row - 1) * n + i,
          b = (row - 1) * n + ((i + 1) % n);
        index.push(a, b, a + n, b, b + n, a + n);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
function rubRail(
  batch: VenueBatch,
  r: number,
  y: number,
  h: number,
  d: number,
  color: number,
  alternate?: number,
) {
  const pts = outline(r);
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i],
      [nx, nz] = pts[(i + 1) % pts.length];
    batch.box(
      (x + nx) / 2,
      y,
      (z + nz) / 2,
      d,
      h,
      Math.hypot(nx - x, nz - z) + 0.035,
      alternate && i % 12 < 3 ? alternate : color,
      Math.atan2(nx - x, nz - z),
    );
  }
}
function deckArt(arena: Arena, colors: Palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const c = canvas.getContext('2d')!,
    px = canvas.width / W,
    pz = canvas.height / D;
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(px, pz);
  const rand = seeded(arena.id.charCodeAt(0) * 539);
  c.fillStyle = colors.deck;
  c.fillRect(-W / 2, -D / 2, W, D);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,255,245,.12)' : 'rgba(24,34,39,.06)';
    c.fillRect((rand() - 0.5) * W, (rand() - 0.5) * D, 0.015 + rand() * 0.065, 0.01 + rand() * 0.013);
  }
  // Painted panel seams follow the direction of the driving surface. Fine
  // brushed scuffs catch light outside the central championship insignia.
  c.save();
  c.strokeStyle = 'rgba(64,73,70,.24)';
  c.lineWidth = 0.023;
  for (const x of [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6]) {
    for (const sign of [-1, 1]) {
      c.beginPath();
      c.moveTo(x, sign * 8.8);
      c.lineTo(x, sign * (4.1 + Math.abs(x) * 0.09));
      c.stroke();
      const z = 4.7 + Math.abs(x) * 0.09;
      c.fillStyle = 'rgba(32,44,47,.46)';
      for (const d of [-0.11, 0.11]) {
        c.beginPath();
        c.arc(x + d, sign * z, 0.032, 0, TAU);
        c.fill();
      }
    }
  }
  c.restore();
  const shade = c.createRadialGradient(-1.2, -1, 1, 1.8, 0.5, 15);
  shade.addColorStop(0, 'rgba(255,254,228,.22)');
  shade.addColorStop(0.6, 'rgba(75,91,104,0)');
  shade.addColorStop(1, 'rgba(30,46,66,.33)');
  c.fillStyle = shade;
  c.fillRect(-W / 2, -D / 2, W, D);
  const trace = (r: number, stroke: string, width: number) => {
    c.beginPath();
    outline(r).forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
    c.closePath();
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  };
  trace(R - 0.98, colors.edge, 1.9);
  trace(R - 0.26, colors.ink, 0.065);
  trace(R - 0.12, colors.paper, 0.17);
  trace(BANK_START, colors.ink, 0.052);
  trace(BANK_START + 0.13, colors.deck, 0.045);
  c.save();
  c.globalAlpha = 0.37;
  for (const r of [2.55, 5.4, 7.55]) trace(r, colors.ink, 0.025);
  for (let i = 0; i < 80; i++) {
    const a = rand() * TAU,
      x = (rand() - 0.5) * 23,
      z = (rand() - 0.5) * 14,
      r = 0.24 + rand() * 1.8;
    c.lineWidth = 0.015 + rand() * 0.06;
    c.strokeStyle = 'rgba(42,44,46,.26)';
    c.beginPath();
    c.arc(x, z, r, a, a + 0.13 + rand() * 0.9);
    c.stroke();
  }
  c.restore();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 6.85, 0);
    c.scale(side, 1);
    c.strokeStyle = colors.paper;
    c.lineWidth = 0.105;
    c.beginPath();
    c.moveTo(-0.1, -1.45);
    c.lineTo(0.75, -1.45);
    c.lineTo(0.75, 1.45);
    c.lineTo(-0.1, 1.45);
    c.stroke();
    c.restore();
  }
  const inner = outline(R - 0.58),
    outer = outline(R - 0.81);
  for (let i = 0; i < inner.length; i++) {
    const [x, z] = inner[i],
      [nx, nz] = outer[i];
    c.strokeStyle = colors.ink;
    c.lineWidth = i % 4 === 0 ? 0.08 : 0.026;
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(nx, nz);
    c.stroke();
  }
  function text(label: string, x: number, z: number, size: number, color: string, weight = 900) {
    c.save();
    c.translate(x, z);
    c.scale(1 / px, 1 / pz);
    c.font = `${weight} ${size * pz}px "Barlow Condensed",Arial,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(label, 0, 0);
    c.restore();
  }
  // A single alpha composite in *metres* keeps each 1:1 print square even
  // though the deck canvas and track have slightly different aspect ratios.
  const radius = arena.block ? 5.9 : 5.15;
  c.save();
  c.globalAlpha = arena.id === 'manganji' ? 0.9 : 0.72;
  c.drawImage(asset(arena.mural), -radius, -radius, 2 * radius, 2 * radius);
  c.restore();
  if (arena.id === 'illusion') {
    for (const p of bumpers) {
      c.beginPath();
      c.arc(p.x, p.z, BUMPER_RADIUS + 0.21, 0, TAU);
      c.lineWidth = 0.14;
      c.strokeStyle = colors.paper;
      c.stroke();
    }
  } else if (arena.id === 'world') {
    for (const strip of speedStrips) {
      c.save();
      c.translate(strip.x, strip.z);
      c.fillStyle = '#234563';
      c.fillRect(-STRIP_HALF_LENGTH, -STRIP_HALF_WIDTH, 2 * STRIP_HALF_LENGTH, 2 * STRIP_HALF_WIDTH);
      c.fillStyle = '#66deef';
      for (let n = -3; n <= 3; n++) {
        c.beginPath();
        c.moveTo(n * 0.28 - 0.1, -0.42);
        c.lineTo(n * 0.28 + 0.04, -0.42);
        c.lineTo(n * 0.28 + 0.19, 0.42);
        c.lineTo(n * 0.28 + 0.05, 0.42);
        c.fill();
      }
      c.restore();
    }
  }
  const venue = arena.name
    .toUpperCase()
    .replace(' CHAMPIONSHIP RING', '')
    .replace(' OBSTACLE RING', '')
    .replace(' RING', '');
  for (const sign of [-1, 1]) {
    c.save();
    c.rotate(sign === 1 ? 0 : Math.PI);
    text(venue, 0, 5.99, 0.4, colors.ink);
    c.restore();
  }
  return canvas;
}

// Side signage uses a square crest plus a venue wordmark in the 4:1 frame.
function venueSign(arena: Arena, colors: Palette) {
  const sign = document.createElement('canvas');
  sign.width = 1024;
  sign.height = 256;
  const c = sign.getContext('2d')!;
  const names: Record<string, [string, string]> = {
    tobita: ['TOBITA CLUB', 'HOME RING'],
    manganji: ['MANGANJI', 'TOWER ROOFTOP'],
    illusion: ['ILLUSION CUP', 'OBSTACLE RING'],
    asia: ['ASIA CUP', 'CHAMPIONSHIP RING'],
    world: ['WORLD CUP', 'FINALS DOME'],
  };
  const [venue, subtitle] = names[arena.id];
  c.fillStyle = new T.Color(colors.frame).getStyle();
  c.fillRect(0, 0, 1024, 256);
  c.fillStyle = colors.deck;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(315, 0);
  c.lineTo(235, 256);
  c.lineTo(0, 256);
  c.fill();
  c.drawImage(asset(arena.mural), 10, 6, 244, 244);
  c.transform(1, 0, -0.25, 1, 0, 0);
  c.fillStyle = new T.Color(colors.accent).getStyle();
  c.fillRect(310, 0, 11, 256);
  c.fillRect(330, 0, 5, 256);
  for (let i = 0; i < 4; i++) c.fillRect(936 + 24 * i, 182, 16, 31);
  c.fillStyle = '#fffaf0';
  c.font = '900 116px "Barlow Condensed",sans-serif';
  c.fillText(venue, 367, 143, 653);
  c.fillStyle = colors.deck;
  c.font = '800 39px "Barlow Condensed",sans-serif';
  c.fillText(subtitle, 375, 211, 542);
  return sign;
}

// 12 inward-facing, flush-mounted displays surround the ring. Each panel
// receives exactly one 8:1 tile, so the UV scroll stays in sync at the seams.
function perimeter(ribbon: VenueBatch, structure: VenueBatch, p: Palette) {
  const width = S * 2;
  const delta = Math.PI / 5;
  const r = S / Math.tan(delta / 2);
  function segment(x: number, z: number, yaw: number) {
    ribbon.panel(x, 1.17, z, width - 0.08, (width - 0.08) / 8, yaw);
    structure.box(
      x - Math.sin(yaw) * 0.13,
      0.41,
      z - Math.cos(yaw) * 0.13,
      width,
      2.66,
      0.2,
      p.frame,
      yaw,
    );
  }
  for (const sign of [-1, 1]) {
    segment(0, r * sign, sign < 0 ? 0 : Math.PI);
    for (let i = -2; i <= 2; i++) {
      const a = i * delta + (sign < 0 ? Math.PI : 0);
      segment(sign * S + r * Math.cos(a), r * Math.sin(a), -Math.PI / 2 - a);
    }
  }
}

// Stadium cutaway: remove only the near-side architecture that can sit between
// an external camera and the bowl. The live track and background stands persist.
function clearSightline<TMat extends T.Material>(material: TMat): TMat {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStructureWorld;')
      .replace(
        '#include <project_vertex>',
        'vStructureWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStructureWorld;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
     float cameraR=length(cameraPosition.xz);
     float nearSide=dot(vStructureWorld.xz,cameraPosition.xz/max(.01,cameraR));
     float offDeck=length(vStructureWorld.xz-vec2(clamp(vStructureWorld.x,-4.,4.),0.));
     if(cameraR>8.5 && nearSide>8. && nearSide < cameraR+1.4 && offDeck>9.22 && vStructureWorld.y>0.7) discard;
   `,
      );
  };
  return material;
}

function clubHall(s: VenueBatch, l: VenueBatch, p: Palette) {
  // Tobita's training hall has sprung timber bleachers, trophy cabinets and tall
  // clerestory glazing, with the roof open over the ring for overhead viewing.
  for (const sign of [-1, 1]) {
    const z = sign * 18;
    s.box(0, 3.15, z, 46, 8.0, 0.5, 0x9baca8);
    s.box(0, 6.25, z - sign * 0.29, 44, 0.92, 0.14, p.frame);
    for (let i = -5; i <= 5; i++) {
      const x = i * 3.8;
      s.box(x, 4.3, z - sign * 0.32, 3.4, 2.7, 0.12, 0x597781);
      l.box(x, 4.5, z - sign * 0.41, 3.19, 2.22, 0.05, 0xc1e1e5);
      s.box(x, 4.5, z - sign * 0.46, 0.075, 2.4, 0.07, p.frame);
      s.box(x, 4.31, z - sign * 0.46, 3.25, 0.06, 0.07, p.frame);
      s.box(x, 8.7, sign * 15, 0.19, 0.32, 6.5, p.frame);
    }
    for (let row = 0; row < 3; row++)
      s.box(0, 0.35 + row * 0.46, sign * (13.6 + row * 0.95), 32, 0.22, 0.85, 0xb68c61);
    s.box(-10, 1.6, sign * 17.1, 5.0, 2.7, 0.4, 0x51646b);
    for (let i = 0; i < 5; i++) {
      s.cylinder(-11.6 + i * 0.8, 1.72, sign * 16.85, 0.18, 0.58, 0xdfad4d);
      l.box(-11.6 + i * 0.8, 1.37, sign * 16.68, 0.45, 0.1, 0.2, 0xd3ad67);
    }
  }
}
function clubEnds(s: VenueBatch, l: VenueBatch) {
  for (const sign of [-1, 1]) {
    const x = sign * 22.8;
    s.box(x, 3.1, 0, 0.5, 8.0, 36, 0x9fada9);
    s.box(x - sign * 0.29, 1, 0, 0.12, 2.0, 34.6, 0x637a7e);
    for (let i = -2; i <= 2; i++) {
      const z = i * 6.7;
      s.box(x - sign * 0.35, 4.5, z, 0.11, 2.5, 5.9, 0x577582);
      l.box(x - sign * 0.41, 4.5, z, 0.045, 2.2, 5.6, 0xb2d2d6);
      for (const row of [-1, 0, 1])
        s.box(x - sign * 0.46, 4.5, z + row * 1.53, 0.06, 2.3, 0.065, 0x5d7279);
      s.box(x - sign * 0.52, 6.55, z, 0.8, 0.45, 6.5, 0x466570);
    }
    for (const z of [-10, 10]) {
      s.box(x - sign * 0.43, 1.1, z, 0.15, 2.3, 1.5, 0x42555c);
      s.box(x - sign * 0.54, 1.55, z, 0.06, 0.8, 1.1, 0xa8bfc2);
    }
  }
}
function rooftop(s: VenueBatch, l: VenueBatch, p: Palette) {
  const rand = seeded(9602);
  s.box(0, -2.95, 0, 39, 2.8, 30, 0x252e42);
  for (let i = 0; i < 52; i++) {
    const a = (i * TAU) / 52 + 0.035 * rand(),
      r = 30 + rand() * 20,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const top = -4 + rand() * 15,
      w = 2 + rand() * 4,
      d = 2 + rand() * 3;
    s.box(x, top - 10, z, w, 20, d, i % 3 ? 0x1d2638 : 0x30344c);
    s.box(x, top + 0.12, z, w + 0.12, 0.2, d + 0.12, 0x344355);
    if (i % 5 === 0) {
      s.box(x, top + 1.35, z, 0.08, 2.7, 0.08, 0x647081);
      l.box(x, top + 2.7, z, 0.13, 0.1, 0.13, 0xff6657);
    }
    for (let row = 0; row < 8; row++) {
      const y = top - 0.65 - row * 0.88;
      for (let col = 0; col < 3; col++)
        if (rand() > 0.28) {
          const tint = rand() > 0.62 ? 0xb3a179 : 0x557c99;
          l.panel(
            x + (col - 1) * w * 0.27,
            y,
            z - Math.sign(z) * d * 0.505,
            w * 0.14,
            0.21,
            z < 0 ? 0 : Math.PI,
            tint,
          );
          l.panel(
            x - Math.sign(x) * w * 0.505,
            y,
            z + (col - 1) * d * 0.27,
            d * 0.15,
            0.21,
            x < 0 ? Math.PI / 2 : -Math.PI / 2,
            tint,
          );
        }
    }
  }
  // A tapered red broadcast mast above the roofline sets the skyline's scale.
  const towerX = -14,
    towerZ = -32;
  for (const sign of [-1, 1])
    for (const side of [-1, 1]) {
      s.beam(
        towerX + sign * 1.9,
        -1,
        towerZ + side * 1.9,
        towerX + sign * 0.35,
        12.6,
        towerZ + side * 0.35,
        0.22,
        0xb34c41,
      );
      s.beam(
        towerX + sign * 0.7,
        8.6,
        towerZ + side * 0.7,
        towerX - sign * 0.36,
        12.2,
        towerZ + side * 0.36,
        0.09,
        0xe3c6a4,
      );
    }
  s.box(towerX, 7.1, towerZ, 2.75, 0.67, 2.75, 0x6b5053);
  l.box(towerX, 7.35, towerZ, 2.72, 0.13, 2.72, 0xecb77c);
  s.cylinder(towerX, 13.15, towerZ, 0.12, 3.9, 0xb8a294);
  l.cylinder(towerX, 15.2, towerZ, 0.16, 0.18, 0xff6746);
  for (const x of [-17, 17])
    for (const z of [-12, 12]) {
      s.box(x, 3.15, z, 0.26, 9, 0.26, p.steel);
      l.box(x, 7.75, z, 0.3, 0.18, 0.3, 0xff4d46);
      s.beam(x, -1.3, z, x - Math.sign(x) * 2.2, 6.5, z, 0.12, p.frame);
    }
}
function stageHall(s: VenueBatch, l: VenueBatch, p: Palette, id: string) {
  const asia = id === 'asia',
    world = id === 'world';
  const count = world ? 24 : 16,
    rows = world ? 7 : 4;
  if (world || asia) {
    // Ring-shaped vaulted eaves leave an open well over the overhead camera.
    const profile = world
      ? [
          new T.Vector2(16.7, 15.2),
          new T.Vector2(21.4, 14.0),
          new T.Vector2(26.5, 11.6),
          new T.Vector2(32.6, 8.1),
        ]
      : [
          new T.Vector2(23.2, 7.6),
          new T.Vector2(25.5, 8.1),
          new T.Vector2(28.6, 9.65),
          new T.Vector2(30.3, 9.45),
        ];
    const roofSkin = new T.LatheGeometry(profile, world ? 64 : 24);
    s.add(roofSkin, world ? 0x334553 : 0x27504c, 0, 0, 0);
    roofSkin.dispose();
  }
  if (world) {
    for (let i = 0; i < 24; i++) {
      const a = (TAU * i) / 24,
        b = (TAU * (i + 1)) / 24,
        nx = Math.cos(a),
        nz = Math.sin(a);
      const edgeX = Math.cos(b) * 17.0,
        edgeZ = Math.sin(b) * 17.0;
      s.beam(nx * 32, 8.2, nz * 32, nx * 17.0, 15.0, nz * 17.0, 0.22, 0x566676);
      s.beam(nx * 25, 11.1, nz * 25, edgeX, 15.0, edgeZ, 0.11, 0x526473);
      l.beam(nx * 17.0, 14.8, nz * 17.0, edgeX, 14.8, edgeZ, 0.056, 0xffeac3);
    }
  }
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count,
      nx = Math.cos(a),
      nz = Math.sin(a),
      yaw = Math.PI / 2 - a;
    const radius = world ? 24 : 21;
    for (let row = 0; row < rows; row++) {
      const r = radius + row * 1.14,
        y = row * 0.61 - 0.15;
      s.box(
        nx * r,
        y,
        nz * r,
        ((TAU * r) / count) * 0.985,
        0.57,
        1.29,
        row % 2 ? p.frame : 0x293545,
        yaw,
      );
    }
    if (i % 2 === 0) {
      const r = radius + rows + 1,
        y = world ? 8.7 : 6.8;
      s.box(nx * r, y * 0.42, nz * r, 0.55, y * 1.45, 0.6, asia ? 0x7b3232 : p.frame, yaw);
      s.beam(nx * r, y, nz * r, nx * (r - 5), y + 2, nz * (r - 5), 0.4, p.frame);
      s.box(nx * (r - 4), y + 1.72, nz * (r - 4), world ? 5 : 3.7, 0.6, 1.05, p.steel, yaw);
      for (let b = -2; b <= 2; b++)
        l.box(
          nx * (r - 4) - nz * b * 0.74,
          y + 1.37,
          nz * (r - 4) + nx * b * 0.74,
          0.48,
          0.14,
          0.8,
          p.light,
          yaw,
        );
      if (asia) {
        // Raised ridge beam, swept eaves and suspended lanterns.
        s.box(nx * r, y + 0.55, nz * r, 8.9, 0.33, 3.5, 0x386b60, yaw);
        s.box(nx * r, y + 0.94, nz * r, 7.4, 0.48, 1.76, 0x33594f, yaw);
        s.box(nx * r, y + 1.26, nz * r, 8.2, 0.19, 0.34, 0xb79153, yaw);
        for (const off of [-2.8, 2.8]) {
          const x = nx * (r - 1) - nz * off,
            z = nz * (r - 1) + nx * off;
          l.cylinder(x, y - 0.3, z, 0.36, 0.75, 0xed8854);
          s.cylinder(x, y - 0.76, z, 0.29, 0.12, 0x4f332c);
        }
      }
    }
  }
  if (world) {
    // Close-facing banks of stadium lamps remain visible from a wheel-height shot.
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.2) * TAU) / 10,
        nx = Math.cos(a),
        nz = Math.sin(a),
        r = 23.2,
        y = 5.65,
        yaw = -Math.PI / 2 - a;
      const x = nx * r,
        z = nz * r;
      s.box(x, y, z, 2.45, 0.87, 0.51, 0x394655, yaw);
      for (let row = 0; row < 2; row++)
        for (let col = 0; col < 5; col++) {
          const off = (col - 2) * 0.43;
          l.panel(
            x - nx * 0.28 - nz * off,
            y + (row - 0.5) * 0.32,
            z - nz * 0.28 + nx * off,
            0.31,
            0.2,
            yaw,
            0xfff2df,
          );
        }
      s.box(x, y - 1.1, z, 0.19, 1.7, 0.2, 0x8293a0);
    }
  }
  if (id === 'illusion') {
    // Rotated scenic portal frames and checker panels surround the obstacle course.
    for (const side of [-1, 1])
      for (let n = 0; n < 5; n++) {
        const x = (n - 2) * 5,
          y = 3.7,
          z = side * 23.75;
        s.box(x, y, z, 0.19, 6.0, 0.44, p.steel, 0, 0, 0.62);
        s.box(x, y, z, 0.19, 6.0, 0.44, p.steel, 0, 0, -0.62);
        l.box(x, y, z + 0.22, 0.115, 5.2, 0.12, p.accent, 0, 0, -0.62);
      }
  }
}

let lightBox: T.DataTexture | undefined;
export function studioLighting() {
  if (lightBox) return lightBox;
  // Strip softboxes form long moving highlights on the chrome weapons and hubs.
  // sRGB pixels, converted to radiance by Three's environment prefilter.
  const w = 128,
    h = 64,
    texels = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = j < 28 ? [72, 73, 74] : j < 33 ? [25, 35, 50] : [80, 96, 115];
      const key = i > 11 && i < 44 && j > 41 && j < 48,
        edge = i > 68 && i < 85 && j > 36 && j < 55;
      const strip = i > 101 && i < 124 && j > 44 && j < 47;
      const col = key ? [255, 239, 211] : edge ? [187, 220, 255] : strip ? [252, 250, 232] : c;
      texels.set([col[0], col[1], col[2], 255], (i + j * w) * 4);
    }
  lightBox = new T.DataTexture(texels, w, h, T.RGBAFormat);
  lightBox.colorSpace = T.SRGBColorSpace;
  lightBox.mapping = T.EquirectangularReflectionMapping;
  lightBox.magFilter = T.LinearFilter;
  lightBox.minFilter = T.LinearFilter;
  lightBox.needsUpdate = true;
  return lightBox;
}

function crowdTexture(p: Palette) {
  const c = document.createElement('canvas');
  // Four different sections share one strip. Stagger sections each row.
  c.width = 2048;
  c.height = 96;
  const g = c.getContext('2d')!,
    r = seeded(479);
  const coats = [
    '#ced0c4',
    '#b6ae96',
    '#6a7f8d',
    '#a26b51',
    '#394f68',
    '#8a8794',
    new T.Color(p.accent).getStyle(),
  ];
  for (let i = 0; i < 19 * 4; i++) {
    const x = ((i + 0.5) * 512) / 19,
      y = 15 + r() * 13,
      coat = coats[Math.floor(r() * coats.length)];
    g.fillStyle = coat;
    g.beginPath();
    g.moveTo(x - 13, 91);
    g.lineTo(x - 11, y + 21);
    g.quadraticCurveTo(x, y + 7, x + 11, y + 21);
    g.lineTo(x + 14, 90);
    g.fill();
    g.fillStyle = r() > 0.44 ? '#bb937a' : '#d6b296';
    g.beginPath();
    g.ellipse(x, y + 7, 6.5, 9, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#27343c';
    g.beginPath();
    g.ellipse(x, y + 4, 7.1, 6.5, 0, Math.PI, TAU);
    g.fill();
    if (r() < 0.29) {
      g.strokeStyle = coat;
      g.lineWidth = 4.5;
      g.beginPath();
      g.moveTo(x + 6, y + 27);
      g.lineTo(x + 12, y - 5);
      g.stroke();
      if (r() > 0.35) {
        g.strokeStyle = i % 2 ? '#79eeff' : '#ffb746';
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(x + 12, y - 5);
        g.lineTo(x + 7, y - 15);
        g.stroke();
      }
    }
    g.lineWidth = 1.7;
    g.strokeStyle = 'rgba(20,25,34,.45)';
    g.beginPath();
    g.moveTo(x + 4, y + 28);
    g.lineTo(x + 6, 75);
    g.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

const reactions: Partial<Record<SimEvent['type'], string>> = {
  go: 'GEAR FIGHT',
  perfect: 'PERFECT LAUNCH',
  counter: 'COUNTER',
  ko: 'KNOCKOUT',
  win: 'WINNER',
  clash: 'WEAPON LOCK',
  'super-clash': 'SUPER CLASH',
  recover: 'RECOVERY',
  rim: 'RING DANGER',
  save: 'RIM SAVE',
};

export class Stadium {
  private scene: T.Scene;
  private group = new T.Group();
  private textures: T.Texture[] = [];
  private detach: (() => void)[] = [];
  private scoreboard: HTMLCanvasElement;
  private boardMap: T.CanvasTexture;
  private ribbon = stadiumLED();
  private crest?: CrestIgnition;
  private nextBoard = 0;
  get ignition() {
    return this.crest?.intensity ?? 0;
  }
  private energy = 0;
  private lastEvent = '';
  private eventUntil = 0;
  private clock = 0;
  private roller?: T.Mesh;
  private pistons?: T.InstancedMesh;
  private transform = new T.Object3D();
  private audienceTime = { value: 0 };
  private audienceEnergy = { value: 0 };
  private palette: Palette;

  constructor(scene: T.Scene, arena: Arena) {
    this.scene = scene;
    const id = arena.id,
      p = (this.palette = palettes[id] ?? palettes.tobita);
    const day = id === 'tobita',
      roof = id === 'manganji';
    scene.background = new T.Color(p.sky);
    scene.fog = new T.Fog(p.sky, day ? 30 : roof ? 24 : 22, roof ? 75 : 66);
    scene.environment = studioLighting();
    scene.environmentIntensity = 0.74;
    this.group.name = arena.name;
    scene.add(this.group);
    this.group.add(new T.HemisphereLight(day ? 0xe5f4ff : 0xc2d9fc, p.ground, day ? 1.6 : 0.94));
    const key = new T.DirectionalLight(p.light, day ? 2.5 : 2.85);
    key.position.set(-4, 12, 7);
    this.group.add(key);
    const rim = new T.DirectionalLight(roof ? 0xff7950 : id === 'illusion' ? 0xe0abfc : 0xaccdff, 1.7);
    rim.position.set(7, 4, -11);
    this.group.add(rim);
    const deck = new T.CanvasTexture(deckArt(arena, p));
    const signMap = new T.CanvasTexture(venueSign(arena, p));
    for (const texture of [deck, signMap]) {
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
    }
    this.textures.push(deck, signMap, this.ribbon.map);
    const emblem = asset(arena.mural);
    const repaint = () => {
      deck.image = deckArt(arena, p);
      signMap.image = venueSign(arena, p);
      deck.needsUpdate = true;
      signMap.needsUpdate = true;
    };
    emblem.addEventListener('assetready', repaint);
    this.detach.push(() => emblem.removeEventListener('assetready', repaint));
    const surface = new T.Mesh(
      ridingSurface(),
      new T.MeshStandardMaterial({
        map: deck,
        roughness: 0.74,
        metalness: 0.1,
        envMapIntensity: 0.3,
      }),
    );
    if (roof) this.crest = new CrestIgnition(surface.material);
    surface.name = 'Continuous bank and flat racing surface';
    this.group.add(surface);
    const solid = new VenueBatch(),
      lights = new VenueBatch(),
      murals = new VenueBatch(),
      ribbon = new VenueBatch(),
      boards = new VenueBatch(),
      spectators = new VenueBatch();
    // A real open rim. The structural lip and lighting sit below the exit height.
    rubRail(solid, R + 0.025, BANK_HEIGHT - 0.36, 0.69, 0.11, p.frame);
    rubRail(lights, R + 0.07, BANK_HEIGHT - 0.21, 0.072, 0.04, p.accent);
    rubRail(solid, R + 0.015, BANK_HEIGHT - 0.74, 0.09, 0.11, p.steel);
    solid.box(0, -1.96, 0, 22, 2.55, 12, p.frame);
    solid.box(0, -3.32, 0, roof ? 41 : 84, 0.35, roof ? 31 : 84, p.ground);
    for (const x of [-S, S]) solid.cylinder(x, -0.98, 0, R - 0.11, 1.68, p.frame);
    for (let x = -8; x <= 8; x += 2) {
      solid.box(x, -0.06, -R, 0.16, 1.08, 0.24, p.steel);
      solid.box(x, -0.06, R, 0.16, 1.08, 0.24, p.steel);
    }
    if (day) {
      clubHall(solid, lights, p);
      clubEnds(solid, lights);
    } else if (roof) rooftop(solid, lights, p);
    else stageHall(solid, lights, p, id);
    // Side murals, spectator fascia and a pair of live scoreboards. Their textures
    // are each shared across all faces in a single batch.
    for (const sign of [-1, 1]) {
      const dir = sign === -1 ? 0 : Math.PI,
        z = sign * (day ? 16.6 : roof ? 14.7 : 20.5);
      solid.box(0, 4.6, z, 12.0, 3.18, 0.33, p.frame);
      murals.panel(0, 4.6, z - sign * 0.19, 11.7, 2.91, dir);
      for (const x of [-5.6, 5.6]) solid.box(x, 1.47, z, 0.23, 3.9, 0.32, p.steel);
      const bx = sign * (day ? 19.9 : roof ? 19.0 : 24.3),
        yaw = sign === -1 ? Math.PI / 2 : -Math.PI / 2;
      solid.box(bx, 4.15, 0, 0.4, 2.84, 8.52, p.frame);
      boards.panel(bx - sign * 0.22, 4.15, 0, 8.28, 2.58, yaw);
      for (const zz of [-3.5, 3.5]) solid.box(bx, 1.38, zz, 0.3, 3.0, 0.22, p.steel);
    }
    perimeter(ribbon, solid, p);
    const sections = roof ? 0 : day ? 12 : 24,
      rows = day ? 2 : id === 'world' ? 6 : 4;
    for (let i = 0; i < sections; i++) {
      const a = ((i + 0.5) * TAU) / sections,
        nx = Math.cos(a),
        nz = Math.sin(a),
        yaw = -Math.PI / 2 - a;
      if (day) {
        if (Math.abs(nz) < 0.52) continue;
        const z = Math.sign(nz) * 12.85,
          x = nx * 16;
        if (Math.abs(x) < 4) continue;
        for (let j = 0; j < rows; j++)
          spectators.panel(
            x,
            1.25 + j * 0.5,
            z + Math.sign(z) * (1.2 + j * 0.85),
            5.8,
            1.0,
            nz < 0 ? 0 : Math.PI,
            0xffffff,
            (i + j) % 4,
            4,
          );
      } else {
        const r = id === 'world' ? 23 : 20;
        for (let j = 0; j < rows; j++) {
          const rowRadius = r + 0.82 + j * 1.14;
          spectators.panel(
            nx * rowRadius,
            0.53 + j * 0.61,
            nz * rowRadius,
            ((TAU * rowRadius) / sections) * 0.91,
            1.13,
            yaw,
            0xffffff,
            (i + j) % 4,
            4,
          );
        }
      }
    }
    if (arena.block) {
      const pyramid = new T.ConeGeometry(
        BLOCK_HALF_WIDTH * Math.SQRT2,
        BLOCK_HEIGHT,
        4,
        1,
        false,
        Math.PI / 4,
      );
      solid.add(pyramid, 0xf5bd29, 0, BLOCK_HEIGHT / 2, 0);
      pyramid.dispose();
      // Corner guards terminate below the slopes, leaving a continuous riding face.
      for (const sign of [-1, 1]) {
        solid.box(0, 0.055, sign * BLOCK_HALF_WIDTH, 2 * BLOCK_HALF_WIDTH, 0.11, 0.06, 0x574728);
        solid.box(sign * BLOCK_HALF_WIDTH, 0.055, 0, 0.06, 0.11, 2 * BLOCK_HALF_WIDTH, 0x574728);
      }
      for (const xx of [-1, 1])
        for (const zz of [-1, 1])
          lights.beam(
            xx * BLOCK_HALF_WIDTH,
            0.045,
            zz * BLOCK_HALF_WIDTH,
            0,
            BLOCK_HEIGHT + 0.014,
            0,
            0.035,
            0xffdb6d,
          );
    }
    this.group.add(
      solid.finish(
        clearSightline(new T.MeshLambertMaterial({ vertexColors: true })),
        'Batched arena structure',
      ),
    );
    this.group.add(
      lights.finish(
        clearSightline(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })),
        'Illuminated trim and flood banks',
      ),
    );
    this.group.add(
      murals.finish(
        clearSightline(new T.MeshBasicMaterial({ map: signMap, toneMapped: false })),
        'Venue murals',
      ),
    );
    this.group.add(ribbon.finish(clearSightline(this.ribbon.material), 'Perimeter LED fascia'));
    this.scoreboard = document.createElement('canvas');
    this.scoreboard.width = 768;
    this.scoreboard.height = 224;
    this.boardMap = new T.CanvasTexture(this.scoreboard);
    this.boardMap.colorSpace = T.SRGBColorSpace;
    this.boardMap.minFilter = T.LinearFilter;
    this.boardMap.generateMipmaps = false;
    this.textures.push(this.boardMap);
    this.group.add(
      boards.finish(
        clearSightline(new T.MeshBasicMaterial({ map: this.boardMap, toneMapped: false })),
        'Live round scoreboards',
      ),
    );
    this.writeBoard(arena.name, 'GEAR FIGHT', 'TOURNAMENT');
    if (!roof) {
      const crowd = crowdTexture(p);
      this.textures.push(crowd);
      const cloth = new T.MeshBasicMaterial({
        map: crowd,
        alphaTest: 0.48,
        color: day ? 0xc2c8ca : 0x98a3af,
      });
      cloth.onBeforeCompile = (shader) => {
        shader.uniforms.crowdTime = this.audienceTime;
        shader.uniforms.crowdEnergy = this.audienceEnergy;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float crowdTime, crowdEnergy;')
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ntransformed.y+=uv.y*(.02+.18*crowdEnergy)*sin(3.4*crowdTime+position.x*.58+position.z*.36);',
          );
      };
      this.group.add(spectators.finish(clearSightline(cloth), 'Spectator sections'));
    }
    if (id === 'illusion') this.buildObstacles(p);
  }
  private buildObstacles(p: Palette) {
    const body = new VenueBatch(),
      cyl = new T.CylinderGeometry(1, 1, 1, 18);
    body.add(
      cyl,
      0x303043,
      0,
      0,
      0,
      ROLLER_RADIUS,
      ROLLER_HALF_LENGTH * 2,
      ROLLER_RADIUS,
      0,
      0,
      Math.PI / 2,
    );
    for (let i = -4; i <= 4; i++)
      body.add(
        cyl,
        i % 2 ? 0xc49bdf : 0xe4d9b7,
        i * 0.55,
        0,
        0,
        ROLLER_RADIUS + 0.02,
        0.19,
        ROLLER_RADIUS + 0.02,
        0,
        0,
        Math.PI / 2,
      );
    body.cylinder(0, -0.24, 0, 0.64, 0.43, 0x514364);
    cyl.dispose();
    this.roller = body.finish(
      new T.MeshLambertMaterial({ vertexColors: true }),
      'Rotating contact roller',
    );
    this.roller.position.y = ROLLER_HEIGHT;
    this.group.add(this.roller);
    const piston = new VenueBatch();
    piston.cylinder(0, -0.63, 0, BUMPER_RADIUS, 1.21, 0x776680);
    piston.cylinder(0, -0.16, 0, BUMPER_RADIUS + 0.016, 0.14, p.accent);
    piston.cylinder(0, -0.036, 0, BUMPER_RADIUS, 0.072, 0xe4ba4e);
    const template = piston.finish(new T.MeshLambertMaterial({ vertexColors: true }), 'Pop-up bumpers');
    this.pistons = new T.InstancedMesh(template.geometry, template.material, bumpers.length);
    this.pistons.name = template.name;
    this.pistons.frustumCulled = false;
    this.group.add(this.pistons);
    this.poseObstacles(0);
  }
  private poseObstacles(time: number) {
    if (!this.roller || !this.pistons) return;
    this.roller.rotation.y = -rollerAngle(time);
    for (let i = 0; i < bumpers.length; i++) {
      const p = bumpers[i];
      this.transform.position.set(p.x, bumperHeight(time, i), p.z);
      this.transform.updateMatrix();
      this.pistons.setMatrixAt(i, this.transform.matrix);
    }
    this.pistons.instanceMatrix.needsUpdate = true;
  }
  private writeBoard(top: string, left: string, right: string, world?: World) {
    const c = this.scoreboard.getContext('2d')!,
      w = this.scoreboard.width,
      h = this.scoreboard.height;
    c.fillStyle = '#0e1a26';
    c.fillRect(0, 0, w, h);
    const tint = new T.Color(this.palette.accent).getStyle();
    c.fillStyle = tint;
    c.fillRect(0, 0, 10, h);
    c.fillRect(24, h - 12, w - 48, 3);
    c.fillStyle = '#dae5df';
    c.font = '700 31px "Barlow Condensed",sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(top.toUpperCase(), 30, 42, 704);
    const telemetry = world?.arena.id === 'world';
    for (let i = 0; i < 2; i++) {
      const f = world?.fighters[i];
      const x = i ? w - 30 : 30;
      c.textAlign = i ? 'right' : 'left';
      c.fillStyle = i ? '#c1e0ec' : '#ffe7a8';
      c.font = telemetry
        ? '900 41px "Barlow Condensed",sans-serif'
        : '900 51px "Barlow Condensed",sans-serif';
      c.fillText(i ? right : left, x, telemetry ? 91 : 132, 335);
      if (!f) continue;
      c.font = '700 23px monospace';
      const rpm = Math.round(f.rpm) + ' RPM';
      if (telemetry) {
        c.fillText(
          rpm + '   ' + f.voltage.toFixed(2) + 'V  ' + Math.round(f.battery) + '%',
          x,
          131,
          335,
        );
        c.fillStyle = '#fff';
        c.font = '800 20px "Barlow Condensed",sans-serif';
        c.fillText(
          'DAMAGE    WEAPON ' +
            Math.round(f.weaponDamage) +
            '%   BODY ' +
            Math.round(f.bodyDamage) +
            '%   WHEEL ' +
            Math.round(f.wheelDamage) +
            '%',
          x,
          164,
          335,
        );
        c.fillStyle = '#ffce45';
        c.fillRect(i ? w - 365 : 30, 185, Math.round(f.spirit) * 2.2, 9);
        c.textAlign = 'right';
        c.fillText('SPIRIT ' + Math.round(f.spirit) + '%', i ? w - 30 : 365, 190, 110);
      } else c.fillText(rpm, x, 183, 335);
    }
    this.boardMap.needsUpdate = true;
  }
  update(world: World, dt: number) {
    this.clock += dt;
    this.energy = Math.max(0, this.energy - dt * 0.7);
    this.audienceTime.value = this.clock;
    this.audienceEnergy.value = this.energy;
    this.ribbon.update(world.time > 0 ? dt : 0, this.energy);
    if (this.crest) {
      let locked = false;
      for (const f of world.fighters) if (f.clash > 0) locked = true;
      this.crest.update(dt, locked);
    }
    this.poseObstacles(world.time);
    if (this.clock >= this.nextBoard && world.fighters.length) {
      const caption =
        this.clock < this.eventUntil ? this.lastEvent : 'ROUND ' + String(world.round).padStart(2, '0');
      this.nextBoard = this.clock + (world.arena.id === 'world' ? 0.25 : 0.7);
      const first = world.fighters[0],
        secondGear = world.fighters[1];
      this.writeBoard(
        caption + '    /    ' + world.arena.name,
        first.gear.name.toUpperCase(),
        secondGear?.gear.name.toUpperCase() ?? 'READY',
        world,
      );
    }
  }
  event(e: SimEvent) {
    if (e.type === 'launch') {
      this.energy = this.eventUntil = this.nextBoard = 0;
      this.crest?.reset();
      return;
    }
    if (e.type === 'impact') {
      if (e.value >= 9) this.crest?.strike();
      this.energy = Math.min(1, this.energy + Math.min(0.5, Math.max(0, e.value) * 0.025));
      return;
    }
    if (e.type === 'clash' || e.type === 'super-clash') this.crest?.strike();
    const title = e.type === 'signature' ? e.text || 'SIGNATURE' : reactions[e.type];
    if (!title) return;
    this.energy = 1;
    this.nextBoard = 0;
    this.lastEvent = title;
    this.eventUntil = this.clock + 1.7;
  }
  dispose() {
    this.crest?.reset();
    this.group.removeFromParent();
    this.group.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose();
        for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) m.dispose();
      }
      if (obj instanceof T.InstancedMesh) obj.dispose();
    });
    for (const texture of this.textures) texture.dispose();
    for (const fn of this.detach) fn();
    if (this.scene.environment === lightBox) this.scene.environment = null;
    this.scene.fog = null;
    this.scene.background = null;
  }
}
