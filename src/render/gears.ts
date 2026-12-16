// Render adapter. The simulation owns all positions, commands, collisions and
// timers. Cosmetic springs, axle phase and the VT carriage live exclusively here.
import * as THREE from 'three';
import type { SimEvent } from '../sim/events.ts';
import { phaseProgress } from '../sim/combat/choreography.ts';
import { contactProfile } from '../sim/physics/contact.ts';
import type { Gear, GearState, VT, Wheel } from '../sim/types.ts';
import { bankHeight, bankNormal, rimDistance } from '../sim/physics/bowlSdf.ts';
import { kitMaterial, type MotorUniforms } from './gearGeometry.ts';
import type { LocalRig } from './localBuilder.ts';
import { modelSource, supported, type LocalGear } from './gearPack.ts';
import { castKit, type Mount } from './gearKits.ts';
import { WHEELBASE } from './modelScale.ts';

type Template = {
  body: THREE.BufferGeometry;
  front: THREE.BufferGeometry;
  rear?: THREE.BufferGeometry;
  cell: THREE.BufferGeometry;
  wheel: THREE.BufferGeometry;
  mounts: Mount[];
  frontAt: [number, number, number];
  uses: number;
};
const templates = new WeakMap<Gear, Template>();
function acquire(gear: Gear): Template {
  let template = templates.get(gear);
  if (!template) {
    const kit = castKit(gear);
    template = {
      body: kit.body.geometry(),
      front: kit.front.geometry(),
      rear: kit.rear?.geometry(),
      cell: kit.cell.geometry(),
      wheel: kit.wheel.geometry(),
      mounts: kit.axles,
      frontAt: kit.frontPivot,
      uses: 0,
    };
    templates.set(gear, template);
  }
  template.uses++;
  return template;
}
function release(gear: Gear, template: Template) {
  if (--template.uses > 0) return;
  for (const shape of [template.body, template.cell, template.wheel, template.front]) shape.dispose();
  template.rear?.dispose();
  templates.delete(gear);
}

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
const slidePosition = (vt: VT) => (vt === 'FRONT_DASH' ? 0.22 : vt === 'REAR_SPIN' ? -0.2 : 0);
const TAU = 2 * Math.PI;
const camouflage = /misty|cloak|shadow/i;

// Exact solution for a damped spring after a velocity kick. One update per
// rendered pose, including hit stop and replay rates. No integration substeps.
class Kick {
  offset = 0;
  private velocity = 0;
  private readonly frequency: number;
  private readonly decay: number;
  constructor(frequency: number, decay: number) {
    this.frequency = frequency;
    this.decay = decay;
  }
  push(speed: number) {
    this.velocity = clamp(this.velocity + speed, -13, 13);
  }
  clear() {
    this.offset = this.velocity = 0;
  }
  step(dt: number) {
    const a = this.frequency,
      b = this.decay,
      x = this.offset,
      v = this.velocity;
    if (Math.abs(x) + Math.abs(v) < 0.0001) {
      this.clear();
      return;
    }
    const e = Math.exp(-b * dt);
    const c = e * Math.cos(a * dt),
      s = (e * Math.sin(a * dt)) / a;
    this.offset = x * c + (v + b * x) * s;
    this.velocity = v * c - (b * v + (a * a + b * b) * x) * s;
  }
}

export class GearModel {
  // Workshop settings are per instance, never written to shared geometry.
  decal = 0;
  paint = 0;
  explode = 0;
  private local?: LocalRig;
  private requestedTyre?: Wheel;
  private sourceVersion = -1;
  private chassis: THREE.Mesh;
  readonly root = new THREE.Group();
  private readonly unis: MotorUniforms = {
    decal: { value: 0 },
    paint: { value: 0 },
    motorAngle: { value: 0 },
    damage: { value: 0 },
    crack: { value: new THREE.Vector2() },
    spirit: { value: 0 },
    fade: { value: 0 },
    studs: { value: 0 },
    stance: { value: 0 },
    flex: { value: 0 },
  };
  private readonly material = kitMaterial(this.unis);
  private readonly carrier = new THREE.Group();
  private readonly wheelTransform = new THREE.Object3D();
  private readonly front: THREE.Mesh;
  private readonly rear?: THREE.Mesh;
  private readonly battery: THREE.Mesh;
  private readonly wheels: THREE.InstancedMesh;
  private readonly template: Template;
  private readonly gear: Gear;
  private readonly deckInsert: boolean;
  private readonly stroke: number;
  private readonly wheelAngles = [0, 0, 0, 0];
  private previousVT: VT | null = null;
  private slide = 0;
  private slideFrom = 0;
  private slideTo = 0;
  private slideTime = 1;
  private motorClock = 0;
  private forward = 0;
  private prevYaw = 0;
  private slope = 0;
  private lean = 0;
  private readonly pitchKick = new Kick(17, 8);
  private readonly rollKick = new Kick(20, 8.5);
  private readonly toolKick = new Kick(32, 13);
  private readonly axleKick = new Kick(38, 14);
  private hitAxle = -1;
  private struckSide = 1;
  private previousTimer = 0;
  private wasGrounded = true;
  private lastVy = 0;
  private readonly suspension = [0, 0, 0, 0];
  private readonly hubRates = [0, 0, 0, 0];
  private collapse = 0;
  private initialized = false;
  private disposed = false;
  private spinYaw = 0;
  private ringPitch = 0;
  private ringRoll = 0;
  private fallTime = 0;
  private previousFighter: GearState | null = null;
  private readonly contactNormal = new THREE.Vector3();
  private readonly contactPoint = new THREE.Vector3();
  private readonly axleDirection = new THREE.Vector3();
  private readonly runningRotation = new THREE.Quaternion();

  constructor(scene: THREE.Scene, gear: Gear) {
    this.gear = gear;
    this.deckInsert = gear.id === 'eagle' || gear.id === 'black' || gear.id === 'yuuya';
    // Reference stroke lengths at a wheelbase of 168 units. The punch
    // reciprocates, whereas Blitz Vogel's beak spins on a longitudinal axle.
    const distance = gear.weapon.startsWith('D_CUTTER_')
      ? 25
      : gear.weapon.startsWith('SILVER_BLADE_')
        ? 19
        : gear.id === 'yuuya'
          ? 17
          : 0;
    this.stroke = (distance * WHEELBASE) / 168;
    this.template = acquire(gear);
    const t = this.template;
    const chassis = (this.chassis = new THREE.Mesh(t.body, this.material));
    this.front = new THREE.Mesh(t.front, this.material);
    this.front.position.fromArray(t.frontAt);
    if (t.rear) {
      this.rear = new THREE.Mesh(t.rear, this.material);
      this.rear.name = gear.rear;
    }
    this.battery = new THREE.Mesh(t.cell, this.material);
    this.battery.position.set(0, 0.815, -0.76);
    this.wheels = new THREE.InstancedMesh(t.wheel, this.material, t.mounts.length);
    this.wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wheels.frustumCulled = false;
    for (const item of [chassis, this.front, this.rear, this.battery, this.wheels]) {
      if (!item) continue;
      item.castShadow = true;
      item.receiveShadow = true;
      this.carrier.add(item);
    }
    chassis.name = gear.chassis || gear.name;
    this.front.name = gear.weapon;
    this.battery.name = this.deckInsert ? 'Deck insert' : 'VT battery carriage';
    this.wheels.name = 'Four independent roller hubs';
    this.root.name = gear.name;
    this.root.add(this.carrier);
    scene.add(this.root);
    this.positionWheels(0, 0, 0, 0, 1);
  }

  private async loadLocal(id: LocalGear, wheel: Wheel) {
    const version = modelSource.version;
    this.requestedTyre = wheel;
    try {
      const swap =
        id === 'phoenix' ? this.gear.weapon !== 'BEAK_TRIDENT' : this.gear.weapon === 'BEAK_TRIDENT';
      const { loadStock } = await import('./localBuilder.ts');
      const rig = await loadStock(id, wheel, swap);
      if (this.disposed || this.requestedTyre !== wheel || version !== modelSource.version) {
        rig.dispose();
        return;
      }
      this.local?.dispose();
      this.local = rig;
      this.carrier.add(rig.root);
      if (this.rear) this.rear.visible = false;
      this.chassis.visible = this.front.visible = this.wheels.visible = this.battery.visible = false;
      this.root.userData.localModel = id;
    } catch (error) {
      console.warn('Local GearBuilder model unavailable. Keeping the current kit.', error);
    }
  }

  private positionWheels(dt: number, forward: number, angular: number, free: number, width: number) {
    const node = this.wheelTransform;
    const response = 1 - Math.exp(-35 * dt);
    for (let i = 0; i < 4; i++) {
      const a = this.template.mounts[i],
        side = Math.sign(a.x);
      const rate = free + (forward - angular * a.x) / (a.r + this.unis.studs.value * 0.025);
      // After a flank hit only the loaded axle skips, then finds traction again.
      const buckle = this.hitAxle === i ? this.axleKick.offset : 0;
      this.hubRates[i] += (rate - this.hubRates[i]) * response;
      this.wheelAngles[i] = (this.wheelAngles[i] + dt * this.hubRates[i]) % TAU;
      node.position.set(
        a.x + side * (this.explode * 0.49 - buckle * 0.17),
        a.y - this.suspension[i],
        a.z,
      );
      node.rotation.set(side * this.wheelAngles[i], side === 1 ? 0 : Math.PI, buckle, 'YZX');
      node.scale.set(width, 1, 1);
      node.updateMatrix();
      this.wheels.setMatrixAt(i, node.matrix);
    }
    this.wheels.instanceMatrix.needsUpdate = true;
  }

  private liftToDeck(f: GearState, wheelWidth: number) {
    // Measure the bottom of each tilted roller against the local tangent plane.
    // Checking only the chassis origin misses the outside wheel under hard roll.
    const pose = this.carrier;
    this.runningRotation.multiplyQuaternions(this.root.quaternion, pose.quaternion);
    this.axleDirection.set(1, 0, 0).applyQuaternion(this.runningRotation);
    let lift = 0;
    for (let i = 0; i < 4; i++) {
      const axle = this.template.mounts[i];
      const wheel = this.contactPoint.set(axle.x, axle.y, axle.z).applyQuaternion(this.runningRotation);
      const x = f.x + wheel.x,
        z = f.z + wheel.z;
      if (rimDistance(x, z) < -0.05) {
        this.suspension[i] = 0;
        continue;
      }
      bankNormal(x, z, this.contactNormal);
      const alignment = clamp(this.contactNormal.dot(this.axleDirection), -1, 1);
      const radius = axle.r + (this.unis.studs.value > 0 ? 0.025 : 0);
      const support =
        radius * Math.sqrt(1 - alignment * alignment) + 0.148 * wheelWidth * Math.abs(alignment);
      const curvature = this.contactNormal.y < 0.999 ? 0.021 : 0.002;
      const minY = bankHeight(x, z) + support / this.contactNormal.y + curvature;
      this.suspension[i] = minY - (this.root.position.y + pose.position.y + wheel.y);
      lift = Math.max(lift, this.suspension[i]);
    }
    pose.position.y += lift;
    // The unloaded side takes up only the short travel of the bearing blocks.
    // A hard shove is still allowed to lift an entire axle off the floor.
    for (let i = 0; i < 4; i++) this.suspension[i] = Math.min(0.032, lift - this.suspension[i]);
  }

  private bind(f: GearState) {
    // Highlight tapes may rewind in place without changing object identity.
    const rewound = f.timer < this.previousTimer;
    this.previousTimer = f.timer;
    if (this.previousFighter === f && !rewound) return;
    this.initialized = false;
    this.spinYaw = this.ringPitch = this.ringRoll = this.fallTime = this.lean = this.slope = 0;
    this.pitchKick.clear();
    this.rollKick.clear();
    this.toolKick.clear();
    this.axleKick.clear();
    this.collapse = 0;
    this.hitAxle = -1;
    this.struckSide = f.id % 2 ? 1 : -1;
    this.hubRates.fill(0);
    this.wheelAngles.fill(0);
    this.wasGrounded = true;
    this.motorClock = this.unis.motorAngle.value = 0;
    this.previousVT = null;
    this.previousFighter = f;
  }

  impact(event: SimEvent, f: GearState) {
    this.bind(f);
    const attacker = f.id === event.actor && event.target !== -1;
    const part = f.id === event.actor ? event.actorPart : event.targetPart;
    const yaw = f.yaw + (f.spinYaw ?? 0);
    const dx = event.x - f.x,
      dz = event.z - f.z;
    const lateral = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const forward = dz * Math.cos(yaw) + dx * Math.sin(yaw);
    if (Math.abs(lateral) > 0.08) this.struckSide = Math.sign(lateral);
    const weight = clamp(event.value / 15, 0, 1.3) / Math.sqrt(f.gear.mass);
    const drive = weight * (event.type === 'grind' ? 0.36 : 1);
    const reaction = drive * (attacker ? 0.46 : 1);
    this.pitchKick.push(-5.4 * reaction * clamp(forward, -1, 1));
    this.rollKick.push(8.8 * reaction * clamp(lateral * 1.55, -1, 1));
    if (part === 'front' || part === 'rear' || (!part && forward > 0.5)) {
      this.toolKick.push(6.5 * drive);
    } else if (part === 'wheel') {
      this.hitAxle = (forward > 0 ? 2 : 0) + (lateral > 0 ? 1 : 0);
      this.hubRates[this.hitAxle] *= 0.2;
      this.axleKick.push(7.8 * drive);
    }
  }

  update(f: GearState, dt: number, reduced = false) {
    this.bind(f);
    if (this.sourceVersion !== modelSource.version) {
      this.sourceVersion = modelSource.version;
      this.requestedTyre = undefined;
      if (!modelSource.enabled && this.local) {
        this.local.dispose();
        this.local = undefined;
        if (this.rear) this.rear.visible = true;
        this.chassis.visible = this.front.visible = this.wheels.visible = this.battery.visible = true;
        delete this.root.userData.localModel;
      }
    }
    if (modelSource.enabled && this.requestedTyre !== f.wheel && supported(this.gear.id))
      void this.loadLocal(this.gear.id, f.wheel);
    this.unis.decal.value = this.decal;
    this.unis.paint.value = this.paint;
    this.unis.studs.value = f.wheel === 'HIGH_SPEED_SPIKE' ? 1 : 0;

    const d = clamp(dt, 0, 0.09),
      yaw = f.yaw,
      speed = f.vx * Math.sin(yaw) + f.vz * Math.cos(yaw);
    const yawDelta = Math.atan2(Math.sin(yaw - this.prevYaw), Math.cos(yaw - this.prevYaw));
    const turn = this.initialized && d > 0.00001 ? clamp(yawDelta / d, -15, 15) : 0;
    const acceleration =
      this.initialized && d > 0.00001 ? clamp((speed - this.forward) / d, -65, 65) : 0;
    const rpm = clamp(f.rpm / 20000, 0, 1.25);
    // Wrap only when all fractional gear ratios return to zero together.
    // The old once-per-turn wrap snapped vanes and secondary fans backwards.
    const action = contactProfile(f).weapon.action;
    const cocked = f.telegraph > 0.01 || f.phase === 'WINDUP' || f.phase === 'CALLOUT';
    const peak = f.phase === 'APEX' || f.phase === 'STRIKE' || f.phase === 'HITSTOP';
    const loaded = f.clash > 0;
    let targetStance = peak
      ? 1
      : cocked
        ? -1
        : f.vt === 'REAR_SPIN'
          ? 1
          : f.vt === 'FRONT_DASH'
            ? -1
            : 0;
    // Opposed cam jaws cock open and snap inwards at commitment.
    // The shader's limited-travel linkage gives 0.11 radians per unit.
    if (this.gear.id === 'suzaku')
      targetStance = cocked ? 5.45 : peak || loaded || f.snap > 0 ? -1.25 : 0.7;
    else if (this.gear.id === 'stag' || this.gear.id === 'griffon')
      targetStance = cocked ? -1.94 : peak || loaded ? 0.48 : -0.44;
    this.unis.stance.value +=
      (targetStance - this.unis.stance.value) * (this.initialized ? 1 - Math.exp(-20 * d) : 1);
    const driven = f.ko || f.battery <= 0 ? 0 : rpm;
    const ratio = action === 'grind' ? 1.13 : action === 'lift' ? 0.81 : 1;
    const gearing = ratio * (1 - 0.003 * f.weaponDamage) * (peak ? 1.32 : loaded ? 0.78 : 1);
    this.motorClock = (this.motorClock + d * (8 + driven * 62)) % (TAU * 100);
    this.unis.motorAngle.value =
      (this.unis.motorAngle.value + d * gearing * (driven ? 3 + driven * 31 + Math.abs(f.spin) : 0)) %
      (TAU * 100);
    // A wreck settles on its struck side. Only the visual casting slumps,
    // never the collision shape or the replay's recorded trajectory.
    const broken = f.ko === 'destruction';
    const motion = reduced ? 0.25 : 1;
    this.collapse = broken ? Math.min(1, this.collapse + d * 4) : 0;
    this.prevYaw = yaw;
    this.forward = speed;
    this.unis.crack.value.set(f.crackSide, f.crackZ);
    this.unis.damage.value = broken ? 1 : clamp(f.damage * 0.01, 0, 1);
    this.unis.fade.value = peak && camouflage.test(f.signature) ? 0.84 : 0;
    this.unis.spirit.value =
      this.gear.id === 'black' && f.damage >= 40 ? 0.84 + 0.14 * Math.sin(f.timer * 5.1) : 0;

    if (this.previousVT !== f.vt) {
      this.slideFrom = this.previousVT === null ? slidePosition(f.vt) : this.slide;
      this.slideTo = slidePosition(f.vt);
      this.slideTime = 0;
      this.previousVT = f.vt;
    }
    this.slideTime = Math.min(1, this.slideTime + d / 0.38);
    const u = this.slideTime - 1;
    this.slide =
      this.slideFrom + (this.slideTo - this.slideFrom) * (1 + 2.70158 * u * u * u + 1.70158 * u * u);
    const eagle = this.deckInsert;
    this.battery.position.z = -0.76 + (eagle ? 0 : this.slide);
    this.battery.position.y =
      0.815 +
      this.explode * 0.61 +
      (eagle ? 0 : this.slide * 0.18 + Math.sin(this.slideTime * Math.PI) * 0.031);

    const exiting = f.rim > 0 || f.ko === 'ring-out';
    const flipped = f.inverted > 0 || f.ko === 'flip-out';
    const grounded = f.y - bankHeight(f.x, f.z) < 0.13 && !exiting;
    if (grounded && !this.wasGrounded && !flipped && this.lastVy < -0.5)
      this.pitchKick.push(Math.min(4.2, -this.lastVy * 0.65));
    this.lastVy = f.vy;
    this.wasGrounded = grounded;
    this.pitchKick.step(d);
    this.rollKick.step(d);
    this.toolKick.step(d);
    this.axleKick.step(d);
    this.unis.flex.value = motion * clamp(7 * this.toolKick.offset + 2 * this.rollKick.offset, -1, 1);
    const priorSpin = this.spinYaw;
    if (f.spinYaw !== undefined) this.spinYaw = f.spinYaw;
    else if (f.vt === 'REAR_SPIN' && !flipped && !f.ko) this.spinYaw = (this.spinYaw + f.spin * d) % TAU;
    else this.spinYaw = Math.atan2(Math.sin(this.spinYaw), Math.cos(this.spinYaw)) * Math.exp(-14 * d);
    bankNormal(f.x, f.z, this.contactNormal);
    const normal = this.contactNormal,
      heading = yaw + this.spinYaw;
    const nx = normal.x * Math.cos(heading) - normal.z * Math.sin(heading);
    const nz = normal.x * Math.sin(heading) + normal.z * Math.cos(heading);
    const suspension = this.initialized ? 1 - Math.exp(-15 * d) : 1;
    const roll = flipped
      ? Math.PI + (f.surgeHeld ? 0.21 * Math.sin(this.motorClock * 0.49) : 0)
      : (grounded ? -Math.atan2(nx, normal.y) : 0) + clamp(turn * speed * 0.0042, -0.19, 0.19);
    const dive = peak && f.airborne > 0 && !loaded && action === 'pierce';
    const anticipation = cocked ? -0.062 : 0;
    const flight = dive ? 0.38 * (phaseProgress(f) - 0.45) : clamp(-f.vy * 0.047, -0.35, 0.29);
    const pitch =
      (grounded ? Math.atan2(nz, normal.y) : flight) +
      clamp(-acceleration * 0.0024, -0.126, 0.08) +
      anticipation +
      (loaded ? (f.surgeHeld ? 0.048 : 0.026) * Math.sin(this.motorClock * 0.7) : 0);
    this.slope += (pitch - this.slope) * suspension;
    this.lean += (roll - this.lean) * suspension;
    // A missed rim save continues on a short ballistic arc after the rules lock
    // the result. A successful save damps the spin back into the spring rig.
    if (exiting && this.fallTime < 1.18) {
      const side = f.vx * Math.cos(yaw) - f.vz * Math.sin(yaw);
      this.ringPitch += d * (3.5 + Math.min(5, Math.abs(speed) * 0.25));
      this.ringRoll += d * (side < 0 ? -5.2 : 5.2);
    } else if (!exiting) {
      this.ringPitch = Math.atan2(Math.sin(this.ringPitch), Math.cos(this.ringPitch)) * Math.exp(-9 * d);
      this.ringRoll = Math.atan2(Math.sin(this.ringRoll), Math.cos(this.ringRoll)) * Math.exp(-9 * d);
    }
    this.fallTime = f.ko === 'ring-out' ? Math.min(1.18, this.fallTime + d) : 0;
    // Session integrates the KO flight and records it for replays. Only the
    // tumble is cosmetic. Extrapolating the fall again loses the subject.
    this.root.position.set(f.x, f.y, f.z);
    this.root.rotation.y = yaw;
    this.carrier.rotation.set(
      this.slope + this.ringPitch + motion * clamp(this.pitchKick.offset, -0.32, 0.24),
      this.spinYaw,
      this.lean +
        this.ringRoll +
        motion * clamp(this.rollKick.offset, -0.44, 0.44) -
        this.collapse * 0.135 * this.struckSide,
      'YXZ',
    );
    this.carrier.position.y =
      this.template.body.boundingBox!.max.y * 0.5 * (1 - Math.cos(this.lean)) +
      (f.ko ? 0 : 0.0026 * rpm * Math.sin(this.motorClock));
    const width = f.wheel === 'WIDE_GRIP' ? 1.18 : f.wheel === 'HIGH_SPEED_SPIKE' ? 0.87 : 1;
    if (grounded && !flipped) this.liftToDeck(f, width);
    else this.suspension.fill(0);

    const thrust = f.snap > 0 || f.counter > 0 || peak;
    const load = Math.min(1, driven * 4);
    // Each tool has a different action. Rotating assemblies keep their axis
    // fixed. Blades reciprocate. Lift and shield assemblies throw upwards.
    const stroke =
      this.stroke ||
      (action === 'pierce' && this.gear.weapon !== 'TORNADO_DRILL' && this.gear.id !== 'blitz'
        ? 0.064
        : 0);
    const scoop = action === 'lift' || action === 'shield';
    // A compressed spring cannot extend through a hit. Otherwise a punch
    // near its forward peak can cancel the recoil on a heavier machine.
    const compression = clamp(this.toolKick.offset * 14, 0, 1);
    const drive = stroke
      ? -load * stroke * (0.5 - 0.5 * Math.sin(this.motorClock * 0.43) * (1 - compression))
      : action === 'shield'
        ? load * 0.014 * Math.sin(this.motorClock)
        : 0;
    const travel = cocked ? -0.1 : thrust ? 0.022 : loaded ? -0.036 : drive;
    const spring = this.initialized ? 1 - Math.exp(-31 * d) : 1;
    const reach = this.template.frontAt[2] + this.explode * 0.55;
    const recoil = motion * clamp(this.toolKick.offset, -0.036, 0.128) + 0.13 * this.collapse;
    this.front.position.z += (reach + travel - recoil - this.front.position.z) * spring;
    if (this.rear) this.rear.position.z = this.template.frontAt[2] - this.front.position.z;
    const arc = scoop && thrust ? -0.175 : cocked ? -0.08 : 0;
    const toolPitch = arc - (scoop ? 0.82 : 0.33) * recoil;
    this.front.rotation.x += (toolPitch - this.front.rotation.x) * spring;
    // Keep the leading edge above the bank as the chassis pitches downhill.
    if (grounded && !flipped) {
      const tip = this.template.front.boundingBox!;
      const point = this.contactPoint
        .set(0, tip.min.y, tip.max.z)
        .applyQuaternion(this.front.quaternion)
        .add(this.front.position)
        .applyQuaternion(this.runningRotation);
      const deficit =
        bankHeight(f.x + point.x, f.z + point.z) + 0.004 - (f.y + this.carrier.position.y + point.y);
      if (deficit > 0 && (d > 0 || !this.initialized))
        this.front.rotation.x = Math.max(-0.43, this.front.rotation.x - deficit / tip.max.z);
    }
    const free = (flipped || !grounded || f.timer === 0 ? 23 * driven : 0) + (loaded ? 14 * driven : 0);
    const spinDelta = this.spinYaw - priorSpin;
    const rotationRate =
      this.initialized && d > 0.00001
        ? clamp(Math.atan2(Math.sin(spinDelta), Math.cos(spinDelta)) / d, -32, 32)
        : 0;
    const rolling = f.vx * Math.sin(heading) + f.vz * Math.cos(heading);
    this.positionWheels(d, broken ? 0 : rolling, broken ? 0 : turn + rotationRate, free, width);
    this.local?.update(
      d,
      f.ko ? 0 : rpm,
      this.wheelAngles,
      this.front.position.z - this.template.frontAt[2] - this.explode * 0.55,
      this.explode,
      this.paint,
      this.unis.damage.value,
      this.unis.crack.value,
    );
    this.initialized = true;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.local?.dispose();
    this.root.removeFromParent();
    this.wheels.dispose();
    this.material.dispose();
    release(this.gear, this.template);
  }
}
