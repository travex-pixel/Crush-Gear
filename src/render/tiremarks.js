// Dynamic tire marks use a single mesh. The oldest segment is reused once full.
(function (GC, T) {
  class TireMarks {
    constructor(scene) {
      this.capacity = 320;
      this.vertices = new Float32Array(this.capacity * 18);
      const geometry = new T.BufferGeometry();
      this.positions = new T.BufferAttribute(this.vertices, 3).setUsage(
        T.DynamicDrawUsage,
      );
      geometry.setAttribute("position", this.positions);
      const material = new T.MeshBasicMaterial({
        color: 0x171e24,
        transparent: true,
        opacity: 0.34,
        side: T.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      this.mesh = new T.Mesh(geometry, material);
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = 1;
      this.previous = Array.from({ length: 4 }, () => ({
        x: 0,
        z: 0,
        active: false,
      }));
      scene.add(this.mesh);
      this.clear();
    }
    clear() {
      this.head = this.count = 0;
      this.mesh.geometry.setDrawRange(0, 0);
      for (const wheel of this.previous) wheel.active = false;
    }
    sample(fighter) {
      const b = fighter.b,
        fx = Math.sin(b.a),
        fz = Math.cos(b.a);
      const sliding =
        fighter.alive &&
        !b.air &&
        b.y < 0.08 &&
        Math.hypot(b.x, b.z) < GC.Phys.Arena.R &&
        (fighter.skid > 2.6 ||
          fighter.motorLoad > 0.65 ||
          fighter.state === "spin_lunge");
      for (let i = 0; i < 2; i++) {
        const track = this.previous[fighter.side * 2 + i],
          side = i === 0 ? -1 : 1;
        const lateral = side * fighter.def.body.width * 0.43;
        const x = b.x + fz * lateral - 0.45 * fx,
          z = b.z - fx * lateral - 0.45 * fz;
        const dx = x - track.x,
          dz = z - track.z,
          length = Math.hypot(dx, dz);
        if (sliding && track.active && length < 0.09) continue;
        if (sliding && track.active && length < 1.35) {
          const wx = (dz / length) * 0.051,
            wz = (-dx / length) * 0.051;
          let at = this.head * 18;
          for (const corner of [0, 1, 2, 2, 1, 3]) {
            const newEnd = corner > 1,
              edge = (corner % 2) * 2 - 1;
            this.vertices[at++] = (newEnd ? x : track.x) + wx * edge;
            this.vertices[at++] = 0.012;
            this.vertices[at++] = (newEnd ? z : track.z) + wz * edge;
          }
          this.head = (this.head + 1) % this.capacity;
          this.count = Math.min(this.count + 1, this.capacity);
          this.mesh.geometry.setDrawRange(0, this.count * 6);
          this.positions.needsUpdate = true;
        }
        track.x = x;
        track.z = z;
        track.active = sliding;
      }
    }
  }
  GC.TireMarks = TireMarks;
})(window.GC, THREE);

