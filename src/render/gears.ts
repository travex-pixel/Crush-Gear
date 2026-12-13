// Render adapter. The simulation owns all positions, commands, collisions and
// timers. Cosmetic springs, axle phase and the VT carriage live exclusively here.
import * as THREE from 'three';
import type { Gear, GearState, VT, Wheel } from '../sim/types.ts';
import { bankHeight, bankNormal, rimDistance } from '../sim/physics/bowlSdf.ts';
import { kitMaterial, type MotorUniforms } from './gearGeometry.ts';
import { loadStock, type LocalRig } from './localBuilder.ts';
import { modelSource, supported, type LocalGear } from './gearPack.ts';
import { castKit, type Mount } from './gearKits.ts';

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
    spirit: { value: 0 },
    fade: { value: 0 },
    studs: { value: 0 },
    stance: { value: 0 },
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
  private shock = 0;
  private damage = 0;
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
    this.battery.name =
      gear.id === 'eagle' || gear.id === 'black' ? 'Deck insert' : 'VT battery carriage';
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
    for (let i = 0; i < 4; i++) {
      const a = this.template.mounts[i],
        side = Math.sign(a.x);
      this.wheelAngles[i] = (this.wheelAngles[i] + dt * (free + (forward - angular * a.x) / a.r)) % TAU;
      node.position.set(a.x + side * this.explode * 0.49, a.y, a.z);
      node.rotation.set(side * this.wheelAngles[i], side === 1 ? 0 : Math.PI, 0, 'YXZ');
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
    for (const axle of this.template.mounts) {
      const wheel = this.contactPoint.set(axle.x, axle.y, axle.z).applyQuaternion(this.runningRotation);
      const x = f.x + wheel.x,
        z = f.z + wheel.z;
      if (rimDistance(x, z) < -0.05) continue;
      bankNormal(x, z, this.contactNormal);
      const alignment = clamp(this.contactNormal.dot(this.axleDirection), -1, 1);
      const radius = axle.r + (this.unis.studs.value > 0 ? 0.025 : 0);
      const support =
        radius * Math.sqrt(1 - alignment * alignment) + 0.148 * wheelWidth * Math.abs(alignment);
      const curvature = this.contactNormal.y < 0.999 ? 0.021 : 0.002;
      const minY = bankHeight(x, z) + support / this.contactNormal.y + curvature;
      lift = Math.max(lift, minY - (this.root.position.y + pose.position.y + wheel.y));
    }
    pose.position.y += lift;
  }

  update(f: GearState, dt: number) {
    if (this.previousFighter !== f) {
      this.initialized = false;
      this.spinYaw =
        this.ringPitch =
        this.ringRoll =
        this.fallTime =
        this.shock =
        this.lean =
        this.slope =
          0;
      this.previousVT = null;
      this.previousFighter = f;
    }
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
    this.unis.stance.value = f.vt === 'REAR_SPIN' ? 1 : f.vt === 'FRONT_DASH' ? -1 : 0;
    const d = clamp(dt, 0, 0.09),
      yaw = f.yaw,
      speed = f.vx * Math.sin(yaw) + f.vz * Math.cos(yaw);
    const yawDelta = Math.atan2(Math.sin(yaw - this.prevYaw), Math.cos(yaw - this.prevYaw));
    const turn = this.initialized && d > 0.00001 ? clamp(yawDelta / d, -15, 15) : 0;
    const acceleration =
      this.initialized && d > 0.00001 ? clamp((speed - this.forward) / d, -65, 65) : 0;
    const rpm = clamp(f.rpm / 20000, 0, 1.25);
    this.motorClock = (this.motorClock + d * (8 + rpm * 62)) % TAU;
    this.unis.motorAngle.value =
      (this.unis.motorAngle.value + d * (f.ko ? 0 : 3 + rpm * 31 + Math.abs(f.spin))) % TAU;
    if (this.initialized && f.damage > this.damage)
      this.shock = Math.min(0.2, this.shock + (f.damage - this.damage) * 0.018);
    this.shock *= Math.exp(-9 * d);
    this.damage = f.damage;
    this.prevYaw = yaw;
    this.forward = speed;
    this.unis.damage.value = clamp(f.damage * 0.01, 0, 1);
    const peak = f.phase === 'APEX' || f.phase === 'STRIKE' || f.phase === 'HITSTOP';
    this.unis.fade.value = peak && /misty|cloak|shadow/i.test(f.signature) ? 0.84 : 0;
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
    const eagle = this.gear.id === 'eagle' || this.gear.id === 'black';
    this.battery.position.z = -0.76 + (eagle ? 0 : this.slide);
    this.battery.position.y =
      0.815 +
      this.explode * 0.61 +
      (eagle ? 0 : this.slide * 0.18 + Math.sin(this.slideTime * Math.PI) * 0.031);

    const exiting = f.rim > 0 || f.ko === 'ring-out';
    const flipped = f.inverted > 0 || f.ko === 'flip-out';
    const grounded = f.y - bankHeight(f.x, f.z) < 0.13 && !exiting;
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
    const pitch =
      (grounded ? Math.atan2(nz, normal.y) : clamp(f.vy * 0.025, -0.29, 0.24)) +
      clamp(-acceleration * 0.0028, -0.14, 0.16) +
      (f.clash > 0.001 ? 0.034 * Math.sin(this.motorClock * 1.7) : 0);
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
      this.slope + this.ringPitch,
      this.spinYaw,
      this.lean + this.ringRoll,
      'YXZ',
    );
    this.carrier.position.y =
      0.45 * (1 - Math.cos(this.lean)) + (f.ko ? 0 : 0.0026 * rpm * Math.sin(this.motorClock));
    const width = f.wheel === 'WIDE_GRIP' ? 1.18 : f.wheel === 'HIGH_SPEED_SPIKE' ? 0.87 : 1;
    if (grounded && !flipped) this.liftToDeck(f, width);

    const cocked = f.telegraph > 0.01 || f.phase === 'WINDUP';
    const travel = this.rear
      ? cocked
        ? -0.081
        : peak || f.snap > 0
          ? 0
          : -0.03 + 0.03 * Math.min(1, rpm * 6) * Math.sin(this.motorClock)
      : eagle
        ? cocked
          ? -0.11
          : peak || f.snap > 0
            ? 0
            : -0.026 + 0.026 * Math.min(1, rpm * 6) * Math.sin(this.motorClock)
        : cocked
          ? -0.114
          : peak
            ? 0.122
            : f.snap > 0
              ? 0.06
              : 0;
    this.front.position.z +=
      (this.template.frontAt[2] + this.explode * 0.55 + travel - this.shock - this.front.position.z) *
      suspension;
    if (this.rear) this.rear.position.z = this.template.frontAt[2] - this.front.position.z;
    this.front.rotation.x += ((cocked ? -0.088 : peak ? 0.061 : 0) - this.front.rotation.x) * suspension;
    const free =
      (flipped || !grounded || (f.timer === 0 && rpm > 0) ? 23 * rpm : 0) + (f.clash > 0 ? 12 * rpm : 0);
    this.positionWheels(d, speed, turn, free, width);
    this.local?.update(
      d,
      f.ko ? 0 : rpm,
      this.wheelAngles,
      this.front.position.z - this.template.frontAt[2] - this.explode * 0.55,
      this.explode,
      this.paint,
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
