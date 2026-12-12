// Static venue fixtures are authored as separate shapes and submitted as a
// single vertex-coloured mesh. Components never add per-seat scene graph nodes.
import * as THREE from 'three';

const unitBox = new THREE.BoxGeometry();
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 18);
const unitPanel = new THREE.PlaneGeometry();

export class VenueBatch {
  private position: number[] = [];
  private normal: number[] = [];
  private color: number[] = [];
  private uv: number[] = [];
  private indices: number[] = [];
  private transform = new THREE.Object3D();
  private normalTransform = new THREE.Matrix3();
  private point = new THREE.Vector3();
  private tint = new THREE.Color();

  add(
    geometry: THREE.BufferGeometry,
    color: THREE.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    const transform = this.transform;
    transform.position.set(x, y, z);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    this.normalTransform.getNormalMatrix(transform.matrix);
    const p = geometry.getAttribute('position'),
      n = geometry.getAttribute('normal'),
      uv = geometry.getAttribute('uv');
    const base = this.position.length / 3;
    this.tint.set(color);
    const point = this.point;
    for (let i = 0; i < p.count; i++) {
      point.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(transform.matrix);
      this.position.push(point.x, point.y, point.z);
      point.set(n.getX(i), n.getY(i), n.getZ(i)).applyNormalMatrix(this.normalTransform);
      this.normal.push(point.x, point.y, point.z);
      this.color.push(this.tint.r, this.tint.g, this.tint.b);
      this.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
    }
    const index = geometry.index;
    if (index) for (let i = 0; i < index.count; i++) this.indices.push(base + index.getX(i));
    else for (let i = 0; i < p.count; i++) this.indices.push(base + i);
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: THREE.ColorRepresentation,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.add(unitBox, color, x, y, z, w, h, d, yaw, pitch, roll);
  }
  cylinder(x: number, y: number, z: number, r: number, h: number, color: THREE.ColorRepresentation) {
    this.add(unitCylinder, color, x, y, z, r, h, r);
  }
  panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw: number,
    color: THREE.ColorRepresentation = 0xffffff,
    column = 0,
    columns = 1,
  ) {
    const start = this.uv.length;
    this.add(unitPanel, color, x, y, z, w, h, 1, yaw);
    if (columns > 1) {
      for (let i = start; i < this.uv.length; i += 2) this.uv[i] = (column + this.uv[i]) / columns;
    }
  }
  beam(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    diameter: number,
    color: THREE.ColorRepresentation,
  ) {
    const dx = bx - ax,
      dy = by - ay,
      dz = bz - az;
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-6) return;
    this.box(
      (ax + bx) / 2,
      (ay + by) / 2,
      (az + bz) / 2,
      diameter,
      diameter,
      length,
      color,
      Math.atan2(dx, dz),
      -Math.asin(dy / length),
    );
  }
  finish(material: THREE.Material, name: string) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.indices);
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    return mesh;
  }
}
