// The factory batches castings by moving assembly. Each vertex carries its
// surface response so a brushed sword, enamel panel and rubber tread can share a draw.
import * as THREE from 'three';
import { armourGLSL } from './fracture.ts';

export type Vec = [number, number, number];
export type Coat = [number, number, number, number?]; // sRGB, roughness, metalness, emission
export type Section = [number, number, number, number, number, number?]; // z, center x, half-width, sill, roof, roof width
export const titanium: Coat = [0x8c9da9, 0.34, 0.76];
export const steel: Coat = [0xc3ccd2, 0.24, 0.83];
export const graphite: Coat = [0x28343f, 0.48, 0.54];
export const recess: Coat = [0x121923, 0.59, 0.26];
export const gold: Coat = [0xd79a31, 0.31, 0.7];
export const ivory: Coat = [0xe9e8df, 0.38, 0.22];
export const rubber: Coat = [0x272b30, 0.82, 0.04];
const up = new THREE.Vector3(0, 1, 0);

export interface MotorUniforms {
  decal: { value: number };
  paint: { value: number };
  motorAngle: { value: number };
  damage: { value: number };
  crack: { value: THREE.Vector2 };
  spirit: { value: number };
  fade: { value: number };
  studs: { value: number };
  stance: { value: number };
  flex: { value: number };
}
export function kitMaterial(uniforms: MotorUniforms) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      kitDecal: uniforms.decal,
      kitPaint: uniforms.paint,
      kitMotor: uniforms.motorAngle,
      kitDamage: uniforms.damage,
      kitCrack: uniforms.crack,
      kitPulse: uniforms.spirit,
      kitFade: uniforms.fade,
      kitStuds: uniforms.studs,
      kitStance: uniforms.stance,
      kitFlex: uniforms.flex,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 finish, axle, pivot;
        varying vec3 vFinish, vKitPos;
        uniform float kitMotor, kitStuds, kitStance, kitFlex;
        // Axle length encodes gearing. Size 3 is a limited-travel jaw or
        // aero linkage. Size 4 is a light vane with less throw and springback.
        vec3 crank(vec3 v) {
          float l=length(axle);
          if(l<0.001) return v;
          vec3 axis=axle/l;
          float a=kitMotor*l;
          if(l>3.9) a=kitStance*.08+sin(kitMotor*.22)*.01+kitFlex*.075;
          else if(l>2.9) a=kitStance*.11+sin(kitMotor*.22)*.046+kitFlex*.08;
          float c=cos(a);
          return v*c+cross(axis,v)*sin(a)+axis*dot(axis,v)*(1.0-c);
        }`,
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed = crank(transformed-pivot)+pivot; if(finish.z < 0.0){transformed.yz *= mix(.73,1.0,kitStuds);}',
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal=crank(objectNormal);',
      )
      .replace(
        '#include <color_vertex>',
        '#include <color_vertex>\nvFinish = finish; vKitPos=position;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vFinish, vKitPos; uniform float kitDecal, kitPaint, kitDamage, kitPulse, kitFade;' + armourGLSL,
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif(kitFade>0.01 && mod(floor(gl_FragCoord.x)+2.0*floor(gl_FragCoord.y),4.0)<kitFade*3.0)discard; ' +
          'if(kitPaint>0.5 && vFinish.y>0.247 && vFinish.y<0.36){' +
          'vec3 lacquer=kitPaint<1.5?vec3(.88,.035,.114):kitPaint<2.5?vec3(.018,.69,.56):vec3(.47,.12,.94);' +
          'float shade=dot(diffuseColor.rgb,vec3(.45,.8,.55)); diffuseColor.rgb= lacquer*(.34+shade)+vec3(max(0.,shade-.65)*.2);}' +
          `if(kitDecal>.5 && vFinish.y>.245 && vFinish.y<.36 && vKitPos.y>.42){
            float along=abs(vKitPos.x)-.24*vKitPos.z;
            float kink=clamp((vKitPos.z+.08)*11.,0.,1.)*.19;
            float d=kitDecal<1.5?min(abs(along-.21)-.036,abs(along-.31)-.014):abs(along+kink-.43)-.046;
            float aa=max(fwidth(d),.001);
            vec3 ink=kitDecal<1.5?vec3(.95,.98,1.):vec3(1.,.58,.015);
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,1.-smoothstep(-aa,aa,d));
          }` +
          'diffuseColor.rgb *= 1.0-.33*kitDamage; if(kitPulse>0.0 && vFinish.y>0.24 && vFinish.y<0.4){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.108,.69),kitPulse*.84);}',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor *= vFinish.x;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor *= vFinish.y;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * max(vFinish.z,0.0) + vec3(.036,.25,1.0)*kitPulse*(.045 + max(vFinish.z,0.0));',
      )
      .replace(
        '#include <opaque_fragment>',
        `// A thin clear coat catches the edge of lacquered armour. Keep
        // reflectance in the display gamut under both studio and stadium lights.
        float facing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float polish=1.-smoothstep(.32,.67,vFinish.x);
        outgoingLight+=vec3(.17,.21,.26)*polish*facing*facing*facing;
        vec3 excess=max(outgoingLight-vec3(.69),vec3(0.));
        outgoingLight=min(outgoingLight,vec3(.69))+excess/(1.+excess*3.2258);
        outgoingLight=armourCrack(outgoingLight,vKitPos,kitDamage);
        #include <opaque_fragment>`,
      );
  };
  return material;
}

export class Casting {
  private axles: number[] = [];
  private pivots: number[] = [];
  private jointAxis: Vec = [0, 0, 0];
  private jointCenter: Vec = [0, 0, 0];
  joint(center: Vec = [0, 0, 0], axis: Vec = [0, 0, 0]) {
    this.jointAxis = axis;
    this.jointCenter = center;
  }
  private offset: Vec = [0, 0, 0];
  private partScale?: Vec;
  // Position a static subassembly before it is batched with the chassis.
  place(offset: Vec, scale?: Vec) {
    this.partScale = scale;
    this.offset = offset;
  }
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private finishes: number[] = [];

  private write(geometry: THREE.BufferGeometry, coat: Coat) {
    if (this.partScale) geometry.scale(...this.partScale);
    const source = geometry.index ? geometry.toNonIndexed() : geometry;
    const p = source.getAttribute('position'),
      n = source.getAttribute('normal');
    const c = new THREE.Color(coat[0]);
    for (let i = 0; i < p.count; i++) {
      this.positions.push(
        p.getX(i) + this.offset[0],
        p.getY(i) + this.offset[1],
        p.getZ(i) + this.offset[2],
      );
      this.normals.push(n.getX(i), n.getY(i), n.getZ(i));
      this.colors.push(c.r, c.g, c.b);
      this.axles.push(...this.jointAxis);
      this.pivots.push(...this.jointCenter);
      this.finishes.push(coat[1], coat[2], coat[3] ?? 0);
    }
    if (source !== geometry) source.dispose();
    geometry.dispose();
  }

  geometry() {
    const geometry = new THREE.BufferGeometry();
    for (const [name, data] of [
      ['position', this.positions],
      ['normal', this.normals],
      ['color', this.colors],
      ['finish', this.finishes],
      ['axle', this.axles],
      ['pivot', this.pivots],
    ] as const)
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(data, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }

  private triangles(vertices: number[], coat: Coat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    this.write(g, coat);
  }

  // A thin cut plate with independent outward normals on each face.
  panel(coat: Coat, points: Vec[]) {
    const faces: number[] = [];
    for (let i = 2; i < points.length; i++) {
      const a = points[0],
        b = points[i - 1],
        c = points[i];
      faces.push(...a, ...b, ...c, ...a, ...c, ...b);
    }
    this.triangles(faces, coat);
  }

  shell(coat: Coat, rows: Section[]) {
    const rings = rows.map(([z, x, w, bottom, roof, brow = 0.53]) => {
      const side = bottom + 0.58 * (roof - bottom);
      const points = [
        [x - w * 0.88, bottom, z],
        [x - w, side, z],
        [x - w * brow, roof, z],
        [x + w * brow, roof, z],
        [x + w, side, z],
        [x + w * 0.88, bottom, z],
      ].map((p) => new THREE.Vector3(...p));
      const ring: number[][] = [];
      for (let i = 0; i < 6; i++) {
        const v = points[i],
          before = points[(i + 5) % 6],
          after = points[(i + 1) % 6];
        const radius = Math.min(0.022, 0.15 * v.distanceTo(before), 0.15 * v.distanceTo(after));
        const a = v.clone().lerp(before, radius / Math.max(0.0001, v.distanceTo(before)));
        const b = v.clone().lerp(after, radius / Math.max(0.0001, v.distanceTo(after)));
        ring.push(
          a.toArray(),
          a.clone().add(b).multiplyScalar(0.25).addScaledVector(v, 0.5).toArray(),
          b.toArray(),
        );
      }
      return ring;
    });
    const vertices: number[] = [],
      sides = rings[0].length;
    const tri = (a: number[], b: number[], c: number[]) => vertices.push(...a, ...b, ...c);
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j - 1],
        b = rings[j];
      for (let k = 0; k < sides; k++) {
        const n = (k + 1) % sides;
        tri(a[k], b[k], b[n]);
        tri(a[k], b[n], a[n]);
      }
    }
    for (let k = 1; k < sides - 1; k++) {
      tri(rings[0][0], rings[0][k], rings[0][k + 1]);
      const end = rings[rings.length - 1];
      tri(end[0], end[k + 1], end[k]);
    }
    this.triangles(vertices, coat);
  }

  paired(coat: Coat, rows: Section[]) {
    for (const sign of [-1, 1])
      this.shell(
        coat,
        rows.map(([z, x, ...rest]) => [z, x * sign, ...rest]),
      );
  }

  rod(coat: Coat, from: Vec, to: Vec, r0: number, r1 = r0, sides = 12) {
    const start = new THREE.Vector3(...from),
      end = new THREE.Vector3(...to),
      dir = end.clone().sub(start);
    const g = new THREE.CylinderGeometry(r1, r0, dir.length(), sides);
    const center = start.lerp(end, 0.5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()));
    g.translate(center.x, center.y, center.z);
    this.write(g, coat);
  }

  box(coat: Coat, at: Vec, size: Vec, angle: Vec = [0, 0, 0]) {
    const g = new THREE.BoxGeometry(...size);
    g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...angle)));
    g.translate(...at);
    this.write(g, coat);
  }

  jewel(coat: Coat, at: Vec, size: Vec) {
    const g = new THREE.OctahedronGeometry(1);
    g.rotateY(Math.PI / 4);
    g.scale(...size);
    g.translate(...at);
    this.write(g, coat);
  }

  ring(coat: Coat, at: Vec, radius: number, thickness: number, axis: 'x' | 'y' | 'z', segments = 28) {
    const g = new THREE.TorusGeometry(radius, thickness, 5, segments);
    if (axis === 'x') g.rotateY(Math.PI / 2);
    if (axis === 'y') g.rotateX(Math.PI / 2);
    g.translate(...at);
    this.write(g, coat);
  }
}
