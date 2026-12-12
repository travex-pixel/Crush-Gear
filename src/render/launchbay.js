// Start-line hardware. The sled, retaining jaws and release lamp share one sequencer.
(function (GC, T) {
  class LaunchBay {
    constructor(definition, scene) {
      this.root = new T.Group();
      this.H = 2;
      const paint = new T.MeshStandardMaterial({
        color: 0x26405c,
        metalness: 0.47,
        roughness: 0.4,
      });
      const steel = new T.MeshStandardMaterial({
        color: 0xa9bcc9,
        metalness: 0.82,
        roughness: 0.29,
      });
      const rubber = new T.MeshStandardMaterial({
        color: 0x171e24,
        roughness: 0.83,
      });
      this.signal = new T.MeshBasicMaterial({ color: definition.palette.ui });
      this.teamColor = new T.Color(definition.palette.ui);
      const box = (parent, size, position, material) => {
        const mesh = new T.Mesh(new T.BoxGeometry(...size), material);
        mesh.position.set(...position);
        parent.add(mesh);
        return mesh;
      };
      box(this.root, [2.7, 0.52, 3.8], [0, 0.27, 0], paint);
      box(this.root, [2.5, 0.12, 3.95], [0, 0.56, 0], rubber);
      this.sled = new T.Group();
      this.root.add(this.sled);
      this.sled.position.y = 0.64;
      this.jaws = [];
      for (const sign of [-1, 1]) {
        box(this.root, [0.14, 0.14, 4.3], [sign * 1.16, 0.68, 0.06], steel);
        box(
          this.root,
          [0.05, 0.12, 2.6],
          [sign * 1.36, 0.31, -0.02],
          this.signal,
        );
        const jaw = box(
          this.sled,
          [0.22, 0.37, 1.6],
          [sign * 1.04, 0.24, -0.15],
          paint,
        );
        this.jaws.push(jaw);
      }
      box(this.sled, [1.95, 0.12, 2.3], [0, 0.06, 0], steel);
      box(this.sled, [1.45, 0.23, 0.16], [0, 0.23, -1.18], rubber);
      this.grip = new T.Object3D();
      this.grip.position.set(0, 0.57, 0);
      this.sled.add(this.grip);
      scene.add(this.root);
      this.rest();
    }
    place(station) {
      this.station = station;
      this.root.position.set(station.x, station.y, station.z);
      this.root.rotation.y = station.yaw;
    }
    setVisible(value) {
      this.root.visible = value;
    }
    hold() {
      this.phase = "hold";
      this.t = 0;
      this.released = false;
    }
    throwIt() {
      this.phase = "launch";
      this.t = 0;
      this.released = false;
    }
    rest() {
      this.phase = "rest";
      this.t = 0;
      this.released = false;
      this.pulse = 0;
    }
    react(intensity) {
      this.pulse = intensity;
    }
    gripWorld(out) {
      return this.grip.getWorldPosition(out);
    }
    update(dt) {
      this.t += dt;
      this.pulse = Math.max(0, this.pulse - dt * 2);
      let travel = 0,
        opening = 0,
        signal = 0.45 + this.pulse * 0.5;
      if (this.phase === "hold") signal = 0.65 + 0.2 * Math.sin(this.t * 9);
      if (this.phase === "launch") {
        const releaseAt = 0.32;
        if (this.t < releaseAt) travel = (-0.35 * this.t) / releaseAt;
        else {
          const elapsed = this.t - releaseAt;
          const stroke = Math.min(1, elapsed / 0.13);
          travel = -0.35 + 1.45 * stroke;
          opening = stroke;
          signal = 1.1;
          if (stroke >= 0.6) this.released = true;
          if (elapsed > 0.19) travel *= Math.exp(-7 * (elapsed - 0.19));
          if (elapsed > 0.48) this.phase = "rest";
        }
      }
      this.sled.position.z = travel;
      this.jaws[0].position.x = -1.04 - 0.25 * opening;
      this.jaws[1].position.x = 1.04 + 0.25 * opening;
      this.signal.color.copy(this.teamColor).multiplyScalar(signal);
    }
  }
  GC.LaunchBay = LaunchBay;
})(window.GC, THREE);

