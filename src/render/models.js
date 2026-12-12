(function (GC) {
  "use strict";

  // Sculpted cross-sections of the molded shells. Local +Z is the weapon end.
  const T = THREE;
  const linear = (value) => new T.Color(value);
  const PI = Math.PI;
  function finish(color, metalness, roughness, coat = 0) {
    return new T.MeshPhysicalMaterial({
      color: linear(color),
      roughness,
      metalness,
      clearcoat: coat,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.85,
    });
  }
  function materials(palette) {
    const jewel = finish(palette.glow, 0.46, 0.22, 0.42);
    jewel.envMapIntensity = 0.47;
    jewel.emissive.copy(linear(palette.glow));
    jewel.emissiveIntensity = 0.16;
    return {
      enamel: finish(palette.main, 0.32, 0.29, 0.8),
      enamelLight: finish(palette.second, 0.21, 0.32, 0.65),
      ivory: finish(0xf1f1e7, 0.16, 0.31, 0.55),
      gun: finish(0x313c49, 0.67, 0.35),
      relief: finish(0x687785, 0.73, 0.33),
      ink: finish(0x17222c, 0.34, 0.42),
      rubber: finish(0x292e32, 0.04, 0.66),
      gold: finish(0xe8aa36, 0.69, 0.27),
      steel: finish(0xb5c6d3, 0.85, 0.23),
      chrome: finish(0xe2e8eb, 0.78, 0.17),
      jewel,
    };
  }

  function add(parent, geometry, material, position = [0, 0, 0]) {
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.fromArray(position);
    parent.add(mesh);
    return mesh;
  }
  // Outward-facing triangles. The section winding is clockwise looking toward +Z.
  // Each ring follows the left sill, left shoulder, roof, right shoulder and sill.
  function loft(parent, mat, rows) {
    const positions = [];
    const rings = rows.map(([z, x, w, floor, roof, brow = 0.56]) => {
      const edgeY = floor + (roof - floor) * 0.58;
      const corners = [
        [x - w * 0.88, floor, z],
        [x - w, edgeY, z],
        [x - w * brow, roof, z],
        [x + w * brow, roof, z],
        [x + w, edgeY, z],
        [x + w * 0.88, floor, z],
      ].map((p) => new T.Vector3(...p));
      const ring = [];
      for (let i = 0; i < 6; i++) {
        const point = corners[i],
          before = corners[(i + 5) % 6],
          after = corners[(i + 1) % 6];
        const fillet = Math.min(
          0.029,
          0.17 * point.distanceTo(before),
          0.17 * point.distanceTo(after),
        );
        const a = point
          .clone()
          .lerp(before, fillet / Math.max(0.0001, point.distanceTo(before)));
        const b = point
          .clone()
          .lerp(after, fillet / Math.max(0.0001, point.distanceTo(after)));
        ring.push(
          a.toArray(),
          a
            .clone()
            .add(b)
            .multiplyScalar(0.25)
            .addScaledVector(point, 0.5)
            .toArray(),
          b.toArray(),
        );
      }
      return ring;
    });
    const tri = (a, b, c) => positions.push(...a, ...b, ...c);
    const sides = rings[0].length;
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j - 1],
        b = rings[j];
      for (let k = 0; k < sides; k++) {
        const n = (k + 1) % sides;
        tri(a[k], b[k], b[n]);
        tri(a[k], b[n], a[n]);
      }
    }
    const first = rings[0],
      last = rings[rings.length - 1];
    for (let i = 1; i < sides - 1; i++) {
      tri(first[0], first[i], first[i + 1]);
      tri(last[0], last[i + 1], last[i]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.computeVertexNormals();
    return add(parent, g, mat);
  }
  function bilateral(parent, mat, rows) {
    for (const side of [-1, 1])
      loft(
        parent,
        mat,
        rows.map(([z, x, ...rest]) => [z, side * x, ...rest]),
      );
  }
  function box(parent, mat, x, y, z, w, h, d) {
    return add(parent, new T.BoxGeometry(w, h, d), mat, [x, y, z]);
  }
  function shaft(parent, mat, a, b, r0, r1 = r0, segments = 14) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const axis = end.clone().sub(start);
    const part = add(
      parent,
      new T.CylinderGeometry(r1, r0, axis.length(), segments),
      mat,
    );
    part.position.copy(start).lerp(end, 0.5);
    part.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      axis.normalize(),
    );
    return part;
  }
  function torusX(parent, mat, x, y, z, r, tube) {
    const part = add(parent, new T.TorusGeometry(r, tube, 6, 28), mat, [
      x,
      y,
      z,
    ]);
    part.rotation.y = PI / 2;
    return part;
  }
  function gem(parent, mat, x, y, z, rx, ry, rz) {
    const part = add(parent, new T.OctahedronGeometry(1), mat, [x, y, z]);
    part.rotation.y = PI / 4;
    part.scale.set(rx, ry, rz);
  }

  // Merge rigid detail by material. Each wheel, weapon mount and suspended
  // body remains independently animated, with one draw per finish on that part.
  function fuse(group) {
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert(),
      buckets = new Map();
    const parts = group.children.filter((p) => p.isMesh);
    for (const part of parts) {
      const source = part.geometry,
        geo = source.index ? source.toNonIndexed() : source.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, part.matrixWorld));
      let bucket = buckets.get(part.material);
      if (!bucket) {
        bucket = { p: [], n: [] };
        buckets.set(part.material, bucket);
      }
      const p = geo.attributes.position.array,
        n = geo.attributes.normal.array;
      for (let i = 0; i < p.length; i++) {
        bucket.p.push(p[i]);
        bucket.n.push(n[i]);
      }
      group.remove(part);
      geo.dispose();
      source.dispose();
    }
    for (const [material, data] of buckets) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(data.p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(data.n, 3));
      g.computeBoundingSphere();
      add(group, g, material);
    }
  }

  function roller(parent, m, x, z, r, width, white) {
    const seat = new T.Group(),
      spin = new T.Group(),
      side = Math.sign(x);
    seat.position.set(x, r, z);
    seat.add(spin);
    parent.add(seat);
    const axial = (mat, from, to, rad, endRad = rad, n = 24) =>
      shaft(spin, mat, [side * from, 0, 0], [side * to, 0, 0], rad, endRad, n);
    const half = width / 2;
    axial(white ? m.ivory : m.rubber, -half + 0.02, half - 0.025, r);
    axial(white ? m.ivory : m.rubber, half - 0.025, half, r, r * 0.92);
    axial(white ? m.ivory : m.rubber, -half, -half + 0.025, r * 0.92, r);
    const groove = white ? m.gun : m.ink;
    for (const offset of [-0.31, 0.28])
      torusX(spin, groove, side * width * offset, 0, 0, r * 0.991, 0.008);
    axial(m.gun, half, half + 0.012, r * 0.72);
    axial(m.relief, half + 0.011, half + 0.014, r * 0.53);
    axial(m.ink, half + 0.014, half + 0.017, r * 0.42);
    torusX(spin, m.chrome, side * (half + 0.015), 0, 0, r * 0.52, 0.006);
    torusX(
      spin,
      white ? m.gold : m.steel,
      side * (half + 0.016),
      0,
      0,
      r * 0.68,
      0.013,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      // Pressed angled spokes, with dark windows between them.
      const spoke = box(
        spin,
        white ? m.ivory : m.relief,
        side * (half + 0.017),
        Math.sin(a) * r * 0.37,
        Math.cos(a) * r * 0.37,
        0.031,
        r * 0.14,
        r * 0.6,
      );
      spoke.rotation.x = -a + 0.2 * side;
    }
    axial(m.gold, half + 0.019, half + 0.049, r * 0.26, r * 0.25, 8);
    axial(
      white ? m.enamel : m.ink,
      half + 0.05,
      half + 0.061,
      r * 0.14,
      r * 0.14,
      6,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + PI / 6,
        y = r * 0.55 * Math.sin(a),
        z = r * 0.55 * Math.cos(a);
      shaft(
        spin,
        m.gold,
        [side * (half + 0.011), y, z],
        [side * (half + 0.023), y, z],
        0.013,
        0.012,
        6,
      );
    }
    fuse(spin);
    seat.userData.spin = spin;
    seat.userData.r = r;
    return { g: seat, r, side };
  }

  function chassis(root, m, w, length) {
    loft(root, m.gun, [
      [-length, 0, w * 0.66, 0.15, 0.31],
      [-length * 0.72, 0, w, 0.115, 0.37],
      [length * 0.69, 0, w, 0.115, 0.37],
      [length, 0, w * 0.64, 0.16, 0.3],
    ]);
    for (const s of [-1, 1]) {
      shaft(
        root,
        m.relief,
        [s * w, 0.22, -length * 0.79],
        [s * w, 0.22, length * 0.81],
        0.047,
        0.047,
        10,
      );
      for (const z of [-0.56, 0.56]) {
        shaft(
          root,
          m.gold,
          [s * 0.42, 0.37, z - 0.15],
          [s * (w + 0.15), 0.23, z + 0.05],
          0.057,
          0.036,
        );
      }
    }
    box(root, m.ink, 0, 0.29, 0, w * 0.98, 0.085, 1.6);
  }

  function damper(parent, m, from, to) {
    const v = new T.Vector3(...from),
      u = new T.Vector3(...to);
    const len = v.distanceTo(u),
      axis = u.clone().sub(v).normalize();
    shaft(parent, m.chrome, from, to, 0.032);
    const loop = [];
    for (let i = 0; i <= 56; i++) {
      const d = i / 56,
        a = d * PI * 14;
      loop.push(
        new T.Vector3(0.052 * Math.cos(a), d * len, 0.052 * Math.sin(a)),
      );
    }
    const spring = add(
      parent,
      new T.TubeGeometry(new T.CatmullRomCurve3(loop), 56, 0.013, 5, false),
      m.gold,
      from,
    );
    spring.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
    for (const e of [0, 0.9]) {
      const a = v.clone().lerp(u, e),
        b = v.clone().lerp(u, e + 0.1);
      shaft(parent, m.gun, a.toArray(), b.toArray(), 0.068);
    }
  }
  const liveries = new Map();
  function stickerTexture(text, accent) {
    if (liveries.has(text)) return liveries.get(text);
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#10223b";
    ctx.beginPath();
    ctx.moveTo(6, 7);
    ctx.lineTo(506, 7);
    ctx.lineTo(461, 139);
    ctx.lineTo(0, 139);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(12, 16, 13, 107);
    ctx.fillStyle = "#f3f2da";
    ctx.font = "italic 900 85px Arial";
    ctx.fillText(text, 37, 94, 418);
    ctx.font = "bold 17px monospace";
    ctx.fillText("CHAMPIONSHIP  •  WORKS TYPE", 40, 122);
    for (let i = 0; i < 3; i++) ctx.fillRect(420 + i * 12, 107, 7, 16);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    liveries.set(text, tex);
    return tex;
  }
  // Project pad-printed insignia onto the finished tapered plates. All sample
  // positions are in the shell's local coordinates before animation starts.
  function insignia(group, x, z, width, length, angle, text, accent) {
    const texture = stickerTexture(text, accent);
    const mat = new T.MeshStandardMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      metalness: 0.23,
      roughness: 0.45,
    });
    const pos = [],
      uv = [],
      indices = [],
      ray = new T.Raycaster(),
      down = new T.Vector3(0, -1, 0);
    group.updateMatrixWorld(true);
    for (let row = 0; row <= 4; row++)
      for (let col = 0; col <= 10; col++) {
        const u = col / 10,
          v = row / 4,
          dx = (u - 0.5) * width,
          dz = (0.5 - v) * length;
        const px = x + dx * Math.cos(angle) - dz * Math.sin(angle),
          pz = z + dx * Math.sin(angle) + dz * Math.cos(angle);
        ray.set(new T.Vector3(px, 3, pz), down);
        const hit = ray.intersectObjects(group.children, true)[0];
        if (!hit) return;
        pos.push(px, hit.point.y + 0.0025, pz);
        uv.push(u, v);
        if (col < 10 && row < 4) {
          const i = row * 11 + col;
          indices.push(i, i + 1, i + 11, i + 1, i + 12, i + 11);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    group.add(new T.Mesh(g, mat));
  }

  function eagle(def) {
    const m = materials(def.palette),
      root = new T.Group(),
      weapon = new T.Group(),
      cover = new T.Group(),
      wheels = new T.Group();
    const axle = 0.69,
      halfWidth = 0.78,
      moving = [];
    root.add(weapon, cover, wheels);
    chassis(root, m, 0.59, 1.08);
    for (const z of [-axle, axle]) {
      shaft(root, m.relief, [-0.81, 0.31, z], [0.81, 0.31, z], 0.086);
      for (const s of [-1, 1])
        moving.push(roller(wheels, m, s * halfWidth, z, 0.3, 0.33, true));
    }
    // The steel ladder, narrow blue spine and separate wing shells read in silhouette.
    loft(cover, m.ink, [
      [-1.14, 0, 0.25, 0.25, 0.44],
      [-0.55, 0, 0.47, 0.24, 0.66],
      [0.24, 0, 0.44, 0.25, 0.65],
      [1.09, 0, 0.18, 0.27, 0.44],
    ]);
    loft(cover, m.enamel, [
      [-0.96, 0, 0.17, 0.39, 0.61],
      [-0.41, 0, 0.47, 0.4, 0.86],
      [0.17, 0, 0.405, 0.43, 0.97, 0.43],
      [0.54, 0, 0.28, 0.4, 0.82, 0.44],
      [0.96, 0, 0.095, 0.4, 0.56],
      [1.1, 0, 0.037, 0.39, 0.43],
    ]);
    // Separate raised crown casting, pale cheek plates and the recessed green eye lenses.
    loft(cover, m.enamelLight, [
      [-0.72, 0, 0.032, 0.63, 0.69],
      [-0.32, 0, 0.13, 0.83, 0.934],
      [0.16, 0, 0.14, 0.93, 1.015],
      [0.46, 0, 0.056, 0.81, 0.91],
      [0.61, 0, 0.017, 0.73, 0.8],
    ]);
    bilateral(cover, m.ivory, [
      [-0.41, 0.34, 0.1, 0.59, 0.72],
      [-0.14, 0.33, 0.14, 0.54, 0.79],
      [0.3, 0.31, 0.12, 0.54, 0.8],
      [0.61, 0.22, 0.065, 0.48, 0.685],
      [0.88, 0.126, 0.024, 0.415, 0.56],
    ]);
    bilateral(cover, m.ink, [
      [0.1, 0.396, 0.043, 0.63, 0.73],
      [0.34, 0.34, 0.066, 0.63, 0.757],
      [0.61, 0.22, 0.035, 0.565, 0.66],
    ]);
    bilateral(cover, m.jewel, [
      [0.155, 0.411, 0.026, 0.66, 0.705],
      [0.35, 0.362, 0.037, 0.652, 0.732],
      [0.54, 0.258, 0.021, 0.606, 0.65],
    ]);
    bilateral(cover, m.gold, [
      [-0.22, 0.4, 0.032, 0.72, 0.782],
      [0.16, 0.372, 0.058, 0.762, 0.849],
      [0.43, 0.292, 0.048, 0.737, 0.808],
      [0.64, 0.2, 0.015, 0.656, 0.689],
    ]);
    loft(cover, m.gold, [
      [0.45, 0, 0.08, 0.675, 0.823],
      [0.62, 0, 0.132, 0.55, 0.754],
      [0.9, 0, 0.069, 0.435, 0.605],
      [1.08, 0, 0.008, 0.34, 0.44],
    ]);
    loft(cover, m.ivory, [
      [0.47, 0, 0.052, 0.796, 0.839],
      [0.65, 0, 0.08, 0.711, 0.763],
      [0.94, 0, 0.012, 0.515, 0.573],
    ]);
    gem(cover, m.ink, 0, 0.955, -0.14, 0.179, 0.084, 0.222);
    gem(cover, m.gold, 0, 0.98, -0.14, 0.152, 0.08, 0.194);
    gem(cover, m.jewel, 0, 1.003, -0.14, 0.139, 0.083, 0.172);

    // The cheek vents expose the dark casting between the enamel and the drive.
    for (const s of [-1, 1]) {
      const rack = [
        [-0.33, 0.483, 0.043, 0.435, 0.604],
        [-0.12, 0.498, 0.05, 0.435, 0.645],
        [0.17, 0.466, 0.054, 0.435, 0.642],
        [0.32, 0.407, 0.033, 0.454, 0.577],
      ];
      loft(
        cover,
        m.ink,
        rack.map(([z, x, ...rest]) => [z, s * x, ...rest]),
      );
      for (let j = 0; j < 5; j++) {
        const z = -0.25 + j * 0.081,
          x = 0.51 - 0.026 * (j / 4) ** 2;
        const louver = box(cover, m.relief, s * x, 0.54, z, 0.028, 0.12, 0.026);
        louver.rotation.x = -0.48;
        louver.rotation.z = s * 0.12;
      }
      // The sidewall pin and retaining ring are visible through the fender cutout.
      shaft(
        cover,
        m.ink,
        [s * 0.42, 0.445, 0.54],
        [s * 0.479, 0.445, 0.54],
        0.069,
        0.069,
        16,
      );
      shaft(
        cover,
        m.gold,
        [s * 0.48, 0.445, 0.54],
        [s * 0.492, 0.445, 0.54],
        0.043,
        0.043,
        8,
      );
    }
    // Split feathers sweep over a dark undershell. The trailing blades separate
    // in elevation as well as plan, like individually pinned model-kit pieces.
    bilateral(cover, m.ink, [
      [-1.26, 0.96, 0.042, 0.54, 0.64],
      [-0.72, 0.65, 0.235, 0.385, 0.56],
      [-0.13, 0.51, 0.18, 0.36, 0.53],
      [0.35, 0.34, 0.07, 0.37, 0.5],
    ]);
    bilateral(cover, m.enamel, [
      [-1.43, 0.98, 0.022, 0.685, 0.722],
      [-0.96, 0.855, 0.135, 0.535, 0.77],
      [-0.5, 0.695, 0.205, 0.49, 0.756],
      [-0.02, 0.48, 0.185, 0.48, 0.708],
      [0.35, 0.35, 0.065, 0.44, 0.61],
    ]);
    bilateral(cover, m.ivory, [
      [-1.31, 0.974, 0.016, 0.686, 0.746],
      [-0.92, 0.893, 0.082, 0.68, 0.808],
      [-0.44, 0.743, 0.1, 0.666, 0.78],
      [-0.12, 0.591, 0.055, 0.67, 0.717],
    ]);
    bilateral(cover, m.gold, [
      [-1.25, 0.947, 0.011, 0.715, 0.75],
      [-0.84, 0.845, 0.022, 0.748, 0.806],
      [-0.49, 0.763, 0.02, 0.74, 0.798],
    ]);
    bilateral(cover, m.enamelLight, [
      [-1.2, 0.635, 0.025, 0.53, 0.65],
      [-0.74, 0.515, 0.1, 0.525, 0.745],
      [-0.36, 0.435, 0.146, 0.56, 0.78],
      [-0.14, 0.36, 0.065, 0.56, 0.75],
    ]);
    bilateral(cover, m.enamel, [
      [-1.34, 0.53, 0.014, 0.828, 0.858],
      [-0.92, 0.49, 0.073, 0.64, 0.923],
      [-0.57, 0.401, 0.083, 0.6, 0.817],
      [-0.36, 0.353, 0.028, 0.625, 0.724],
    ]);
    bilateral(cover, m.ivory, [
      [-1.282, 0.535, 0.009, 0.833, 0.867],
      [-0.91, 0.5, 0.024, 0.891, 0.935],
      [-0.67, 0.441, 0.019, 0.803, 0.855],
    ]);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const z = -0.33 - 0.11 * j;
        const v = box(
          cover,
          m.ink,
          s * (0.55 + 0.045 * j),
          0.737,
          z,
          0.09,
          0.017,
          0.027,
        );
        v.rotation.y = -s * 0.58;
        v.rotation.z = -s * 0.1;
      }
      shaft(
        cover,
        m.gun,
        [s * 0.25, 0.44, -0.64],
        [s * 0.29, 0.48, -1.12],
        0.119,
        0.144,
      );
      shaft(
        cover,
        m.gold,
        [s * 0.289, 0.479, -1.07],
        [s * 0.3, 0.48, -1.16],
        0.147,
        0.129,
      );
      shaft(
        cover,
        m.ink,
        [s * 0.3, 0.48, -1.148],
        [s * 0.3, 0.48, -1.165],
        0.104,
      );
      shaft(
        cover,
        m.relief,
        [s * 0.3, 0.48, -1.157],
        [s * 0.3, 0.48, -1.18],
        0.051,
        0.02,
      );
    }
    // Front sword carriage and double-ground lance. The two cutting planes
    // meet on a raised ridge with a gold inlay, visible on glancing contacts.
    bilateral(weapon, m.gun, [
      [0.35, 0.35, 0.08, 0.19, 0.32],
      [0.92, 0.365, 0.078, 0.205, 0.34],
      [1.14, 0.23, 0.074, 0.23, 0.36],
      [1.24, 0.12, 0.045, 0.25, 0.36],
    ]);
    bilateral(weapon, m.ivory, [
      [0.64, 0.44, 0.13, 0.27, 0.43],
      [0.87, 0.36, 0.18, 0.28, 0.52],
      [1.14, 0.265, 0.09, 0.28, 0.45],
      [1.28, 0.155, 0.037, 0.27, 0.35],
    ]);
    bilateral(weapon, m.enamel, [
      [0.58, 0.42, 0.062, 0.36, 0.439],
      [0.85, 0.362, 0.11, 0.418, 0.548],
      [1.1, 0.283, 0.044, 0.386, 0.459],
    ]);
    loft(weapon, m.gold, [
      [0.75, 0, 0.095, 0.19, 0.31],
      [1.04, 0, 0.22, 0.17, 0.375],
      [1.22, 0, 0.147, 0.205, 0.348],
      [1.31, 0, 0.073, 0.235, 0.31],
    ]);
    loft(weapon, m.chrome, [
      [1.08, 0, 0.072, 0.252, 0.318],
      [1.255, 0, 0.155, 0.213, 0.375, 0.06],
      [1.56, 0, 0.094, 0.243, 0.345, 0.04],
      [1.91, 0, 0.003, 0.291, 0.3],
    ]);
    bilateral(weapon, m.ink, [
      [1.01, 0.154, 0.021, 0.302, 0.326],
      [1.16, 0.11, 0.029, 0.308, 0.337],
      [1.244, 0.09, 0.007, 0.315, 0.34],
    ]);
    for (const s of [-1, 1]) {
      shaft(
        weapon,
        m.gun,
        [s * 0.213, 0.305, 1.01],
        [s * 0.213, 0.367, 1.01],
        0.043,
        0.045,
        12,
      );
      shaft(
        weapon,
        m.chrome,
        [s * 0.213, 0.366, 1.01],
        [s * 0.213, 0.38, 1.01],
        0.028,
        0.021,
        6,
      );
    }
    loft(weapon, m.steel, [
      [1.27, 0, 0.029, 0.355, 0.39, 0.1],
      [1.53, 0, 0.024, 0.32, 0.37, 0.1],
      [1.82, 0, 0.003, 0.303, 0.32],
    ]);
    for (const s of [-1, 1]) {
      // Exposed side drive, with a ribbed motor can between the white rollers.
      shaft(
        root,
        m.ink,
        [s * 0.61, 0.28, -0.39],
        [s * 0.61, 0.28, 0.39],
        0.135,
      );
      shaft(
        root,
        m.relief,
        [s * 0.61, 0.28, -0.225],
        [s * 0.61, 0.28, 0.22],
        0.13,
      );
      for (let i = 0; i < 6; i++)
        shaft(
          root,
          m.gun,
          [s * 0.61, 0.28, -0.26 + i * 0.095],
          [s * 0.61, 0.28, -0.236 + i * 0.095],
          0.153,
        );
      shaft(
        root,
        m.gold,
        [s * 0.61, 0.28, 0.29],
        [s * 0.61, 0.28, 0.35],
        0.136,
      );
      damper(root, m, [s * 0.68, 0.235, -0.5], [s * 0.75, 0.408, -0.17]);
      damper(root, m, [s * 0.68, 0.235, 0.49], [s * 0.75, 0.408, 0.17]);
      for (const z of [-0.61, 0.62]) {
        shaft(
          root,
          m.gun,
          [s * 0.61, 0.34, z],
          [s * 0.66, 0.34, z],
          0.098,
          0.11,
        );
        shaft(
          root,
          m.gold,
          [s * 0.66, 0.34, z],
          [s * 0.68, 0.34, z],
          0.073,
          0.064,
          8,
        );
      }
      gem(cover, m.ink, s * 0.323, 0.772, 0.425, 0.108, 0.048, 0.158);
      gem(cover, m.gold, s * 0.325, 0.779, 0.424, 0.095, 0.044, 0.146);
      gem(cover, m.jewel, s * 0.331, 0.797, 0.421, 0.078, 0.042, 0.122);
    }
    const spinner = new T.Group();
    spinner.position.set(0, 0.66, -0.75);
    cover.add(spinner);
    shaft(spinner, m.gun, [0, 0, 0], [0, 0.045, 0], 0.182, 0.17);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      const fin = box(
        spinner,
        m.gold,
        0.098 * Math.sin(a),
        0.054,
        0.098 * Math.cos(a),
        0.034,
        0.022,
        0.112,
      );
      fin.rotation.y = a + 0.36;
    }
    shaft(spinner, m.chrome, [0, 0.03, 0], [0, 0.068, 0], 0.054, 0.039);
    fuse(spinner);
    [root, cover, weapon, wheels].forEach(fuse);
    for (const s of [-1, 1])
      insignia(
        cover,
        s * 0.742,
        -0.616,
        0.36,
        0.094,
        s * -1.14,
        "GE-01",
        "#e8ae32",
      );
    return {
      root,
      parts: { weapon, cover, wheels },
      wheels: moving,
      spinner,
      thrusters: [],
      glowMats: [m.jewel],
      accentMats: [],
      paint: { cover: m.enamel, wheels: m.ivory },
      smokePts: [[0, 0.49, -1.12]],
      halfW: halfWidth,
    };
  }
  function ox(def) {
    const m = materials(def.palette),
      root = new T.Group(),
      cover = new T.Group(),
      weapon = new T.Group(),
      wheels = new T.Group();
    const moving = [],
      axleWidth = 0.9;
    root.add(weapon, cover, wheels);
    chassis(root, m, 0.72, 1.14);
    for (const z of [-0.78, 0, 0.78]) {
      shaft(
        root,
        m.relief,
        [-axleWidth, 0.265, z],
        [axleWidth, 0.265, z],
        0.09,
      );
      for (const s of [-1, 1])
        moving.push(roller(wheels, m, axleWidth * s, z, 0.29, 0.26, false));
    }
    loft(cover, m.ink, [
      [-1.15, 0, 0.48, 0.31, 0.6],
      [-0.9, 0, 0.7, 0.27, 0.79],
      [0.68, 0, 0.76, 0.27, 0.72],
      [1.02, 0, 0.52, 0.28, 0.5],
    ]);
    // A low armored wedge, scalloped casemate and short, forward-swept brow.
    loft(cover, m.enamel, [
      [-1.1, 0, 0.4, 0.43, 0.71],
      [-0.66, 0, 0.665, 0.4, 0.91],
      [-0.24, 0, 0.68, 0.45, 1.015, 0.61],
      [0.39, 0, 0.61, 0.48, 0.91],
      [0.9, 0, 0.42, 0.4, 0.64],
      [1.015, 0, 0.335, 0.38, 0.515],
    ]);
    loft(cover, m.gun, [
      [-0.79, 0, 0.32, 0.75, 0.87],
      [-0.47, 0, 0.34, 0.89, 1.03],
      [0.23, 0, 0.275, 0.87, 0.971],
      [0.78, 0, 0.21, 0.63, 0.719],
    ]);
    loft(cover, m.gold, [
      [-0.7, 0, 0.035, 0.829, 0.904],
      [-0.44, 0, 0.073, 1.008, 1.052],
      [0.24, 0, 0.044, 0.957, 0.99],
      [0.85, 0, 0.008, 0.626, 0.673],
    ]);
    bilateral(cover, m.ink, [
      [0.19, 0.4, 0.1, 0.71, 0.856],
      [0.55, 0.382, 0.112, 0.604, 0.764],
      [0.84, 0.306, 0.072, 0.545, 0.645],
    ]);
    bilateral(cover, m.jewel, [
      [0.412, 0.46, 0.038, 0.703, 0.767],
      [0.63, 0.38, 0.06, 0.632, 0.707],
      [0.78, 0.327, 0.024, 0.598, 0.64],
    ]);
    bilateral(cover, m.enamelLight, [
      [0.04, 0.407, 0.08, 0.837, 0.927],
      [0.43, 0.433, 0.102, 0.764, 0.86],
      [0.79, 0.327, 0.074, 0.632, 0.739],
      [0.91, 0.239, 0.016, 0.616, 0.637],
    ]);
    // Stacked lamellar fenders with visible breaks above each independent axle.
    for (const s of [-1, 1])
      for (const z of [-0.74, 0, 0.74]) {
        const x = s * 0.82;
        loft(cover, m.ink, [
          [z - 0.41, x, 0.16, 0.395, 0.495],
          [z - 0.2, x, 0.25, 0.4, 0.64],
          [z + 0.22, x, 0.25, 0.4, 0.63],
          [z + 0.39, x, 0.19, 0.38, 0.52],
        ]);
        loft(cover, m.enamel, [
          [z - 0.36, x, 0.145, 0.475, 0.545],
          [z - 0.18, x, 0.229, 0.47, 0.7],
          [z + 0.17, x, 0.23, 0.46, 0.675],
          [z + 0.31, x, 0.16, 0.45, 0.577],
        ]);
        loft(cover, m.relief, [
          [z - 0.3, x + s * 0.17, 0.023, 0.51, 0.566],
          [z - 0.15, x + s * 0.186, 0.03, 0.57, 0.657],
          [z + 0.105, x + s * 0.19, 0.028, 0.56, 0.634],
        ]);
        const bolt = [x + s * 0.12, 0.66, z + 0.025];
        shaft(
          cover,
          m.gold,
          bolt,
          [bolt[0], bolt[1] + 0.03, bolt[2]],
          0.035,
          0.035,
          6,
        );
      }
    const spinner = new T.Group();
    cover.add(spinner);
    spinner.position.set(0, 1.009, -0.39);
    shaft(spinner, m.ink, [0, 0, 0], [0, 0.035, 0], 0.245, 0.235);
    shaft(spinner, m.relief, [0, 0.029, 0], [0, 0.055, 0], 0.15, 0.147);
    for (let i = 0; i < 10; i++) {
      const a = (2 * PI * i) / 10;
      const t = box(
        spinner,
        m.gold,
        0.19 * Math.sin(a),
        0.052,
        0.19 * Math.cos(a),
        0.048,
        0.053,
        0.096,
      );
      t.rotation.y = a + 0.24;
    }
    shaft(spinner, m.enamel, [0, 0.05, 0], [0, 0.081, 0], 0.088, 0.072, 8);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = -0.84 + 0.125 * i;
        box(
          cover,
          m.ink,
          s * 0.47,
          0.828 + (z + 0.84) * 0.28,
          z,
          0.178,
          0.031,
          0.058,
        ).rotation.z = -s * 0.28;
      }
      shaft(
        cover,
        m.gun,
        [s * 0.42, 0.57, -0.84],
        [s * 0.48, 0.87, -1.09],
        0.147,
        0.124,
      );
      shaft(
        cover,
        m.steel,
        [s * 0.455, 0.79, -1.02],
        [s * 0.49, 0.91, -1.12],
        0.14,
        0.14,
      );
      shaft(
        cover,
        m.ink,
        [s * 0.49, 0.905, -1.117],
        [s * 0.493, 0.92, -1.13],
        0.106,
        0.104,
      );
      shaft(
        cover,
        m.gun,
        [s * 0.49, 0.91, -1.122],
        [s * 0.5, 0.943, -1.145],
        0.037,
        0.025,
      );
    }
    loft(weapon, m.gun, [
      [0.68, 0, 0.54, 0.19, 0.48],
      [0.97, 0, 0.66, 0.18, 0.68],
      [1.15, 0, 0.62, 0.23, 0.62],
      [1.37, 0, 0.32, 0.19, 0.442],
    ]);
    loft(weapon, m.enamelLight, [
      [0.86, 0, 0.55, 0.425, 0.56],
      [1.02, 0, 0.67, 0.51, 0.71],
      [1.17, 0, 0.57, 0.465, 0.618],
      [1.32, 0, 0.34, 0.37, 0.46],
    ]);
    loft(weapon, m.steel, [
      [1.17, 0, 0.38, 0.173, 0.305],
      [1.48, 0, 0.5, 0.16, 0.36],
      [1.72, 0, 0.395, 0.14, 0.231],
    ]);
    for (const s of [-1, 1]) {
      // Structural hydraulic rams run to a pair of forged, tapered ox horns.
      shaft(
        weapon,
        m.gun,
        [s * 0.44, 0.35, 0.61],
        [s * 0.59, 0.42, 1.11],
        0.113,
        0.112,
      );
      shaft(
        weapon,
        m.chrome,
        [s * 0.58, 0.42, 1.08],
        [s * 0.66, 0.5, 1.24],
        0.068,
      );
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(s * 0.58, 0.52, 1.03),
        new T.Vector3(s * 0.79, 0.62, 1.21),
        new T.Vector3(s * 0.94, 0.77, 1.35),
        new T.Vector3(s * 0.92, 0.94, 1.48),
        new T.Vector3(s * 0.78, 1.12, 1.55),
      ]);
      // Continuous tapered surface avoids visible seams between curved segments.
      const path = new T.TubeGeometry(curve, 16, 1, 10, false);
      const pos = path.attributes.position,
        p = new T.Vector3();
      for (let ring = 0; ring <= 16; ring++) {
        const u = ring / 16,
          center = curve.getPointAt(u),
          r = 0.143 * (1 - u ** 1.38) + 0.003;
        for (let k = 0; k <= 10; k++) {
          const i = ring * 11 + k;
          p.fromBufferAttribute(pos, i)
            .sub(center)
            .multiplyScalar(r)
            .add(center);
          pos.setXYZ(i, p.x, p.y, p.z);
        }
      }
      path.computeVertexNormals();
      add(weapon, path, m.gold);
      shaft(
        weapon,
        m.ink,
        [s * 0.52, 0.495, 0.98],
        [s * 0.62, 0.545, 1.078],
        0.172,
        0.179,
      );
      shaft(
        weapon,
        m.relief,
        [s * 0.587, 0.524, 1.046],
        [s * 0.637, 0.552, 1.093],
        0.183,
        0.165,
      );
    }
    fuse(spinner);
    [root, cover, weapon, wheels].forEach(fuse);
    for (const s of [-1, 1])
      insignia(
        cover,
        s * 0.816,
        -0.012,
        0.32,
        0.108,
        s * -1.49,
        "RX-44",
        "#ff664d",
      );
    return {
      root,
      parts: { weapon, cover, wheels },
      wheels: moving,
      spinner,
      thrusters: [],
      glowMats: [m.jewel],
      accentMats: [],
      paint: { cover: m.enamel, wheels: m.enamelLight },
      smokePts: [
        [0.49, 0.9, -1.11],
        [-0.49, 0.9, -1.11],
      ],
      halfW: axleWidth,
    };
  }

  function mirage(def) {
    const m = materials(def.palette),
      root = new T.Group(),
      cover = new T.Group(),
      weapon = new T.Group(),
      wheels = new T.Group();
    const moving = [],
      axle = 0.72,
      halfWidth = 0.8;
    root.add(weapon, cover, wheels);
    chassis(root, m, 0.57, 1.06);
    for (const z of [-axle, axle]) {
      shaft(root, m.relief, [-0.82, 0.295, z], [0.82, 0.295, z], 0.082);
      for (const s of [-1, 1])
        moving.push(roller(wheels, m, s * halfWidth, z, 0.295, 0.31, true));
    }
    // Sleek hydro-wedge canopy + low-profile shell
    loft(cover, m.ink, [
      [-1.08, 0, 0.34, 0.2, 0.38],
      [-0.45, 0, 0.56, 0.19, 0.54],
      [0.32, 0, 0.5, 0.18, 0.5],
      [1.04, 0, 0.26, 0.17, 0.31],
    ]);
    loft(cover, m.enamel, [
      [-0.98, 0, 0.28, 0.32, 0.52],
      [-0.36, 0, 0.54, 0.32, 0.72, 0.5],
      [0.24, 0, 0.48, 0.3, 0.68, 0.48],
      [0.78, 0, 0.36, 0.25, 0.46],
      [1.08, 0, 0.22, 0.19, 0.29],
    ]);
    loft(cover, m.enamelLight, [
      [-0.68, 0, 0.12, 0.54, 0.62],
      [-0.18, 0, 0.24, 0.69, 0.81],
      [0.32, 0, 0.21, 0.65, 0.75],
      [0.64, 0, 0.1, 0.46, 0.52],
    ]);
    // Gullwing hydro pods + swept dorsal stabilizer fin
    bilateral(cover, m.ivory, [
      [-0.78, 0.42, 0.11, 0.34, 0.46],
      [-0.1, 0.48, 0.15, 0.31, 0.48],
      [0.52, 0.4, 0.11, 0.27, 0.39],
      [0.92, 0.28, 0.06, 0.21, 0.29],
    ]);
    bilateral(cover, m.jewel, [
      [-0.2, 0.49, 0.03, 0.46, 0.5],
      [0.38, 0.42, 0.03, 0.39, 0.44],
    ]);
    loft(cover, m.enamelLight, [
      [-1.06, 0, 0.035, 0.52, 0.94],
      [-0.72, 0, 0.045, 0.56, 0.86],
      [-0.35, 0, 0.025, 0.66, 0.74],
    ]);
    gem(cover, m.jewel, 0, 0.78, 0.14, 0.14, 0.075, 0.24);
    for (const s of [-1, 1])
      gem(cover, m.jewel, s * 0.38, 0.47, 0.62, 0.08, 0.04, 0.16);

    // Articulated Twin Hydro-Flipper Scoop weapon
    loft(weapon, m.gun, [
      [0.72, 0, 0.36, 0.17, 0.27],
      [1.06, 0, 0.42, 0.14, 0.23],
    ]);
    box(weapon, m.steel, 0, 0.19, 1.02, 0.86, 0.055, 0.12);
    for (const s of [-1, 1]) {
      bilateral(weapon, m.steel, [
        [0.92, 0.32, 0.09, 0.16, 0.24],
        [1.26, 0.3, 0.08, 0.13, 0.21],
        [1.56, 0.24, 0.05, 0.11, 0.16],
      ]);
      box(weapon, m.jewel, s * 0.31, 0.21, 1.24, 0.03, 0.03, 0.42);
    }

    const spinner = new T.Group();
    spinner.position.set(0, 0.54, -0.78);
    cover.add(spinner);
    shaft(spinner, m.steel, [0, 0, 0], [0, 0.04, 0], 0.15, 0.14);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      const fin = box(
        spinner,
        m.jewel,
        0.08 * Math.sin(a),
        0.045,
        0.08 * Math.cos(a),
        0.03,
        0.02,
        0.1,
      );
      fin.rotation.y = a + 0.3;
    }
    fuse(spinner);
    [root, cover, weapon, wheels].forEach(fuse);
    for (const s of [-1, 1])
      insignia(
        cover,
        s * 0.62,
        -0.36,
        0.38,
        0.09,
        s * -1.35,
        "MF-03",
        "#2ce6c5",
      );
    return {
      root,
      parts: { weapon, cover, wheels },
      wheels: moving,
      spinner,
      thrusters: [],
      glowMats: [m.jewel],
      accentMats: [],
      paint: { cover: m.enamel, wheels: m.ivory },
      smokePts: [
        [-0.36, 0.46, -1.08],
        [0.36, 0.46, -1.08],
      ],
      halfW: halfWidth,
    };
  }

  function vortex(def) {
    const m = materials(def.palette),
      root = new T.Group(),
      cover = new T.Group(),
      weapon = new T.Group(),
      wheels = new T.Group();
    const moving = [],
      axle = 0.74,
      halfWidth = 0.87;
    root.add(weapon, cover, wheels);
    chassis(root, m, 0.68, 1.09);
    for (const z of [-axle, axle]) {
      shaft(root, m.relief, [-0.88, 0.31, z], [0.88, 0.31, z], 0.092);
      for (const s of [-1, 1])
        moving.push(roller(wheels, m, s * halfWidth, z, 0.31, 0.35, false));
    }
    // Wide muscular crimson/obsidian shredder armor shell
    loft(cover, m.ink, [
      [-1.12, 0, 0.46, 0.26, 0.5],
      [-0.4, 0, 0.72, 0.25, 0.66],
      [0.45, 0, 0.68, 0.24, 0.62],
      [1.06, 0, 0.44, 0.22, 0.42],
    ]);
    loft(cover, m.enamel, [
      [-1.02, 0, 0.38, 0.42, 0.68],
      [-0.35, 0, 0.62, 0.44, 0.84, 0.56],
      [0.32, 0, 0.56, 0.41, 0.76, 0.56],
      [0.86, 0, 0.38, 0.32, 0.52],
    ]);
    loft(cover, m.enamelLight, [
      [-0.75, 0, 0.22, 0.66, 0.78],
      [-0.1, 0, 0.32, 0.72, 0.88],
      [0.44, 0, 0.25, 0.66, 0.78],
    ]);
    bilateral(cover, m.ink, [
      [-0.85, 0.66, 0.14, 0.38, 0.62],
      [0.0, 0.7, 0.16, 0.38, 0.64],
      [0.72, 0.64, 0.12, 0.34, 0.56],
    ]);
    bilateral(cover, m.gold, [
      [-0.55, 0.68, 0.05, 0.56, 0.63],
      [0.45, 0.66, 0.05, 0.52, 0.59],
    ]);
    for (const s of [-1, 1]) {
      shaft(
        cover,
        m.gun,
        [s * 0.38, 0.66, -0.82],
        [s * 0.46, 0.96, -1.16],
        0.095,
        0.125,
      );
      gem(cover, m.jewel, s * 0.36, 0.68, 0.62, 0.085, 0.045, 0.14);
    }
    gem(cover, m.jewel, 0, 0.88, -0.15, 0.15, 0.06, 0.2);

    // Armored front ram wedge weapon
    loft(weapon, m.steel, [
      [0.86, 0, 0.52, 0.18, 0.34],
      [1.22, 0, 0.58, 0.15, 0.28],
      [1.46, 0, 0.44, 0.13, 0.2],
    ]);
    for (const s of [-1, 0, 1])
      box(weapon, m.chrome, s * 0.28, 0.21, 1.44, 0.09, 0.06, 0.2);

    // Top/front high-RPM notched rotary buzzsaw disc
    const spinner = new T.Group();
    spinner.position.set(0, 0.58, 0.52);
    cover.add(spinner);
    shaft(spinner, m.chrome, [0, 0, 0], [0, 0.055, 0], 0.54, 0.52, 24);
    shaft(spinner, m.jewel, [0, 0.056, 0], [0, 0.088, 0], 0.34, 0.32, 20);
    shaft(spinner, m.ink, [0, 0.089, 0], [0, 0.12, 0], 0.18, 0.15, 14);
    for (let i = 0; i < 12; i++) {
      const ang = (i * PI * 2) / 12;
      const tooth = box(
        spinner,
        m.steel,
        Math.sin(ang) * 0.56,
        0.032,
        Math.cos(ang) * 0.56,
        0.08,
        0.036,
        0.19,
      );
      tooth.rotation.y = ang + 0.52;
    }
    fuse(spinner);
    [root, cover, weapon, wheels].forEach(fuse);
    for (const s of [-1, 1])
      insignia(
        cover,
        s * 0.72,
        -0.12,
        0.44,
        0.096,
        s * -1.45,
        "VR-04",
        "#ffa83b",
      );
    return {
      root,
      parts: { weapon, cover, wheels },
      wheels: moving,
      spinner,
      thrusters: [],
      glowMats: [m.jewel],
      accentMats: [],
      paint: { cover: m.enamel, wheels: m.ivory },
      smokePts: [
        [-0.46, 0.94, -1.16],
        [0.46, 0.94, -1.16],
      ],
      halfW: halfWidth,
    };
  }

  // All rollers on a side use the same casting. Instance the fixed layers;
  // a small transform group per axle still drives modular studs and wheel RPM.
  function instanceRollers(wheels, carrier) {
    const sides = [-1, 1].map((side) => {
      const axles = wheels
        .filter((wheel) => wheel.side === side)
        .map((wheel) => wheel.g);
      const exemplar = axles[0].userData.spin.children.slice();
      const layers = exemplar.map((mesh) => {
        const batch = new T.InstancedMesh(
          mesh.geometry,
          mesh.material,
          axles.length,
        );
        batch.castShadow = batch.receiveShadow = true;
        batch.frustumCulled = false;
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        carrier.add(batch);
        return batch;
      });
      for (const axle of axles) {
        const spin = axle.userData.spin;
        for (const mesh of spin.children.slice()) {
          spin.remove(mesh);
          if (axle !== axles[0]) mesh.geometry.dispose();
        }
      }
      return { axles, layers };
    });
    const transform = new T.Matrix4();
    return function updateRollers() {
      for (const { axles, layers } of sides) {
        for (let i = 0; i < axles.length; i++) {
          const axle = axles[i],
            spin = axle.userData.spin;
          axle.updateMatrix();
          spin.updateMatrix();
          transform.multiplyMatrices(axle.matrix, spin.matrix);
          for (const layer of layers) layer.setMatrixAt(i, transform);
        }
        for (const layer of layers) layer.instanceMatrix.needsUpdate = true;
      }
    };
  }

  const t = GC,
    e = T,
    a = linear,
    g = { meteor: eagle, ox, mirage, vortex },
    y = eagle,
    v = linear(0x292f36);
  ((t.GearView = class {
    constructor(o, s) {
      ((this.def = o),
        (this.scene = s),
        (this.outer = new e.Group()),
        (this.tilt = new e.Group()),
        this.outer.add(this.tilt));
      const a = (g[o.model] || y)(o);
      (Object.assign(this, a),
        this.tilt.add(a.root),
        (this.baseColors = {
          cover: a.paint.cover.color.clone(),
          wheels: a.paint.wheels.color.clone(),
        }));
      this.stockBounds = new T.Box3().setFromObject(this.root);
      this.updateRollers = instanceRollers(this.wheels, this.parts.wheels);
      this.updateRollers();
      const n = new e.Mesh(
        new e.PlaneGeometry(1.7 * o.body.width, 1.55 * o.body.length),
        new e.MeshBasicMaterial({
          map: t.FX.shadowTex(),
          transparent: !0,
          depthWrite: !1,
          opacity: 0.85,
        }),
      );
      ((n.rotation.x = -Math.PI / 2),
        (n.position.y = 0.012),
        (n.renderOrder = 1),
        (this.shadow = n));
      const i = new e.CylinderGeometry(1.55, 1.55, 1, 32, 1, !0, -1, 2);
      ((this.shield = new e.Mesh(
        i,
        new e.MeshBasicMaterial({
          map: t.FX.hexTex(),
          color: o.palette.glow,
          transparent: !0,
          opacity: 0,
          blending: e.AdditiveBlending,
          depthWrite: !1,
          side: e.DoubleSide,
        }),
      )),
        this.shield.position.set(0, 0.5, 0),
        this.outer.add(this.shield),
        (this.spinRing = new e.Mesh(
          new e.TorusGeometry(0.62 * o.body.length, 0.05, 6, 48),
          new e.MeshBasicMaterial({
            color: o.palette.glow,
            transparent: !0,
            opacity: 0,
            blending: e.AdditiveBlending,
            depthWrite: !1,
          }),
        )),
        (this.spinRing.rotation.x = Math.PI / 2),
        (this.spinRing.position.y = 0.35),
        this.outer.add(this.spinRing),
        (this.aura = new e.Mesh(
          new e.CylinderGeometry(1.5, 1.7, 2.6, 32, 1, !0),
          new e.MeshBasicMaterial({
            map: t.FX.auraTex(),
            color: o.palette.glow,
            transparent: !0,
            opacity: 0,
            blending: e.AdditiveBlending,
            depthWrite: !1,
            side: e.DoubleSide,
          }),
        )),
        (this.aura.position.y = 1.2),
        this.outer.add(this.aura),
        s.add(this.outer, this.shadow),
        (this.pitch = 0),
        (this.roll = 0),
        (this.prevVf = 0),
        (this.prevVr = 0),
        (this.lift = 0),
        (this.fallSpin = 0),
        (this.detached = []),
        (this.smokeT = 0),
        (this.flash = 0));
    }
    reset() {
      for (const t of ["weapon", "cover", "wheels"]) {
        const e = this.parts[t];
        (e.parent !== this.root && (this.scene.remove(e), this.root.add(e)),
          e.userData.attachedScale && e.scale.copy(e.userData.attachedScale),
          delete e.userData.attachedScale,
          e.position.set(0, 0, 0),
          e.rotation.set(0, 0, 0),
          (e.visible = !0));
      }
      ((this.detached.length = 0),
        this.paint.cover.color.copy(this.baseColors.cover),
        this.paint.wheels.color.copy(this.baseColors.wheels),
        (this.outer.visible = !0),
        (this.pitch = this.roll = this.lift = this.fallSpin = 0),
        (this.prevVf = this.prevVr = 0));
    }
    applyVis(t) {
      if (((t = t || {}), !this._base)) {
        const t = this.stockBounds;
        ((this._base = {
          bb: t,
          wheels: this.wheels.map((t) => ({ r: t.r, y: t.g.position.y })),
          glow: this.glowMats.map((t) => [t.color.clone(), t.emissive.clone()]),
        }),
          (this.ex = {}));
        for (const t of ["weapon", "cover", "wheels"])
          ((this.ex[t] = new e.Group()), this.parts[t].add(this.ex[t]));
        const o = this.def.palette;
        this.xm = {
          steel: new e.MeshStandardMaterial({
            color: 13883616,
            metalness: 1,
            roughness: 0.22,
          }),
          dark: new e.MeshStandardMaterial({
            color: 2303791,
            metalness: 0.8,
            roughness: 0.4,
          }),
          paint: new e.MeshPhysicalMaterial({
            color: a(o.main),
            metalness: 0.05,
            roughness: 0.42,
            clearcoat: 1,
            clearcoatRoughness: 0.04,
          }),
          hazard: new e.MeshStandardMaterial({
            color: 16762161,
            emissive: 16762161,
            emissiveIntensity: 1.2,
            toneMapped: !1,
          }),
        };
      }
      for (const t in this.ex) {
        const e = this.ex[t];
        for (; e.children.length; )
          e.children.pop().traverse((t) => {
            t.geometry && t.geometry.dispose();
          });
      }
      ((this._wheelEx || []).forEach((t) => {
        (t.parent && t.parent.remove(t), t.geometry.dispose());
      }),
        (this._wheelEx = []),
        (this._gyro = null));
      const o = this._base.bb,
        s = Math.max(o.max.x, -o.min.x),
        n = o.max.y,
        i = o.max.z,
        r = o.min.z,
        h = i - r,
        l = this.xm,
        c = (t, o, s, a, n, i, r, h, l) => {
          const c = new e.Mesh(o, s);
          return (
            c.position.set(a, n, i),
            c.rotation.set(r || 0, h || 0, l || 0),
            (c.castShadow = !0),
            this.ex[t].add(c),
            c
          );
        },
        d = t.wheelScale || 1;
      if (
        (this.wheels.forEach((t, e) => {
          const o = this._base.wheels[e];
          (t.g.scale.setScalar(d), (t.r = o.r * d), (t.g.position.y = o.y * d));
        }),
        t.studs)
      )
        for (const t of this.wheels) {
          const o = new e.Mesh(
            new e.TorusGeometry((t.r / d) * 0.98, 0.022, 6, 24),
            l.hazard,
          );
          ((o.rotation.y = Math.PI / 2),
            (o.position.x = 0.1 * t.side),
            t.g.userData.spin.add(o),
            this._wheelEx.push(o));
        }
      if (
        (this.parts.weapon.scale.set(1, 1, t.frontScale || 1),
        t.bumper &&
          (c(
            "weapon",
            new e.BoxGeometry(1.7 * s, 0.24, 0.12),
            l.dark,
            0,
            0.3,
            0.92 * i,
          ),
          c(
            "weapon",
            new e.BoxGeometry(1.6 * s, 0.04, 0.02),
            l.hazard,
            0,
            0.36,
            0.92 * i + 0.065,
          )),
        t.blade)
      )
        for (const t of [1, -1])
          (c(
            "weapon",
            new e.BoxGeometry(0.05, 0.12, 0.7),
            l.steel,
            t * s * 0.62,
            0.3,
            0.86 * i,
            0,
            0.35 * -t,
            0,
          ),
            c(
              "weapon",
              new e.ConeGeometry(0.05, 0.22, 4),
              l.steel,
              t * s * 0.5,
              0.3,
              0.86 * i + 0.42,
              Math.PI / 2,
              0,
              0,
            ));
      if (t.plates)
        for (const t of [1, -1]) {
          (c(
            "wheels",
            new e.BoxGeometry(0.08, 0.3, 0.68 * h),
            l.dark,
            t * (s + 0.07),
            0.42,
            (i + r) / 2,
          ),
            c(
              "wheels",
              new e.BoxGeometry(0.02, 0.05, 0.6 * h),
              l.hazard,
              t * (s + 0.115),
              0.48,
              (i + r) / 2,
            ));
          for (let o = 0; o < 4; o++)
            c(
              "wheels",
              new e.CylinderGeometry(0.028, 0.028, 0.02, 8),
              l.steel,
              t * (s + 0.115),
              0.36,
              0.55 * r + o * h * 0.18,
              0,
              0,
              Math.PI / 2,
            );
        }
      if (t.fins)
        for (const t of [1, -1])
          for (let o = 0; o < 3; o++)
            c(
              "wheels",
              new e.BoxGeometry(0.02, 0.2, 0.32),
              l.paint,
              t * (s + 0.06),
              0.24,
              0.5 * r + o * h * 0.28,
              0,
              0.25 * t,
              0.35 * t,
            );
      if (
        (t.gyro &&
          (c(
            "cover",
            new e.CylinderGeometry(0.05, 0.05, 0.22, 10),
            l.dark,
            0,
            n + 0.05,
            0.55 * r,
          ),
          (this._gyro = c(
            "cover",
            new e.TorusGeometry(0.24, 0.035, 8, 32),
            l.steel,
            0,
            n + 0.2,
            0.55 * r,
          )),
          c(
            "cover",
            new e.TorusGeometry(0.24, 0.012, 6, 32),
            l.hazard,
            0,
            n + 0.2,
            0.55 * r,
            Math.PI / 2,
            0,
            0,
          )),
        t.wing)
      ) {
        c(
          "cover",
          new e.BoxGeometry(2.05 * s, 0.04, 0.34),
          l.paint,
          0,
          n + 0.3,
          r + 0.25,
          -0.12,
          0,
          0,
        );
        for (const t of [1, -1])
          (c(
            "cover",
            new e.BoxGeometry(0.04, 0.38, 0.1),
            l.dark,
            t * s * 0.45,
            n + 0.12,
            r + 0.28,
          ),
            c(
              "cover",
              new e.BoxGeometry(0.03, 0.2, 0.42),
              l.dark,
              t * s * 1.03,
              n + 0.32,
              r + 0.25,
            ));
      }
      (this.glowMats.forEach((e, o) => {
        const [s, a] = this._base.glow[o];
        t.glow
          ? (e.color.setHex(t.glow), e.emissive.setHex(t.glow))
          : (e.color.copy(s), e.emissive.copy(a));
      }),
        this.tilt.scale.setScalar(t.scale || 1));
      this.updateRollers();
    }
    detach(t) {
      const e = this.parts[t];
      if (!e || e.parent !== this.root) return;
      e.userData.attachedScale = e.scale.clone();
      e.updateWorldMatrix(!0, !1);
      const o = e.matrixWorld.clone();
      (this.root.remove(e),
        this.scene.add(e),
        o.decompose(e.position, e.quaternion, e.scale));
      const s = Math.random() * Math.PI * 2;
      this.detached.push({
        g: e,
        vx: 3 * Math.cos(s),
        vy: 5.5,
        vz: 3 * Math.sin(s),
        rx: 9 * (Math.random() - 0.5),
        rz: 9 * (Math.random() - 0.5),
        life: 3,
      });
    }
    animateMechanism(dt, fighter, acceleration, sideAcceleration, time) {
      if (!dt) return;
      const weapon = this.parts.weapon;
      const preload =
        fighter.state === "strike_wind" || fighter.sp?.phase === "wind";
      const strike =
        fighter.state === "strike" ||
        ["dive", "charge", "dash", "shred"].includes(fighter.sp?.phase);
      const heavy = this.def.model === "ox";
      const flipper = this.def.model === "mirage";
      const braced = fighter.state === "guard";
      const impact = Math.min(0.115, Math.max(0, -acceleration * 0.00042));
      const target =
        (preload ? -0.12 : strike ? 0.14 : braced ? -0.052 : 0) - impact;
      const damp = 1 - Math.exp(-20 * dt);
      if (weapon.parent === this.root) {
        weapon.position.z += (target - weapon.position.z) * damp;
        const angle = heavy
          ? braced
            ? 0.095
            : strike
              ? -0.14
              : 0
          : flipper
            ? preload
              ? 0.14
              : strike
                ? -0.44
                : 0
            : preload
              ? -0.08
              : strike
                ? 0.05
                : 0;
        weapon.rotation.x += (angle - weapon.rotation.x) * damp;
      }
      const shell = this.parts.cover;
      if (shell.parent === this.root) {
        const load = Math.abs(fighter.throttle || 0);
        const rpm = heavy ? 0.05 : 0.068;
        const pulse = Math.sin(time * rpm) * (0.0024 + 0.002 * load);
        const sink = preload || braced ? -0.028 : 0;
        shell.position.y += (sink + pulse - shell.position.y) * damp;
        const sway = Math.max(
          -0.046,
          Math.min(0.046, sideAcceleration * 0.0007),
        );
        shell.rotation.z += (sway - shell.rotation.z) * damp;
      }
    }
    update(t, o, s, a) {
      const n = o.b,
        i = this.def;
      (this.outer.position.set(n.x, n.y, n.z), (this.outer.rotation.y = n.a));
      const r = Math.sin(n.a),
        h = Math.cos(n.a),
        l = n.vx * r + n.vz * h,
        c = n.vx * h - n.vz * r;
      for (const e of this.wheels) {
        const o = l - n.w * e.side * this.halfW;
        e.g.userData.spin.rotation.x += (n.air ? 30 : o / e.r) * t;
      }
      this.updateRollers();
      (this._gyro && (this._gyro.rotation.y += (8 + Math.abs(n.w)) * t),
        this.spinner &&
          (this.spinner.rotation.y +=
            (i.model === "vortex"
              ? o.sp?.kind === "cycloneSaw"
                ? 56
                : 16 + 34 * Math.abs(o.throttle || 0)
              : 5 + 28 * Math.abs(o.throttle || 0) + 0.6 * Math.abs(n.w)) * t));
      const d = t > 0 ? (l - this.prevVf) / t : 0,
        p = t > 0 ? (c - this.prevVr) / t : 0;
      this.animateMechanism(t, o, d, p, a);
      ((this.prevVf = l), (this.prevVr = c));
      let w = Math.max(-0.1, Math.min(0.1, 0.004 * -d)),
        m = Math.max(-0.1, Math.min(0.1, 0.004 * p + n.w * l * 0.0012)),
        f = 0;
      const u = o.state;
      ("strike_wind" === u && (w = -0.13),
        "strike" === u && (w = 0.05),
        "guard" === u && (f = -0.05),
        "stagger" === u &&
          ((m += 0.08 * Math.sin(0.035 * a)), (w += 0.05 * Math.cos(0.03 * a))),
        "down" === u && ((m = 1.32 * (o.downDir || 1)), (f = 0.25)),
        "rise" === u &&
          ((m = 1.32 * (o.downDir || 1) * Math.max(0, 1 - o.t / 0.35)),
          (f = 0.25 * (1 - o.t / 0.35))),
        "flipped" === u && ((m = Math.PI), (f = 0.6)),
        "spin" === u &&
          o.stability < 0.45 * i.stability.max &&
          (m += 0.1 * Math.sin(0.05 * a)),
        o.sp &&
          "meteorDrop" === o.sp.kind &&
          "dive" === o.sp.phase &&
          (w = 0.55));
      const M = 1 - Math.exp(-("down" === u || "flipped" === u ? 9 : 12) * t);
      ((this.pitch += (w - this.pitch) * M),
        (this.roll += (m - this.roll) * M),
        (this.lift += (f - this.lift) * M),
        "out" === u
          ? ((this.fallSpin += 4 * t),
            this.tilt.rotation.set(0.8 * this.fallSpin, 0, 0.5 * this.fallSpin))
          : this.tilt.rotation.set(this.pitch, 0, this.roll),
        (this.tilt.position.y = this.lift),
        (this.shadow.visible = "out" !== u || n.y > -0.5),
        this.shadow.position.set(n.x, 0.012, n.z),
        (this.shadow.rotation.z = -n.a));
      const y = Math.max(0.3, 1 - n.y / 7);
      (this.shadow.scale.set(y, y, y),
        (this.shadow.material.opacity = 0.85 * y * ("out" === u ? 0 : 1)));
      const g = "guard" === u,
        x = g && o.guardT <= i.guard.parryWindow;
      this.flash = Math.max(0, this.flash - 4 * t);
      const b = g ? (x ? 0.95 : 0.45) : 0;
      ((this.shield.material.opacity +=
        (Math.max(b, this.flash) - this.shield.material.opacity) *
        Math.min(1, 20 * t)),
        (this.shield.visible = this.shield.material.opacity > 0.01),
        (this.shield.material.map.offset.y -= 0.4 * t));
      const G = Math.abs(n.w);
      ((this.spinRing.material.opacity = Math.min(
        0.75,
        Math.max(0, (G - 7) / 22),
      )),
        (this.spinRing.visible = this.spinRing.material.opacity > 0.01),
        (this.spinRing.rotation.z += n.w * t * 0.5));
      const S =
          o.sp &&
          ("wind" === o.sp.phase ||
            "charge" === o.sp.phase ||
            "rise" === o.sp.phase ||
            "aim" === o.sp.phase ||
            "dash" === o.sp.phase ||
            "shred" === o.sp.phase),
        k = o.special >= 100 && o.alive,
        P = S ? 0.24 : 0;
      ((this.aura.material.opacity +=
        (P - this.aura.material.opacity) * Math.min(1, 8 * t)),
        (this.aura.visible = this.aura.material.opacity > 0.01),
        (this.aura.material.map.offset.y -= t * (S ? 1.6 : 0.5)),
        (this.aura.scale.y = S ? 1.25 : 1));
      const I =
        0.16 +
        (o.special / 100) * 0.9 +
        (k ? 0.28 * (0.5 + 0.5 * Math.sin(0.009 * a)) : 0) +
        (S ? 0.85 : 0);
      for (const t of this.glowMats) t.emissiveIntensity = I;
      this.hornMat &&
        (this.hornMat.emissiveIntensity = S
          ? 3.2 + Math.sin(0.05 * a)
          : 0.28 + (o.special / 100) * 0.95);
      for (const t of this.thrusters) {
        const e =
          0.35 +
          0.45 * Math.min(1, Math.abs(o.throttle || 0)) +
          (o.attacking ? 0.6 : 0);
        (t.scale.setScalar(e), (t.material.opacity = 0.5 + 0.4 * e));
      }
      const T = i.parts;
      if (
        (this.paint.cover.color
          .copy(this.baseColors.cover)
          .lerp(v, 0.55 * (1 - o.parts.cover / T.cover)),
        this.paint.wheels.color
          .copy(this.baseColors.wheels)
          .lerp(v, 0.55 * (1 - o.parts.wheels / T.wheels)),
        (this.smokeT -= t),
        s && this.smokeT <= 0 && o.alive)
      ) {
        const t = Math.min(
          o.parts.weapon / T.weapon,
          o.parts.cover / T.cover,
          o.parts.wheels / T.wheels,
        );
        if (t < 0.35) {
          this.smokeT = 0.08 + 0.5 * t;
          const o = new e.Vector3(0, 0.6, -0.3);
          (this.root.localToWorld(o),
            s.smoke(o, t < 0.15 ? 2236962 : 6711920, 0.6),
            t < 0.15 && Math.random() < 0.3 && s.sparks(o, 3, 16756800, 2.5));
        } else this.smokeT = 0.2;
      }
      const arena = window.GC?.Phys?.Arena,
        arenaR = arena?.R || 11;
      for (let e = this.detached.length - 1; e >= 0; e--) {
        const o = this.detached[e];
        ((o.vy -= 20 * t),
          (o.g.position.x += o.vx * t),
          (o.g.position.y += o.vy * t),
          (o.g.position.z += o.vz * t),
          (o.g.rotation.x += o.rx * t),
          (o.g.rotation.z += o.rz * t));
        const dr = Math.hypot(o.g.position.x, o.g.position.z);
        if (
          dr > arenaR - 0.16 &&
          dr < arenaR + 0.45 &&
          o.g.position.y < 1.15 &&
          o.g.position.y > -0.1 &&
          (!arena || arena.gapAt(o.g.position.x, o.g.position.z, -0.02) === null)
        ) {
          const nx = o.g.position.x / (dr || 1),
            nz = o.g.position.z / (dr || 1);
          o.g.position.x = nx * (arenaR - 0.17);
          o.g.position.z = nz * (arenaR - 0.17);
          const vn = o.vx * nx + o.vz * nz;
          if (vn > 0) {
            o.vx -= 1.5 * vn * nx;
            o.vz -= 1.5 * vn * nz;
          }
        }
        if (o.g.position.y < 0.15 && dr <= arenaR + 0.15 && o.vy < 0) {
          o.g.position.y = 0.15;
          o.vy *= -0.35;
          o.vx *= 0.7;
          o.vz *= 0.7;
          o.rx *= 0.6;
          o.rz *= 0.6;
        }
        o.life -= t;
      }
    }
    worldPoint(t) {
      const o = new e.Vector3(t[0], t[1], t[2]);
      return (this.root.localToWorld(o), o);
    }
    dispose() {
      const materials = new Set(Object.values(this.xm || {}));
      const geometries = new Set();
      for (const object of [
        this.outer,
        this.shadow,
        ...this.detached.map((part) => part.g),
      ]) {
        if (object.parent) object.parent.remove(object);
        object.traverse((mesh) => {
          if (!mesh.isMesh) return;
          if (mesh.isInstancedMesh) mesh.dispose();
          geometries.add(mesh.geometry);
          materials.add(mesh.material);
        });
      }
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      this.detached.length = 0;
    }
  }),
    (t.Models = { BUILDERS: g }));
})((window.GC = window.GC || {}));

