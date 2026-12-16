import * as T from 'three';
import type { GearState, World } from '../sim/types.ts';
import { ECHO_SECONDS } from '../sim/combat/state.ts';
import {
  signatureDefinition,
  type SignatureDefinition,
  signatureProgress,
  showdownProgress,
} from '../sim/combat/choreography.ts';
import { variants, sigils } from './signatureForms.ts';
import { spiritForms as forms, type Facets } from './spiritShapes.ts';

const ease = T.MathUtils.smoothstep;
const TAU = Math.PI * 2;
const sides = [1, -1];

// One depth-writing cel pass, one additive pass for the luminous strokes.
// Bake each moving part into the same streaming buffer. Many dragon joints
// and feathers therefore cost no extra draw calls, even in a super clash.
class Pass {
  private readonly positions: T.BufferAttribute;
  private readonly colours: T.BufferAttribute;
  private readonly local = new T.Object3D();
  private readonly transform = new T.Matrix4();
  private offset = 0;
  readonly mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  constructor(additive: boolean, capacity: number) {
    const geometry = new T.BufferGeometry();
    this.positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
      T.DynamicDrawUsage,
    );
    this.colours = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position', this.positions);
    geometry.setAttribute('tint', this.colours);
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: !additive,
      side: T.DoubleSide,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `attribute vec3 tint;
        varying vec3 ink;
        void main() {
          ink=tint;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec3 ink;
        void main(){gl_FragColor=vec4(ink,1.);}`,
    });
    material.forceSinglePass = true;
    this.mesh = new T.Mesh(geometry, material);
    this.mesh.name = additive ? 'Spectral light' : 'Spirit facets';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 63 : 62;
    this.mesh.visible = false;
  }
  clear() {
    this.offset = 0;
    this.mesh.visible = false;
  }
  draw(
    parent: T.Matrix4,
    shape: Facets,
    x: number,
    y: number,
    z: number,
    pitch: number,
    yaw: number,
    roll: number,
    sx: number,
    sy = sx,
    sz = sx,
    gain = 1,
    fire = 0,
  ) {
    if (gain < 0.01 || Math.abs(sx) < 0.001 || Math.abs(sy) < 0.001) return;
    const o = this.local;
    o.position.set(x, y, z);
    o.rotation.set(pitch, yaw, roll, 'YXZ');
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    const m = this.transform.multiplyMatrices(parent, o.matrix).elements;
    const { xyz, rgb } = shape;
    const out = this.positions.array,
      colour = this.colours.array;
    if (this.offset + xyz.length > out.length) return;
    let j = this.offset;
    for (let i = 0, k = 0; i < xyz.length; i += 9, k += 3) {
      const r = rgb[k],
        g = rgb[k + 1],
        b = rgb[k + 2];
      // Transfer ice blues to golden amber during the rising release.
      const red = gain * (r + (Math.min(1, b * 1.31) - r) * Math.min(1, fire * 1.57)),
        green = gain * g * (1 - fire * 0.24),
        blue = gain * (b + (r * 0.34 - b) * Math.min(1, fire * 1.37));
      for (let n = i; n < i + 9; n += 3, j += 3) {
        const x = xyz[n],
          y = xyz[n + 1],
          z = xyz[n + 2];
        out[j] = m[0] * x + m[4] * y + m[8] * z + m[12];
        out[j + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        out[j + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        colour[j] = red;
        colour[j + 1] = green;
        colour[j + 2] = blue;
      }
    }
    this.offset = j;
  }
  finish() {
    if (!this.offset) return;
    this.mesh.visible = true;
    this.mesh.geometry.setDrawRange(0, this.offset / 3);
    this.positions.clearUpdateRanges();
    this.colours.clearUpdateRanges();
    this.positions.addUpdateRange(0, this.offset);
    this.colours.addUpdateRange(0, this.offset);
    this.positions.needsUpdate = this.colours.needsUpdate = true;
  }
}

// Project the operator and opponent into the same mask in the vertex shader.
// The arena fades towards ink, but both machines stay visible. No copying
// render targets or mutating scene lights, fog, renderer or camera state.
function night() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        strength: { value: 0 },
        fire: { value: 0 },
        clock: { value: 0 },
        hero: { value: new T.Vector3() },
        rival: { value: new T.Vector3() },
      },
      vertexShader: `
      varying vec2 p;
      varying vec3 a,b;
      uniform vec3 hero,rival;
      vec3 projectGear(vec3 at,float ratio) {
        vec4 v=projectionMatrix*viewMatrix*vec4(at,1.);
        float depth=max(v.w,.02);
        return vec3(v.xy*vec2(ratio,1.)/depth, projectionMatrix[1][1]/depth);
      }
      void main() {
        float ratio=projectionMatrix[1][1]/projectionMatrix[0][0];
        p=position.xy*vec2(ratio,1.);
        a=projectGear(hero,ratio);
        b=projectGear(rival,ratio);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      varying vec3 a,b;
      uniform float clock,strength,fire;
      void main() {
        vec2 d=p-a.xy;
        float ra=length(d)/a.z, rb=length(p-b.xy)/b.z;
        float fade=smoothstep(.57,2.,min(ra,rb));
        float angle=atan(d.y,d.x+.00001);
        float wave=sin(angle*43.+clock)*sin(angle*87.-clock*.7);
        float streak=pow(max(0.,wave),6.)*max(0.,1.-ra*.139);
        vec3 tint=mix(vec3(.1,.59,1.),vec3(1.,.48,.077),fire);
        float shafts=pow(.5+.5*cos(d.x*27.+2.*cos(d.x*63.-clock)),4.)*.12;
        vec3 shade=vec3(.007,.015,.06)+tint*(.23/(1.+ra*.67)+streak*.41+shafts*fire);
        gl_FragColor=vec4(shade,strength*mix(.08,.948,fade));
      }`,
    }),
  );
  mesh.name = 'Cel night';
  mesh.frustumCulled = false;
  mesh.renderOrder = 61;
  mesh.visible = false;
  return mesh;
}

export class Spirits {
  private readonly veil = night();
  private prepared = false;
  private readonly solid = new Pass(false, 24000);
  private readonly glow = new Pass(true, 21000);
  private readonly base = new T.Object3D();
  private readonly joint = new T.Object3D();
  private readonly birdPose = new T.Matrix4();
  constructor(scene: T.Scene) {
    scene.add(this.veil, this.solid.mesh, this.glow.mesh);
  }
  reset() {
    this.solid.clear();
    this.glow.clear();
    this.veil.visible = false;
  }
  dispose() {
    for (const m of [this.solid.mesh, this.glow.mesh, this.veil]) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    }
  }
  update(w: World, reduced: boolean) {
    this.reset();
    const u = this.veil.material.uniforms;
    let strength = 0;
    // A signature always takes the stage, even if an earlier contact is
    // still ringing. Replays reconstruct the shorter echo from pose alone.
    let reserved = false;
    for (const f of w.fighters) if (f.phase || f.clash > 0) reserved = true;
    for (const f of w.fighters) {
      if (!reserved && f.echo > 0 && !f.ko && !f.inverted) this.echo(f, w.fighters[f.target], reduced);
      if (!f.phase || f.ko) continue;
      const def = signatureDefinition(f);
      if (!def) continue;
      const showdown = showdownProgress(f);
      const dual = showdown >= 0;
      const t = dual
        ? 0.12 + 0.65 * ease(showdown, 0, 0.59) + 0.11 * ease(showdown, 0.59, 1)
        : signatureProgress(f);
      const isDragon = def.pattern === 'dragon' || def.pattern === 'multi';
      const exposure =
        ease(t, 0.06, 0.25) *
        (1 - ease(t, 0.55, 0.89)) *
        (isDragon || def.pattern === 'dive' ? 1 : 0.52);
      if (exposure > strength) {
        strength = exposure;
        const other = w.fighters[f.target] ?? f;
        u.hero.value.set(f.x, f.y + 0.48, f.z);
        u.rival.value.set(other.x, other.y + 0.48, other.z);
        u.fire.value = isDragon ? ease(t, 0.41, 0.6) : 1 - ease(t, 0.32, 0.51);
        u.clock.value = reduced ? 0 : t * 4;
      }
      this.base.position.set(f.x, f.y, f.z);
      this.base.rotation.y = f.yaw;
      this.base.updateMatrix();
      if (isDragon) this.dragon(t, dual, reduced, f, def.pattern === 'multi');
      else if (def.pattern === 'dive')
        this.phoenix(
          t,
          dual,
          reduced,
          def.gear === 'eagle' ? variants.eagle : def.gear === 'black' ? variants.black : forms,
        );
      else this.sigil(t, def.pattern, reduced);
    }
    u.strength.value = strength * (reduced ? 0.38 : 1);
    this.veil.visible = strength > 0.02;
    this.solid.finish();
    this.glow.finish();
    // Register all three persistent buffers together on first arena render.
    // Empty passes have zero vertices. Avoid a first-cast GPU upload spike
    // and keep the resource footprint constant through repeat launches.
    if (!this.prepared) {
      for (const mesh of [this.solid.mesh, this.glow.mesh, this.veil]) {
        if (!mesh.visible) mesh.geometry.setDrawRange(0, 0);
        mesh.visible = true;
      }
      this.prepared = true;
    } else if (this.veil.visible) this.veil.geometry.setDrawRange(0, 6);
  }
  private firebird(
    y: number,
    z: number,
    pitch: number,
    flap: number,
    scale: number,
    bird: typeof variants.eagle = forms,
  ) {
    if (scale < 0.001) return;
    const joint = this.joint;
    joint.position.set(0, y, z);
    joint.rotation.set(pitch, 0, 0);
    joint.scale.setScalar(scale);
    joint.updateMatrix();
    const perch = this.birdPose.multiplyMatrices(this.base.matrix, joint.matrix);
    this.solid.draw(perch, bird.firebird, 0, 0, 0, 0, 0, 0, 1);
    for (const s of sides)
      this.solid.draw(perch, bird.flight, 0.139 * s, 0.128, 0, 0, 0, flap * s, s, 1, 1);
  }

  // Stretch each plate to overlap its neighbours on tight curves.
  private segment(
    x: number,
    y: number,
    z: number,
    px: number,
    py: number,
    pz: number,
    size: number,
    fire: number,
    halo: number,
  ) {
    const dx = px - x,
      dy = py - y,
      dz = pz - z;
    const pitch = -Math.atan2(dy, Math.hypot(dx, dz)),
      yaw = Math.atan2(dx, dz);
    const length = 3.54 * Math.hypot(dx, dy, dz);
    const mx = (x + px) * 0.5,
      my = (y + py) * 0.5,
      mz = (z + pz) * 0.5;
    this.solid.draw(
      this.base.matrix,
      forms.plate,
      mx,
      my,
      mz,
      pitch,
      yaw,
      0,
      size,
      size,
      length,
      1,
      fire,
    );
    if (halo > 0)
      this.glow.draw(
        this.base.matrix,
        forms.plate,
        mx,
        my,
        mz,
        pitch,
        yaw,
        0,
        size * 1.31,
        size * 1.31,
        length,
        halo,
      );
  }

  // A single wingbeat or a half-coil follows an earned exchange. Aim down
  // the line of contact so a spinning chassis can't whip the trail around.
  // Keep the big blade, seal, night mask and beam exclusive to signatures.
  private echo(f: GearState, rival: GearState | undefined, reduced: boolean) {
    const t = 1 - f.echo / ECHO_SECONDS;
    const pulse = ease(t, 0, reduced ? 0.35 : 0.18) * (1 - ease(t, 0.55, 1));
    if (pulse < 0.005) return;
    this.base.position.set(f.x, f.y, f.z);
    this.base.rotation.y = rival && rival !== f ? Math.atan2(rival.x - f.x, rival.z - f.z) : f.yaw;
    this.base.updateMatrix();
    const pose = this.base.matrix;
    const u = reduced ? 0.48 : t;
    if (f.gear.id === 'phoenix') {
      const flap = 0.25 * Math.cos(TAU * u);
      const span = 0.49 * pulse;
      for (const side of sides) {
        this.glow.draw(
          pose,
          forms.aura,
          0.5 * side,
          0.64,
          -0.28,
          0,
          0.62 * side,
          (0.2 + flap) * side,
          span * side,
          span,
          span * 1.32,
          (reduced ? 0.15 : 0.38) * pulse,
        );
      }
      this.firebird(1.12 + u * 0.96, -1.46 + u * 2.28, -0.32, flap, 0.385 * pulse);
      if (!reduced)
        for (let i = 0; i < 9; i++) {
          const age = (i * 0.371 + t) % 1;
          const size = 0.42 * pulse * Math.sin(Math.PI * age);
          this.solid.draw(
            pose,
            forms.feather,
            Math.sin(i * 7.1) * (0.5 + age),
            1.16 + 0.71 * u - 0.63 * age,
            -1.5 + 2.28 * u - 1.76 * age,
            age * 4,
            i,
            0.72 * i,
            size,
          );
        }
    } else if (f.gear.id === 'gaiki') {
      // Head travels along the tangent, then banks towards the rival as
      // the tapering body draws a blue crescent around the rear axle.
      const sweep = -3.36 + 3.74 * ease(u, 0, 1);
      let prevX = 0,
        prevZ = 0,
        prevY = 0;
      for (let i = 0; i <= 24; i++) {
        const part = i / 24;
        const a = sweep - part * 3.38;
        const x = Math.sin(a) * 1.28,
          z = Math.cos(a) * 1.1 - 0.29;
        const y = 0.76 + (1 - part) * (0.56 + 0.55 * u) + 0.14 * Math.sin(a * 3);
        const size = 0.484 * pulse * (1 - part * 0.89);
        if (i === 0) {
          this.solid.draw(pose, forms.dragon, x, y, z, -0.17, sweep + 1.42 - 0.82 * u, -0.14, size);
        } else {
          this.segment(x, y, z, prevX, prevY, prevZ, size, 0, reduced ? 0 : 0.13 * pulse);
        }
        prevX = x;
        prevY = y;
        prevZ = z;
      }
    }
  }
  private sigil(t: number, p: SignatureDefinition['pattern'], reduced: boolean) {
    const pose = this.base.matrix;
    const size = ease(t, 0.12, 0.43) * (1 - ease(t, 0.81, 0.97));
    if (size < 0.001) return;
    const surge = ease(t, 0.51, 0.8);
    const turn = reduced ? 0 : t * 12;
    const gain = (reduced ? 0.33 : 0.68) * size;
    switch (p) {
      case 'counter':
      case 'pit':
      case 'flash':
        for (let i = 0; i < 3; i++) {
          const radius = (0.62 + i * 0.16) * size;
          // Crusher compresses at the tip, then opens out like a shock front.
          const depth =
            p === 'counter' ? 0.78 + (i + 1) * (0.88 - size * 0.71 + surge * 0.23) : -0.31 - i * 0.52;
          this.glow.draw(
            pose,
            p === 'flash' ? sigils.bolt : sigils.pulse,
            0,
            0.56,
            depth,
            Math.PI / 2,
            0,
            turn + i,
            radius,
            1,
            radius,
            gain * (1 - i * 0.18),
          );
        }
        break;
      case 'inferno':
        for (const side of sides) {
          this.glow.draw(
            pose,
            sigils.flame,
            side * 0.64,
            0.22,
            1,
            -0.35,
            turn * side,
            side * 0.22,
            0.53 * size,
            0.76 * size,
            0.53 * size,
            gain,
          );
          this.glow.draw(
            pose,
            sigils.saw,
            side * 0.42,
            0.32,
            1,
            0,
            turn * side,
            0,
            0.66 * size,
            0.7,
            0.66 * size,
            gain,
          );
        }
        break;
      case 'saw':
        this.glow.draw(pose, sigils.saw, 0, 0.38, 0.54, 0, turn, 0, 1.18 * size, 1, 1.18 * size, gain);
        break;
      case 'plow':
      case 'tornado':
      case 'gale':
        this.glow.draw(
          pose,
          p === 'tornado' ? sigils.drill : sigils.funnel,
          0,
          0.08,
          0,
          p === 'plow' ? -0.88 : 0.13,
          turn,
          0,
          1.62 * size,
          1.12 * size,
          1.62 * size,
          gain,
        );
        break;
      case 'booster':
        for (const side of sides)
          this.glow.draw(
            pose,
            sigils.drill,
            side * 0.39,
            0.44,
            -0.91,
            -Math.PI / 2,
            0,
            turn * side,
            0.24 * size,
            0.9 * size,
            0.24 * size,
            gain,
          );
        break;
      case 'quake':
        for (const side of sides)
          this.glow.draw(
            pose,
            sigils.shock,
            0,
            1.23 + side * 0.54 - surge * 0.6,
            1.15,
            0,
            0,
            0,
            size,
            1,
            size,
            gain,
          );
        break;
      case 'paw':
        for (const side of sides)
          this.glow.draw(
            pose,
            sigils.claw,
            0,
            0.41,
            0.25,
            0,
            -side * surge * 0.24,
            0,
            side * size,
            size,
            size,
            gain,
          );
        break;
      case 'crescent':
        this.glow.draw(pose, sigils.claw, -0.65, 0.45, 0.15, -0.24, 0.08, 1.38, size, size, size, gain);
        break;
      case 'mist':
        for (const side of sides)
          this.glow.draw(
            pose,
            sigils.drill,
            side,
            0.12,
            -0.57,
            -0.52,
            turn * side,
            0,
            0.75 * size,
            0.84 * size,
            0.75 * size,
            gain * 0.45,
          );
        break;
      case 'upper':
        this.glow.draw(
          pose,
          sigils.funnel,
          0,
          0.08,
          1.03,
          0.06,
          turn,
          0,
          0.81 * size,
          (0.63 + 0.88 * surge) * size,
          0.81 * size,
          gain,
        );
        break;
    }
  }

  private phoenix(t: number, dual: boolean, reduced: boolean, plume: typeof variants.eagle) {
    const pose = this.base.matrix;
    const dive = ease(t, 0.53, 0.77);
    const scale = ease(t, 0.06, 0.26) * (1 - ease(t, dual ? 0.62 : 0.34, dual ? 0.8 : 0.555));
    // Lower the blade point first, then sweep it from the shoulder towards
    // the weapon axis. In a showdown it stays above the lock like a crest.
    const swordTilt = dual ? -0.39 * dive : -1.21 * ease(t, 0.322, 0.512);
    this.solid.draw(
      pose,
      plume.sword,
      0,
      0.73 + (1 - scale) * 1.07,
      0.11 - 0.93 * scale + 1.46 * dive,
      swordTilt,
      reduced ? 0 : 0.22 * Math.sin(7 * t),
      -0.14,
      scale,
    );
    const unfurl = ease(t, 0.125, 0.344) * (1 - ease(t, 0.83, 0.988));
    const flap = reduced ? 0.24 : 0.29 * Math.sin(t * 24);
    for (const s of sides) {
      this.glow.draw(
        pose,
        plume.aura,
        s * 0.346,
        0.639,
        -0.16,
        0.08,
        s * 0.42,
        s * (0.19 + flap * 0.6),
        s * 0.792 * unfurl,
        0.9 * unfurl,
        1.15 * unfurl,
        reduced ? 0.245 : 0.443,
      );
    }
    const bird = ease(t, 0.29, 0.49) * (1 - ease(t, 0.81, 1));
    this.firebird(
      2.79 - (dual ? 0.51 : 1.41) * dive,
      -0.21 + (dual ? -0.09 : 0.93) * dive,
      0.17 * dive,
      flap,
      bird * (dual ? 0.82 : 1),
      plume,
    );
    if (unfurl <= 0 || reduced) return;
    for (let i = 0; i < 38; i++) {
      const age = (i * 0.618 + t * 1.97) % 1,
        a = TAU * i * 0.271 + t * 3.1;
      const span = 0.53 + age * 2.15;
      const size = Math.sin(age * Math.PI) * unfurl;
      this.solid.draw(
        pose,
        plume.feather,
        span * Math.sin(a),
        1.44 + span * 0.541 * Math.cos(a),
        0.12 - age * 3.897,
        age * 8,
        a,
        0.61 * i,
        size * 0.884,
      );
    }
  }
  private dragon(t: number, dual: boolean, reduced: boolean, f: GearState, multi: boolean) {
    const pose = this.base.matrix;
    const flare = ease(t, 0.477, 0.702);
    const rise = ease(t, 0.11, 0.318);
    const fade = 1 - ease(t, 0.82, 0.993);
    const spiral = rise * fade;
    const turn = reduced ? 0 : t * 3.5;
    const radius = dual ? 0.684 : 1;
    this.glow.draw(
      pose,
      forms.seal,
      0,
      0.061 - f.y,
      0,
      0,
      -turn * 0.24,
      0,
      spiral * radius,
      1,
      spiral * radius,
      (0.224 + 0.641 * flare) * (reduced ? 0.59 : 1),
    );
    const lattice = rise * (1 - ease(t, 0.553, 0.819));
    this.glow.draw(
      pose,
      forms.lattice,
      0,
      0.091,
      0,
      0,
      turn,
      0,
      radius * rise,
      Math.max(0.12, rise),
      radius * rise,
      lattice * (reduced ? 0.115 : 0.315),
      flare,
    );
    if (spiral < 0.01) return;
    if (!reduced)
      for (let i = 0; i < 40; i++) {
        const h = (i * 0.618 + t * 1.535) % 1;
        const a = i * 2.39 + turn * 2.1;
        const d = radius * (2.39 - 0.25 * Math.sin(Math.PI * h));
        this.glow.draw(
          pose,
          forms.plate,
          Math.cos(a) * d,
          0.124 + 3.34 * h,
          Math.sin(a) * d,
          h,
          a,
          a,
          0.114,
          0.114,
          0.166,
          spiral,
          flare,
        );
      }
    // Coil up from below. The articulated chain samples progressively
    // older points on the same parametric path as the head, tapering to ice.
    const surge = ease(t, 0.551, 0.75);
    const arc = (reduced ? 0.24 : 1.01) * TAU * (1 - ease(t, 0.12, 0.386));
    let prevX = 0,
      prevZ = 0,
      prevY = 0;
    for (let i = 0; i <= 48; i++) {
      const part = i / 48;
      const a = arc - part * TAU * 1.01;
      const dist = radius * (1.91 + 0.224 * Math.sin(11 * part + t * 9));
      const front = 1 - ease(part, 0, 0.21);
      const x = Math.sin(a) * dist * (1 - front * flare);
      const z = Math.cos(a) * dist * (1 - front * flare) + front * flare * (dual ? 0.13 : 0.46);
      const y =
        0.39 +
        (1 - part) * (2.426 + 0.344 * Math.sin(10 * part + 3 * t)) -
        front * surge * (dual ? 0.191 : 0.416);
      const size = ease(rise, part * 0.79, part * 0.79 + 0.21) * fade * (1 - part * 0.86);
      if (i === 0) {
        this.solid.draw(
          pose,
          forms.dragon,
          x,
          y,
          z,
          0.092,
          arc + 0.799 * (1 - flare),
          0,
          size,
          size,
          size,
          1,
          flare,
        );
      } else {
        const sy = size * (0.96 + 0.075 * Math.sin(i * 2));
        this.segment(x, y, z, prevX, prevY, prevZ, sy, flare, 0);
      }
      prevX = x;
      prevY = y;
      prevZ = z;
    }
    // Two lesser heads uncurl in opposite directions. Both sweep in
    // towards the wedge on release, trailing tapered articulated plates.
    if (multi)
      for (const side of sides) {
        for (let i = 0; i <= 18; i++) {
          const k = i / 18;
          const angle = 0.97 - 3.8 * k + turn * 0.31;
          const x = side * radius * (0.52 + 1.08 * Math.sin(angle));
          const y = 0.32 + (1 - k) * (1.58 + 0.36 * Math.cos(angle * 2));
          const z = radius * (0.17 + 1.18 * Math.cos(angle)) + surge * (1 - k) * 1.04;
          const size = 0.68 * spiral * (1 - 0.8 * k);
          if (!i)
            this.solid.draw(
              pose,
              forms.dragon,
              x,
              y,
              z,
              0.05,
              -side * surge * 0.34,
              0,
              size,
              size,
              size,
              1,
              0.18 * flare,
            );
          else this.segment(x, y, z, prevX, prevY, prevZ, size, 0.18 * flare, 0.14);
          prevX = x;
          prevY = y;
          prevZ = z;
        }
      }
    // A miss passes HITSTOP with zero hold, and never fires the beam.
    if (f.phase === 'HITSTOP' && f.phaseTime > 0) {
      this.glow.draw(
        pose,
        forms.beam,
        0,
        0.117,
        1.137,
        0,
        0,
        0,
        0.637,
        1,
        0.637,
        reduced ? 0.134 : 0.51,
      );
    }
  }
}
