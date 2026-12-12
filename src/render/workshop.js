(function (GC, T) {
  // A second set shares the actual battle models and reflection map. Their local
  // transforms stay identical when the turntable gives way to the launch bays.
  class Workshop {
    constructor(environment) {
      const scene = (this.scene = new T.Scene());
      scene.environment = environment;
      scene.background = new T.Color(0x131c26);
      scene.fog = new T.FogExp2(0x17212b, 0.069);
      scene.add(new T.HemisphereLight(0xd3e5fa, 0x515860, 0.54));
      for (const [color, power, x, y, z] of [
        [0xffe8ca, 1.65, 4, 7, 5],
        [0xb9d8ff, 1.0, -5, 3, -3],
      ]) {
        const light = new T.DirectionalLight(color, power);
        light.position.set(x, y, z);
        scene.add(light);
      }
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1024;
      const c = canvas.getContext("2d");
      c.translate(512, 512);
      c.fillStyle = "#253039";
      c.fillRect(-512, -512, 1024, 1024);
      const circle = (r, col, width) => {
        c.beginPath();
        c.arc(0, 0, r, 0, 2 * Math.PI);
        c.strokeStyle = col;
        c.lineWidth = width;
        c.stroke();
      };
      for (let radius = 25; radius < 506; radius += 5)
        circle(radius, "rgba(180,195,195,.038)", 1);
      for (const radius of [104, 302, 443, 475, 496])
        circle(radius, "#67757b", 1);
      for (let i = 0; i < 180; i++) {
        const major = i % 15 === 0;
        c.save();
        c.rotate((i * Math.PI) / 90);
        c.fillStyle = major ? "#d7b573" : "#7a878c";
        c.fillRect(-1, 455, major ? 3 : 1, major ? 24 : 9);
        if (major) {
          c.fillStyle = "#a7b5b4";
          c.textAlign = "center";
          c.font = "12px monospace";
          c.fillText(String((180 + i * 2) % 360).padStart(3, "0"), 0, 440);
        }
        c.restore();
      }
      c.lineWidth = 1;
      c.strokeStyle = "#566770";
      c.setLineDash([6, 8]);
      c.beginPath();
      c.moveTo(-380, 0);
      c.lineTo(380, 0);
      c.moveTo(0, -380);
      c.lineTo(0, 380);
      c.stroke();
      const print = new T.CanvasTexture(canvas);
      print.colorSpace = T.SRGBColorSpace;
      print.anisotropy = 4;
      const disc = new T.Mesh(
        new T.CircleGeometry(3.25, 96),
        new T.MeshStandardMaterial({
          map: print,
          color: 0xc4cbd2,
          roughness: 0.62,
          metalness: 0.29,
        }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = -0.006;
      scene.add(disc);
      const barrel = (radius, y, height, color, metalness) => {
        const part = new T.Mesh(
          new T.CylinderGeometry(radius, radius, height, 96, 1, true),
          new T.MeshStandardMaterial({ color, metalness, roughness: 0.32 }),
        );
        part.position.y = y;
        scene.add(part);
      };
      barrel(3.249, -0.16, 0.3, 0x303944, 0.57);
      barrel(3.252, -0.075, 0.026, 0xc19d60, 0.76);
      barrel(3.15, -0.335, 0.065, 0x151d27, 0.5);
      const floor = new T.Mesh(
        new T.PlaneGeometry(100, 100),
        new T.MeshStandardMaterial({
          color: 0x23303d,
          roughness: 0.88,
          metalness: 0.08,
        }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.38;
      scene.add(floor);
    }
    setViews(views, destination) {
      for (const view of Object.values(views))
        destination.add(view.outer, view.shadow);
    }
  }
  GC.Workshop = Workshop;
})(window.GC, THREE);

