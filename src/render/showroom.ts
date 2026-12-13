import * as T from 'three';
import { studioLighting } from './arena.ts';
import { GearModel } from './gears.ts';
import { createWorld } from '../sim/game/world.ts';
import { assemble } from '../sim/game/workshop.ts';
import { gears } from '../sim/data/gears.ts';
import type { Settings } from '../sim/types.ts';

export type Exhibit =
  | 'home'
  | 'garage'
  | 'choose'
  | 'opponent'
  | 'ladder'
  | 'versus'
  | 'victory'
  | 'defeat';
// The indoor stands are out of focus at this focal length. Bake their lamps,
// flags and crowd once, leaving the frame budget for the machines.
function grandstand(portrait: boolean) {
  const canvas = document.createElement('canvas');
  const w = (canvas.width = portrait ? 840 : 1600),
    h = (canvas.height = portrait ? 1400 : 940);
  const c = canvas.getContext('2d')!;
  let seed = 38974;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sky = c.createLinearGradient(0, 0, 0, h);
  for (const [at, hex] of [
    [0, '#020c20'],
    [0.23, '#0e346e'],
    [0.47, '#3b82c9'],
    [0.6, '#173f6a'],
    [0.76, '#06172b'],
    [1, '#020818'],
  ] as const)
    sky.addColorStop(at, hex);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const center = portrait ? w * 0.53 : w * 0.7;
  function glow(x: number, y: number, r: number, color: string) {
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#1974f000');
    c.fillStyle = grad;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.save();
  c.translate(center, h * (portrait ? 0.32 : 0.43));
  c.rotate(-0.105);
  for (let i = -11; i < 10; i++) {
    c.fillStyle = '#020e2e80';
    c.fillRect(i * 170, -800, 16, 820);
    c.fillStyle = '#7aa4d066';
    c.fillRect(i * 170, -800, 2, 820);
    c.fillStyle = i % 4 === 0 ? '#a23326' : '#1e518e';
    c.fillRect(i * 170 + 32, -245, 87, 190);
    c.font = 'italic 900 42px sans-serif';
    c.fillStyle = '#cfe8ff46';
    c.fillText('G', i * 170 + 54, -178);
    c.fillRect(i * 170 + 41, -128, 67, 6);
  }
  for (let i = -9; i < 8; i++) {
    c.fillStyle = '#031331';
    c.fillRect(i * 240, -110, 236, 100);
    c.fillStyle = '#2861a8';
    c.fillRect(i * 240, -107, 236, 5);
    c.fillStyle = i % 2 ? '#b3d4ff' : '#ff7554';
    c.font = 'italic 900 39px sans-serif';
    c.fillText(i % 2 ? 'GEAR FIGHT' : 'TURBO', i * 240 + 12, -42, 218);
  }
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 3600 - 1800,
      y = rand() * 160;
    c.fillStyle = ['#6196c7', '#10315c', '#102b56', '#ee8261', '#c6dcff', '#0e2143'][i % 6];
    c.globalAlpha = 0.2 + rand() * 0.65;
    c.fillRect(x, y, 3 + rand() * 4, 6 + rand() * 9);
  }
  c.globalAlpha = 1;
  for (const y of [-330, -312, -120, 8, 159, 178]) {
    c.fillStyle = '#071428';
    c.fillRect(-1800, y, 3600, 16);
    c.fillStyle = '#84dfff';
    c.fillRect(-1800, y, 3600, 3);
  }
  c.globalCompositeOperation = 'lighter';
  for (let j = -4; j < 4; j++) {
    const x = j * 410 + 223,
      y = -204 + rand() * 65;
    glow(x, y, 228, '#1d77ed');
    for (let n = -3; n <= 3; n++)
      for (let m = 0; m < 2; m++) {
        glow(x + n * 21, y + m * 20, 29, '#61b8ff');
        c.fillStyle = '#e9ffff';
        c.fillRect(x + n * 21 - 6, y + m * 20 - 6, 13, 12);
      }
    glow(x, y + 10, 76, '#a1c0ff');
    c.fillStyle = '#73baff14';
    c.beginPath();
    c.moveTo(x - 60, y);
    c.lineTo(x + 60, y);
    c.lineTo(x - 85, y + 500);
    c.lineTo(x - 430, y + 500);
    c.fill();
  }
  for (let i = 0; i < 90; i++) glow(rand() * 2200 - 1450, rand() * 160, rand() * 14 + 3, '#d3edff');
  c.restore();
  c.filter = 'blur(4px)';
  c.drawImage(canvas, 0, 0);
  c.filter = 'none';
  const shade = c.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#030a1ee0');
  shade.addColorStop(0.4, '#03193122');
  shade.addColorStop(0.8, '#030b1ed9');
  shade.addColorStop(1, '#030916');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  return texture;
}
function platform() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  c.translate(512, 512);
  const silver = c.createLinearGradient(-310, -410, 270, 420);
  ['#40729a', '#182c42', '#5485ab', '#244967', '#081326'].forEach((v, i) =>
    silver.addColorStop(i / 4, v),
  );
  c.fillStyle = silver;
  c.fillRect(-512, -512, 1024, 1024);
  function rim(r: number, color: string, width: number, dash = 0, gap = 0) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.setLineDash(dash ? [dash, gap] : []);
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 1; i < 150; i++) rim(i * 3, '#cee5ff16', 1);
  rim(503, '#b4f6ff', 4);
  rim(491, '#13223b', 21);
  rim(476, '#e7f5ff', 3);
  rim(456, '#081224', 30);
  rim(456, '#2488c2', 4);
  rim(428, '#b4dfff', 1);
  c.shadowColor = '#009cff';
  c.shadowBlur = 18;
  rim(456, '#2de3ff', 14, 156, 83);
  rim(456, '#eaffff', 6, 156, 83);
  c.shadowBlur = 0;
  rim(405, '#a3d1e9ae', 12, 2, 8.6);
  rim(344, '#c6e6ff4a', 2);
  rim(346, '#d6eaff', 3, 42, 230);
  for (let i = 0; i < 16; i++) {
    c.rotate(Math.PI / 8);
    c.fillStyle = '#061b2d';
    c.fillRect(-4, 422, 8, 18);
    c.fillRect(-4, 475, 8, 39);
    c.fillStyle = '#b9d7f1';
    c.fillRect(-2, 484, 4, 8);
  }
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  const group = new T.Group();
  const base = new T.Mesh(
    new T.CylinderGeometry(2.8, 2.74, 0.26, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0x4e739c, metalness: 0.83, roughness: 0.29 }),
  );
  base.position.y = -0.16;
  const disk = new T.Mesh(new T.CircleGeometry(2.8, 96), new T.MeshBasicMaterial({ map: t }));
  disk.rotation.x = -Math.PI * 0.5;
  disk.position.y = -0.03;
  group.add(base, disk);
  return group;
}
export class Showroom {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(31, 1, 0.1, 100);
  stage = platform();
  private pose = createWorld([0, 8]);
  private models: GearModel[] = [];
  private ids = [-1, -1];
  private shadows: T.Mesh[] = [];
  exploded = false;
  private split = 0;
  private time = 0;
  private reveal = 0;
  private last: Exhibit | null = null;
  private tall = false;
  private lastDrag = -40;
  private azimuth = 0;
  private elevation = 0.34;
  private zoom = 1;
  constructor() {
    const s = this.scene;
    s.environment = studioLighting();
    s.environmentIntensity = 1.22;
    const key = new T.DirectionalLight(0xfff3d9, 2.15);
    key.position.set(-4, 6, 4);
    const edge = new T.DirectionalLight(0x93d8ff, 3.25);
    edge.position.set(1, 3, -4);
    s.add(key, edge, new T.HemisphereLight(0xe1f5ff, 0x4178bd, 1.28), this.stage);
    const shade = document.createElement('canvas');
    shade.width = shade.height = 128;
    const c = shade.getContext('2d')!,
      grad = c.createRadialGradient(64, 64, 14, 64, 64, 62);
    grad.addColorStop(0, '#00030bfa');
    grad.addColorStop(0.63, '#000815cc');
    grad.addColorStop(1, '#04081800');
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
    const material = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
    });
    for (let i = 0; i < 2; i++) {
      const shadow = new T.Mesh(new T.PlaneGeometry(3.6, 4.9).rotateX(-Math.PI / 2), material);
      s.add(shadow);
      this.shadows.push(shadow);
    }
  }
  turn(x: number, y: number) {
    this.lastDrag = this.time;
    this.azimuth += x * 0.011;
    this.elevation = T.MathUtils.clamp(this.elevation + y * 0.006, 0.06, 1.51);
  }
  magnify(ratio: number) {
    this.zoom = T.MathUtils.clamp(this.zoom * ratio, 0.7, 1.95);
    this.lastDrag = this.time;
  }
  inspect() {
    this.zoom = this.zoom === 1 ? 1.37 : 1;
    this.lastDrag = this.time;
  }
  update(view: Exhibit, index: number, other: number, cfg: Settings, dt: number, reduced: boolean) {
    const tall = innerHeight > innerWidth * 1.1;
    if (!this.scene.background || this.tall !== tall) {
      (this.scene.background as T.Texture | null)?.dispose();
      this.scene.background = grandstand(tall);
      this.tall = tall;
    }
    this.time += dt;
    const home = view === 'home',
      vs = view === 'versus',
      result = view === 'victory' || view === 'defeat';
    // Eagle's narrow, long-beaked silhouette reads best from above the nose.
    const eagle = !vs && ['eagle', 'black'].includes(gears[index].id);
    const phoenix = !vs && gears[index].id === 'phoenix';
    if (this.last !== view || this.ids[0] !== index) {
      this.last = view;
      this.reveal = reduced ? 1 : 0;
      this.azimuth = eagle ? 0.385 : phoenix ? 0.081 : 0;
      this.elevation = eagle ? 0.56 : vs ? 0.22 : home ? 0.31 : 0.4;
      this.zoom = 1;
    }
    this.reveal = Math.min(1, this.reveal + dt * 2.45);
    const targetSplit = Number(this.exploded && view === 'garage');
    this.split =
      reduced || (!targetSplit && view !== 'garage')
        ? targetSplit
        : T.MathUtils.damp(this.split, targetSplit, 10, dt);
    const u = (1 - this.reveal) ** 3;
    const spin = reduced ? 0 : Math.sin(this.time * 0.64) * 0.13;
    const height = innerHeight,
      width = innerWidth;
    const aimX = vs ? 0.5 : tall ? 0.5 : home ? 0.708 : result ? 0.68 : 0.676;
    const aimY = vs
      ? 0.49
      : tall
        ? home
          ? 0.449
          : result
            ? 0.32
            : 0.3
        : home
          ? 0.49
          : result
            ? 0.49
            : 0.455;
    const pixels = vs
      ? Math.min(width * 0.42, height * 0.76)
      : tall
        ? Math.min(width * 0.99, height * 0.478)
        : Math.min(width * (home ? 0.565 : 0.548), height * 1.24);
    const aspect = width / height;
    const distance =
      ((1 + this.split * 0.21) * ((vs ? 3.65 : home ? 3.12 : 3.28) * height)) /
      (2 * Math.tan((31 * Math.PI) / 360) * pixels * this.zoom);
    const camera = this.camera;
    camera.position.set(
      0,
      0.57 + Math.sin(this.elevation) * distance,
      Math.cos(this.elevation) * distance,
    );
    camera.lookAt(0, 0.57, 0);
    camera.aspect = aspect;
    camera.setViewOffset(width, height, width * (0.5 - aimX), height * (0.5 - aimY), width, height);
    this.stage.visible = !vs;
    this.stage.rotation.y = this.time * 0.04;
    for (let i = 0; i < 2; i++) {
      const active = i === 0 || vs;
      this.shadows[i].visible = active;
      if (!active) {
        if (this.models[i]) this.models[i].root.visible = false;
        continue;
      }
      const id = i ? other : index;
      const player =
        i === 0 && index === cfg.gear && view !== 'opponent' && view !== 'ladder' && view !== 'defeat';
      const gear = player ? assemble(gears[id], cfg) : gears[id];
      if (this.ids[i] !== id || this.pose.fighters[i].gear !== gear) {
        this.models[i]?.dispose();
        this.ids[i] = id;
        this.models[i] = new GearModel(this.scene, gear);
      }
      const f = this.pose.fighters[i];
      f.gear = gear;
      f.wheel = player ? cfg.wheel : 'NORMAL_BALANCED';
      f.vt = player ? cfg.vt : 'BALANCED';
      f.rpm = 3400 + u * 11000;
      f.x = vs ? (i ? 1 : -1) * (2.12 + u * 4.3) : 0;
      f.z = 0;
      f.yaw = vs ? (i ? -1 : 1) * 1.12 : -0.99 + spin + this.azimuth - u * 0.65;
      if (!home && !vs && !result && !reduced && this.time - this.lastDrag > 3)
        this.azimuth += dt * 0.17;
      const model = this.models[i];
      model.explode = this.split;
      model.decal = player ? (cfg.decal === 'racing' ? 1 : cfg.decal === 'bolt' ? 2 : 0) : 0;
      model.paint = player ? (cfg.paint ?? 0) : 0;
      model.root.visible = true;
      model.update(f, dt);
      this.shadows[i].position.set(f.x, -0.015, 0);
      this.shadows[i].rotation.y = f.yaw;
    }
  }
}
