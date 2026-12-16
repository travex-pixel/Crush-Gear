import * as T from 'three';
import { studioLighting } from './studioLighting.ts';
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
  | 'draw'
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
function daisTexture(champion: boolean) {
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
  const enamel = c.createRadialGradient(0, -90, 6, 0, 0, 420);
  enamel.addColorStop(0, champion ? '#957851' : '#719cb0');
  enamel.addColorStop(0.53, champion ? '#544439' : '#34546c');
  enamel.addColorStop(0.96, '#12233b');
  c.fillStyle = enamel;
  c.beginPath();
  c.arc(0, 0, 425, 0, Math.PI * 2);
  c.fill();
  for (let i = 1; i < 150; i++) rim(i * 3, '#cee5ff16', 1);
  rim(503, '#b4f6ff', 4);
  rim(491, '#13223b', 21);
  rim(476, '#e7f5ff', 3);
  rim(456, '#081224', 30);
  rim(456, '#2488c2', 4);
  rim(428, '#b4dfff', 1);
  c.shadowColor = champion ? '#ff7e00' : '#009cff';
  c.shadowBlur = 18;
  rim(456, champion ? '#ffc045' : '#2de3ff', 14, 156, 83);
  rim(456, champion ? '#fffddd' : '#eaffff', 6, 156, 83);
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
  return t;
}
function platform() {
  const group = new T.Group();
  const base = new T.Mesh(
    new T.CylinderGeometry(2.8, 2.74, 0.26, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0x4e739c, metalness: 0.83, roughness: 0.29 }),
  );
  base.position.y = -0.16;
  const disk = new T.Mesh(
    new T.CircleGeometry(2.8, 96),
    new T.MeshBasicMaterial({ map: daisTexture(false) }),
  );
  disk.rotation.x = -Math.PI * 0.5;
  disk.position.y = -0.03;
  group.add(base, disk);
  return { group, disk };
}

// A single instance batch of rotating foil. All strips stay behind the winner
// and fall out of the shot within two seconds. No combat particle state is reused.
function streamers() {
  const foil = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    64,
  );
  const gold = new T.Color(0xffbd34);
  const silver = new T.Color(0xffffd6);
  for (let i = 0; i < foil.count; i++) foil.setColorAt(i, i % 3 ? gold : silver);
  foil.instanceMatrix.setUsage(T.DynamicDrawUsage);
  foil.frustumCulled = false;
  foil.visible = false;
  return foil;
}
function drop(foil: T.InstancedMesh, node: T.Object3D, age: number) {
  for (let i = 0; i < foil.count; i++) {
    const t = age + 0.32 - (i % 13) * 0.075;
    const sweep = i * 2.4 + t * 6;
    node.position.set(
      2.7 * Math.sin(i * 14.2) + Math.sin(sweep) * 0.16,
      2.9 + (i % 5) * 0.2 - 3.8 * t * t,
      -1.5 - (i % 7) * 0.35 + 0.32 * Math.sin(i + t * 9),
    );
    node.scale.set(t > 0 ? 0.046 : 0, t > 0 ? 0.15 : 0, 1);
    node.rotation.set(sweep + i, t * 13 + i, i + Math.cos(sweep));
    node.updateMatrix();
    foil.setMatrixAt(i, node.matrix);
  }
  foil.instanceMatrix.needsUpdate = true;
}
export class Showroom {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(31, 1, 0.1, 100);
  private podium = platform();
  stage = this.podium.group;
  private coolDeck = this.podium.disk.material.map;
  private goldDeck?: T.CanvasTexture;
  private plinths = [this.podium.disk.clone(), this.podium.disk.clone()];
  private foil = streamers();
  private strip = new T.Object3D();
  private edge = new T.DirectionalLight(0xb5ddff, 2.9);
  private age = 0;
  private pose = createWorld([0, 8]);
  private models: GearModel[] = [];
  private ids = [-1, -1];
  private shadows: T.Mesh[] = [];
  exploded = false;
  private split = 0;
  private time = 0;
  private last: Exhibit | null = null;
  private tall = false;
  private lastDrag = -40;
  private azimuth = 0;
  private elevation = 0.34;
  private zoom = 1;
  constructor() {
    const s = this.scene;
    s.environment = studioLighting();
    s.environmentIntensity = 1.59;
    const key = new T.DirectionalLight(0xfff5e5, 1.94);
    key.position.set(-3, 5, 5);
    this.edge.position.set(1, 3, -4);
    const fill = new T.DirectionalLight(0xbddaff, 1.05);
    fill.position.set(5, 1, 3);
    s.add(key, this.edge, fill, new T.HemisphereLight(0xe1f5ff, 0x5f7699, 1.08), this.stage, this.foil);
    const shade = document.createElement('canvas');
    shade.width = shade.height = 256;
    const c = shade.getContext('2d')!;
    // Orthographic footprint of the undertray and the four wheel contacts.
    c.translate(128, 128);
    c.scale(256 / 3.6, 256 / 4.9);
    function pool(x: number, z: number, w: number, h: number, opacity: number) {
      c.save();
      c.translate(x, z);
      c.scale(w, h);
      c.globalAlpha = opacity;
      const grad = c.createRadialGradient(0, 0, 0.12, 0, 0, 1);
      grad.addColorStop(0, '#010412');
      grad.addColorStop(0.55, '#020819c2');
      grad.addColorStop(1, '#07122900');
      c.fillStyle = grad;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    pool(0, 0, 1.32, 1.81, 0.96);
    pool(0, 0, 0.68, 1.18, 0.86);
    for (const x of [-0.49, 0.49]) for (const z of [-0.335, 0.335]) pool(x, z, 0.4, 0.24, 1);
    const contacts = new T.CanvasTexture(shade);
    contacts.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshBasicMaterial({
      map: contacts,
      transparent: true,
      depthWrite: false,
    });
    for (let i = 0; i < 2; i++) {
      // The two launch pads share the platform geometry. Retain physical
      // grounding even when the podium itself is out of shot.
      const plinth = this.plinths[i];
      plinth.scale.setScalar(0.5);
      plinth.material = this.podium.disk.material.clone();
      plinth.material.color.setHex(0x96accc);
      s.add(plinth);
      // Reuse one unit quad across contact shadows and the foil batch.
      const shadow = new T.Mesh(this.foil.geometry, material);
      shadow.scale.set(3.6, 4.9, 1);
      shadow.rotation.order = 'YXZ';
      shadow.rotation.x = -Math.PI / 2;
      s.add(shadow);
      this.shadows.push(shadow);
    }
  }
  // A direct rematch can skip versus and return to the same podium.
  resetReveal() {
    this.last = null;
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
    if (!reduced) this.time += dt;
    const home = view === 'home',
      vs = view === 'versus',
      pair = vs || view === 'draw',
      result = view === 'victory' || view === 'defeat';
    // Eagle's narrow, long-beaked silhouette reads best from above the nose.
    const celebrate = view === 'victory' || (view === 'defeat' && cfg.mode === 'spectator');
    const eagle = !pair && (gears[index].id === 'eagle' || gears[index].id === 'black');
    const phoenix = !pair && gears[index].id === 'phoenix';
    if (this.last !== view || this.ids[0] !== index) {
      this.last = view;
      this.age = 0;
      this.edge.color.setHex(celebrate ? 0xffbc54 : result ? 0xff6754 : 0xb5ddff);
      if (celebrate && !this.goldDeck) this.goldDeck = daisTexture(true);
      this.podium.disk.material.map = celebrate ? this.goldDeck! : this.coolDeck;
      this.azimuth = eagle ? 0.385 : phoenix ? 0.081 : 0;
      this.elevation = eagle ? 0.48 : home ? 0.33 : 0.39;
      this.zoom = 1;
    }
    if (pair) this.elevation = tall ? 0.44 : 0.32;
    this.age += dt;
    const duration = result ? 0.65 : 0.41;
    const reveal = reduced ? 1 : Math.min(1, this.age / duration);
    const braking = (1 - reveal) ** 2;
    const travel = result ? 1.18 : pair ? 0.84 : 0;
    const rate = (3 * travel * braking) / duration;
    this.foil.visible = celebrate && !reduced && this.age < 1.95;
    if (this.foil.visible) drop(this.foil, this.strip, this.age);
    // Pan the studio strips past the lacquer during a machine change.
    this.scene.environmentRotation.y = reduced ? 0 : braking * 1.1 + 0.24 * Math.sin(this.time * 0.57);
    const targetSplit = Number(this.exploded && view === 'garage');
    this.split =
      reduced || (!targetSplit && view !== 'garage')
        ? targetSplit
        : T.MathUtils.damp(this.split, targetSplit, 10, dt);
    const u = (1 - reveal) ** 3;
    const spin = reduced ? 0 : Math.sin(this.time * 0.64) * 0.082;
    const height = innerHeight,
      width = innerWidth;
    const aimX = vs || tall ? 0.5 : home ? 0.708 : result || pair ? (innerHeight < 460 ? 0.749 : 0.714) : 0.71;
    const aimY = vs
      ? tall
        ? 0.512
        : 0.474
      : tall
        ? home
          ? 0.449
          : result || pair
            ? 0.21
            : 0.265
        : 0.445;
    // Use the narrower of the horizontal and vertical safe areas. The
    // paired reveal reserves the centre seam for the VS lettering.
    const aspect = width / height;
    // Long overhangs have a larger sweep while the turntable rotates.
    // Only the camera moves. Neither side's model scale ever changes.
    const compact = (phoenix || eagle || gears[index].id === 'gaiki') && !cfg.swap;
    const span = pair
      ? Math.max(vs || tall ? 6.03 : 10.8, aspect * 4.5)
      : tall
        ? Math.max(compact ? (home ? 2.94 : 3.09) : 3.35, (home ? 5.08 : 5.94) * aspect)
        : Math.max(home ? 5.53 : 6.26, (eagle ? 3.27 : 3.04) * aspect);
    const separation = pair ? (vs && !tall ? Math.min(2.15, span * 0.269) : 1.52) : 0;
    const distance =
      ((1 + this.split * 0.25) * span) / (2 * Math.tan((31 * Math.PI) / 360) * aspect * this.zoom);
    const camera = this.camera;
    camera.position.set(
      0,
      0.57 + Math.sin(this.elevation) * distance,
      Math.cos(this.elevation) * distance,
    );
    camera.lookAt(0, 0.57, 0);
    camera.aspect = aspect;
    camera.setViewOffset(width, height, width * (0.5 - aimX), height * (0.5 - aimY), width, height);
    this.stage.visible = !pair;
    this.stage.rotation.y = this.time * 0.04;
    for (let i = 0; i < 2; i++) {
      const active = i === 0 || pair;
      const plinth = this.plinths[i];
      plinth.visible = pair;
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
      const side = i ? -1 : 1;
      f.rpm = reduced ? 0 : 3100 + braking * 10900;
      f.x = pair ? -side * (separation + travel * u) : travel * u;
      if (pair) {
        plinth.position.x = -side * separation;
        plinth.rotation.z = side * this.time * 0.075;
      }
      f.z = -0.58 * travel * u;
      f.vx = pair ? side * rate : -rate;
      f.vz = 0.58 * rate;
      f.yaw = pair
        ? side * (0.84 + u * 0.31)
        : -0.99 + spin + this.azimuth - u * 0.61 + (result ? 0.24 * braking * Math.sin(reveal * 7) : 0);
      if (!home && !pair && !result && !reduced && this.time - this.lastDrag > 3)
        this.azimuth += dt * 0.17;
      const model = this.models[i];
      model.explode = this.split;
      model.decal = player ? (cfg.decal === 'racing' ? 1 : cfg.decal === 'bolt' ? 2 : 0) : 0;
      model.paint = player ? (cfg.paint ?? 0) : 0;
      model.root.visible = true;
      model.update(f, dt, reduced);
      this.shadows[i].position.set(f.x, -0.015, f.z);
      this.shadows[i].rotation.y = f.yaw;
    }
  }
}
