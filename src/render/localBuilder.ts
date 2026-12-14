// Adaptation of GearBuilder gear3d.js and gearmotion.js
// by bluenoise-paladin-j (4c83dca). No game data is stored in this source.
// See GEARBUILDER.md for provenance, configuration, units and limitations.
import * as T from 'three';
import { armourGLSL } from './fracture.ts';
import type { Wheel } from '../sim/types.ts';

import { modelSource, kitFor, onPackChange, type LocalGear } from './gearPack.ts';
import { WHEELBASE } from './modelScale.ts';
const json = (buffer: ArrayBuffer) => JSON.parse(new TextDecoder().decode(buffer));

// PSMT block list. JINT objects use one-based indices, parents are zero-based.
// The short rotation arc and YXZ order match GearBuilder's poseJoint.
function articulation(source: ArrayBuffer) {
  const v = new DataView(source),
    i32 = (at: number) => v.getInt32(at, true);
  const blocks: Record<string, number> = {};
  for (let at = 0; at + 8 <= source.byteLength; at += 8 + v.getUint32(at + 4, true))
    blocks[String.fromCharCode(...new Uint8Array(source, at, 4))] = at + 8;
  const { JINT, MOTN, ANIX, ANDT } = blocks;
  const joints = Array.from({ length: i32(JINT - 4) / 20 }, (_, j) => {
    const p = JINT + j * 20;
    return { piece: i32(p) - 1, x: i32(p + 4), y: i32(p + 8), z: i32(p + 12), parent: i32(p + 16) };
  });
  let period = 0;
  const keys = Array.from({ length: i32(ANIX) }, (_, i) => {
    const frame = i32(ANDT + i * 8),
      duration = i32(ANDT + i * 8 + 4);
    period += duration;
    const poses = joints.map((_, j) => {
      const p = MOTN + (frame * joints.length + j) * 24;
      return [
        v.getInt16(p, true),
        v.getInt16(p + 2, true),
        v.getInt16(p + 4, true),
        i32(p + 8),
        i32(p + 12),
        i32(p + 16),
      ];
    });
    return { duration, poses };
  });
  return { joints, keys, period };
}
function angle(a: number, b: number, f: number) {
  let delta = (b & 4095) - (a & 4095);
  if (delta > 2047) delta -= 4096;
  else if (delta < -2047) delta += 4096;
  return ((a + delta * f) * Math.PI) / 2048;
}

// The PS1 TIM stores two 4-bit colour indices per byte and rows of BGR555 palettes.
// Pack only each primitive's used palettes into a single texture per moving part.
function texture(source: ArrayBuffer, palettes: number[], paint: number) {
  const v = new DataView(source),
    u16 = (at: number) => v.getUint16(at, true);
  if ((v.getUint32(4, true) & 15) !== 8) throw Error('Expected indexed TIM');
  const image = 8 + v.getUint32(8, true),
    w = 4 * u16(image + 8),
    h = u16(image + 10);
  const rgba = new Uint8Array(w * h * 4 * palettes.length);
  palettes.forEach((id, slot) => {
    const stock = 20 + 32 * id;
    let offset = stock;
    const shift = u16(16) * 8 * paint;
    if (offset + shift + 32 <= image) offset += shift;
    for (let i = 0; i < w * h; i++) {
      const index = (v.getUint8(image + 12 + (i >> 1)) >> ((i & 1) * 4)) & 15;
      const c = u16(offset + index * 2),
        dest = (slot * w * h + i) * 4;
      rgba[dest] = ((c & 31) * 255) / 31;
      rgba[dest + 1] = (((c >> 5) & 31) * 255) / 31;
      rgba[dest + 2] = (((c >> 10) & 31) * 255) / 31;
      // Blitz Vogel's translucent fins retain the stock palette flag even
      // after switching paint. All other stock groups are fully opaque or cut out.
      rgba[dest + 3] = c === 0 ? 0 : (u16(stock + index * 2) & 0x8000) ? 128 : 255;
    }
  });
  const map = new T.DataTexture(rgba, w, h * palettes.length);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

type Primitive = { indices: number; material: number; attributes: Record<string, number> };
interface GLB {
  meshes: { name: string; primitives: Primitive[] }[];
  materials: { name: string }[];
  accessors: { componentType: number; bufferView: number; count: number }[];
  bufferViews: { byteOffset: number }[];
}
// GearBuilder's selected GLBs use contiguous float32 positions, normals,
// texcoords and uint32 indices. Ignore the embedded PNG copies. The TIM is the
// source of truth for all four paint presets, including stock.
function geometry(glb: ArrayBuffer, wheel: boolean) {
  const view = new DataView(glb);
  if (view.getUint32(0, true) !== 0x46546c67) throw Error('Expected GLB');
  const end = 20 + view.getUint32(12, true),
    bin = end + 8;
  const asset: GLB = json(glb.slice(20, end));
  const palettes = asset.materials.map((m) => Number(m.name.match(/_pal(\d+)$/)![1]));
  function read(index: number, size: number) {
    const a = asset.accessors[index],
      offset = bin + asset.bufferViews[a.bufferView].byteOffset;
    if (size === 1 && a.componentType === 5125) return new Uint32Array(glb, offset, a.count);
    if (size > 1 && a.componentType === 5126) return new Float32Array(glb, offset, a.count * size);
    throw Error('Unsupported vertex layout');
  }
  const pieces: T.BufferGeometry[][] = [];
  for (const mesh of asset.meshes) {
    const id = Number(mesh.name.match(/_part(\d+)$/)![1]);
    pieces[id] = (wheel ? [-1, 1] : [0]).map((side) => {
      const positions: number[] = [],
        normals: number[] = [],
        uvs: number[] = [],
        indices: number[] = [];
      for (const prim of mesh.primitives) {
        const attrs = prim.attributes,
          ix = read(prim.indices, 1),
          pos = read(attrs.POSITION, 3);
        const base = positions.length / 3;
        positions.push(...pos);
        if (attrs.NORMAL === undefined) {
          const panel = new T.BufferGeometry();
          panel.setAttribute('position', new T.BufferAttribute(pos, 3));
          panel.setIndex(new T.BufferAttribute(ix, 1));
          panel.computeVertexNormals();
          normals.push(...panel.getAttribute('normal').array);
          panel.dispose();
        } else normals.push(...read(attrs.NORMAL, 3));
        const uv = read(attrs.TEXCOORD_0, 2);
        for (let p = 0; p < uv.length; p += 2)
          uvs.push(uv[p], (uv[p + 1] + prim.material) / palettes.length);
        for (let k = 0; k < ix.length; k += 3) {
          const a = ix[k],
            b = ix[k + 1],
            c = ix[k + 2];
          // Axle halves split at PS1 x=0. The converter flipped x and y.
          if (side === 0 || (pos[a * 3] + pos[b * 3] + pos[c * 3]) * side < 0)
            indices.push(base + a, base + b, base + c);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.scale(-1000, -1000, 1000);
      geo.computeBoundingSphere();
      return geo;
    });
  }
  return { pieces, palettes };
}

async function group(id: number, wheels: boolean) {
  const [glb, psm, tim] = await Promise.all(
    ['glb', 'psm', 'tim'].map((ext) => modelSource.read(id + '.' + ext)),
  );
  const { pieces, palettes } = geometry(glb, wheels);
  const materials: T.MeshStandardMaterial[] = [];
  return {
    ...articulation(psm),
    pieces,
    uses: 0,
    material(paint: number) {
      return (materials[paint] ??= new T.MeshStandardMaterial({
        map: texture(tim, palettes, paint),
        roughness: 0.46,
        metalness: 0.16,
        side: T.DoubleSide,
        alphaTest: 0.5,
      }));
    },
    release() {
      if (--this.uses > 0) return;
      for (const list of pieces) for (const part of list) part.dispose();
      for (const m of materials)
        if (m) {
          m.map?.dispose();
          m.dispose();
        }
      materials.length = 0;
    },
  };
}
type Part = Awaited<ReturnType<typeof group>>;
const cache = new Map<number, Promise<Part>>();
onPackChange(() => cache.clear());
function part(id: number, wheel = false) {
  if (!cache.has(id))
    cache.set(
      id,
      group(id, wheel).catch((error) => {
        cache.delete(id);
        throw error;
      }),
    );
  return cache.get(id)!;
}

class Assembly {
  readonly root = new T.Group();
  readonly nodes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  constructor(
    readonly data: Part,
    wheels = false,
  ) {
    data.uses++;
    for (const j of data.joints)
      for (const shape of data.pieces[j.piece]) {
        const node = new T.Mesh(shape, data.material(0));
        // Keep parent transforms in PS1 units. Apply converter reversal once on vertices.
        node.position.set(j.x, j.y, j.z);
        node.castShadow = node.receiveShadow = true;
        node.name = wheels ? 'Wheel' : 'Joint ' + j.piece;
        const parent = j.parent < 0 ? this.root : this.nodes[j.parent];
        parent.add(node);
        this.nodes.push(node);
      }
  }
  pose(time: number) {
    const { joints, keys, period } = this.data;
    let t = time % period,
      i = 0;
    while (t >= keys[i].duration) t -= keys[i++].duration;
    const u = t / keys[i].duration;
    for (let j = 0; j < joints.length; j++) {
      const a = keys[i].poses[j],
        b = keys[(i + 1) % keys.length].poses[j],
        p = joints[j],
        node = this.nodes[j];
      node.rotation.set(angle(a[0], b[0], u), angle(a[1], b[1], u), angle(a[2], b[2], u), 'YXZ');
      node.position.set(
        p.x + a[3] + u * (b[3] - a[3]),
        p.y + a[4] + u * (b[4] - a[4]),
        p.z + a[5] + u * (b[5] - a[5]),
      );
    }
  }
}

export class LocalRig {
  readonly root = new T.Group();
  readonly body: Assembly;
  readonly weapon: Assembly;
  readonly wheels: Assembly;
  private clock = 256;
  private paint = 0;
  private readonly scale: number;
  private readonly shell: T.MeshStandardMaterial;
  private readonly fins?: T.MeshStandardMaterial;
  private readonly wear = { value: 0 };
  private readonly scar = { value: new T.Vector2(1, 0.12) };
  constructor(
    body: Part,
    weapon: Part,
    wheels: Part,
    readonly tyre: Wheel,
    id: LocalGear,
  ) {
    this.body = new Assembly(body);
    // Share the source map but keep wear per fighter, including mirror matches.
    // Transform each joint into the same frame as the built-in castings.
    const inverse = new T.Matrix4();
    this.shell = body.material(0).clone();
    for (const node of this.body.nodes) node.material = this.shell;
    this.shell.onBeforeRender = () => {
      if (this.root.parent) inverse.copy(this.root.parent.matrixWorld).invert();
    };
    this.shell.onBeforeCompile = (shader) => {
      shader.uniforms.kitDamage = this.wear;
      shader.uniforms.kitCrack = this.scar;
      shader.uniforms.toRig = { value: inverse };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 toRig; varying vec3 vShellPos;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvShellPos=(toRig*modelMatrix*vec4(position,1.)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float kitDamage; varying vec3 vShellPos;' + armourGLSL,
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=armourCrack(outgoingLight,vShellPos,kitDamage);\n#include <opaque_fragment>',
        );
    };
    if (id === 'blitz') {
      // GearBuilder group 021 uses half-alpha only on part00. A second
      // pass keeps its fins from cutting holes into the solid body or deck.
      this.shell.alphaTest = 0.75;
      this.fins = this.shell.clone();
      this.fins.transparent = true;
      this.fins.depthWrite = false;
      this.fins.alphaTest = 0.25;
      this.fins.side = T.FrontSide;
      this.fins.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\nif (diffuseColor.a >= 0.75) discard;',
        );
      };
      const cowl = this.body.nodes[1];
      cowl.add(new T.Mesh(cowl.geometry, this.fins));
    }
    this.weapon = new Assembly(weapon);
    this.wheels = new Assembly(wheels, true);
    this.root.add(this.body.root, this.weapon.root, this.wheels.root);
    this.root.name = 'GearBuilder local model';
    // Group dimensions are in the same source units. Measuring the axle span
    // avoids scaling a small-bodied machine up to match a long sword tip.
    const [front, , rear] = this.wheels.nodes;
    const spacing = rear.position.z - front.position.z;
    if (!(spacing > 0)) throw Error('Invalid axle spacing for ' + id);
    this.scale = WHEELBASE / spacing;
    this.root.scale.set(this.scale, -this.scale, -this.scale);
    // Gaiki's larger rear tyres pitch the nose down. Solve for both
    // axle heights on the deck instead of stretching the wheels to fit.
    front.geometry.computeBoundingBox();
    rear.geometry.computeBoundingBox();
    const r0 = front.geometry.boundingBox!.max.y,
      r1 = rear.geometry.boundingBox!.max.y;
    const pitch = Math.asin((r1 - r0) / (rear.position.z - front.position.z));
    this.root.rotation.x = pitch;
    this.root.position.y =
      (r0 + front.position.y * Math.cos(pitch) - front.position.z * Math.sin(pitch)) * this.scale;
    this.weapon.pose(this.clock);
  }
  update(
    dt: number,
    rpm: number,
    angles: number[],
    recoil: number,
    explode: number,
    paint: number,
    damage = 0,
    crack?: T.Vector2,
  ) {
    this.wear.value = damage;
    if (crack) this.scar.value.copy(crack);
    if (this.paint !== paint) {
      this.paint = paint;
      this.shell.map = this.body.data.material(paint).map;
      if (this.fins) this.fins.map = this.shell.map;
    }
    const move = this.weapon.data.period;
    this.clock = (this.clock + Math.min(move * 7.5, 15360) * dt * rpm) % move;
    this.weapon.pose(this.clock);
    const distance = explode / this.scale;
    this.body.nodes[1].position.y = this.body.data.joints[1].y - distance * 0.56;
    for (let i = 1; i < this.weapon.nodes.length; i++) {
      const n = this.weapon.nodes[i];
      n.position.z += Math.sign(n.position.z) * (distance * 0.55 + recoil / this.scale);
    }
    for (let i = 0; i < 4; i++) {
      const wheel = this.wheels.nodes[i],
        axle = this.wheels.data.joints[i >> 1];
      const order = (axle.z < 0 ? 2 : 0) + (i & 1);
      wheel.rotation.x = angles[order];
      wheel.position.x = axle.x + (i & 1 ? 1 : -1) * distance * 0.48;
    }
  }
  dispose() {
    this.root.removeFromParent();
    this.shell.dispose();
    this.fins?.dispose();
    this.body.data.release();
    this.weapon.data.release();
    this.wheels.data.release();
  }
}

export async function loadStock(id: LocalGear, tyre: Wheel, swap = false) {
  const kit = kitFor(id);
  const attachment =
    swap && (id === 'phoenix' || id === 'gaiki') ? kitFor(id === 'phoenix' ? 'gaiki' : 'phoenix') : kit;
  const [body, weapon, wheels] = await Promise.all([
    part(kit.body),
    part(attachment.weapon),
    part(kit.wheels[tyre], true),
  ]);
  return new LocalRig(body, weapon, wheels, tyre, id);
}
