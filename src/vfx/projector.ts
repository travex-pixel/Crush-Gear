import { PerspectiveCamera, Vector3 } from 'three';

/** Perspective-project world-space line work to the compositing plane. All sizes use CSS pixels. */
export class Ink {
  readonly ctx: CanvasRenderingContext2D;
  readonly canvas: HTMLCanvasElement;
  readonly camera: PerspectiveCamera;
  private point = new Vector3();
  w = 1;
  h = 1;
  sx = 0;
  sy = 0;
  visible = false;
  constructor(canvas: HTMLCanvasElement, camera: PerspectiveCamera) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('The effects compositor needs Canvas 2D.');
    this.canvas = canvas;
    this.camera = camera;
    this.ctx = ctx;
  }
  begin() {
    this.w = this.canvas.clientWidth || this.canvas.width;
    this.h = this.canvas.clientHeight || this.canvas.height;
    this.ctx.setTransform(this.canvas.width / this.w, 0, 0, this.canvas.height / this.h, 0, 0);
    this.ctx.clearRect(0, 0, this.w, this.h);
    this.ctx.lineJoin = 'round';
    this.ctx.lineCap = 'round';
  }
  project(x: number, y: number, z: number) {
    this.point.set(x, y, z).project(this.camera);
    this.sx = ((this.point.x + 1) * this.w) / 2;
    this.sy = ((1 - this.point.y) * this.h) / 2;
    this.visible =
      this.point.z > -1 &&
      this.point.z < 1 &&
      Math.abs(this.point.x) < 3.5 &&
      Math.abs(this.point.y) < 3.5;
    return this.visible;
  }
  trace(
    count: number,
    point: (n: number) => void,
    color: string,
    width: number,
    alpha = 1,
    fill = false,
  ) {
    const c = this.ctx;
    c.beginPath();
    let pen = false;
    for (let i = 0; i <= count; i++) {
      point(i / count);
      if (!this.visible) {
        pen = false;
        continue;
      }
      if (pen) c.lineTo(this.sx, this.sy);
      else c.moveTo(this.sx, this.sy);
      pen = true;
    }
    c.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (fill) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    } else {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string,
    width: number,
    alpha: number,
    start = 0,
    arc = 2 * Math.PI,
  ) {
    this.trace(
      32,
      (n) => {
        const a = start + n * arc;
        this.project(x + r * Math.cos(a), y, z + r * Math.sin(a));
      },
      color,
      width,
      alpha,
    );
  }
  line(
    x: number,
    y: number,
    z: number,
    tx: number,
    ty: number,
    tz: number,
    color: string,
    width: number,
    alpha = 1,
  ) {
    this.trace(
      1,
      (n) => {
        this.project(x + (tx - x) * n, y + (ty - y) * n, z + (tz - z) * n);
      },
      color,
      width,
      alpha,
    );
  }
}
