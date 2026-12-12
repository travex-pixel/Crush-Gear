(function (GC, T) {
  "use strict";

  const POOL_SIZE = 128;

  // Pooled 3D tumbling debris system: armor plates, sheared weapon splinters,
  // and hot ember fragments obeying circular Arena dish & gate boundaries.
  class Debris {
    constructor(scene, quality) {
      this.scene = scene;
      this.count = quality === "low" ? 64 : POOL_SIZE;
      this.group = new T.Group();
      scene.add(this.group);

      const plateGeo = new T.BoxGeometry(0.24, 0.045, 0.18);
      const bladeGeo = new T.ConeGeometry(0.08, 0.28, 3);
      const emberGeo = new T.DodecahedronGeometry(0.075, 0);

      this.items = [];
      for (let i = 0; i < this.count; i++) {
        const kind = i % 3 === 0 ? "blade" : i % 3 === 1 ? "ember" : "plate";
        const geo =
          kind === "blade" ? bladeGeo : kind === "ember" ? emberGeo : plateGeo;
        const mat = new T.MeshStandardMaterial({
          color: 0xffffff,
          metalness: kind === "ember" ? 0.25 : 0.55,
          roughness: kind === "ember" ? 0.25 : 0.36,
          emissive: kind === "ember" ? 0xff7b29 : 0x000000,
          emissiveIntensity: kind === "ember" ? 1.8 : 0,
        });
        const mesh = new T.Mesh(geo, mat);
        mesh.castShadow = quality !== "low" && kind !== "ember";
        mesh.visible = false;
        this.group.add(mesh);
        this.items.push({
          mesh,
          mat,
          kind,
          active: false,
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          life: 0,
          maxLife: 1,
          baseScale: 1,
        });
      }
      this.cursor = 0;
    }

    clear() {
      for (const item of this.items) {
        item.active = false;
        item.mesh.visible = false;
      }
    }

    burst(origin, count, colors = [0x3b4d63], options = {}) {
      const speed = options.speed ?? 6.5;
      const spread = options.spread ?? 0.5;
      const scaleMul = options.scale ?? 1.0;
      const emberRatio = options.emberRatio ?? 0.25;
      const dir = options.dir || null;

      for (let i = 0; i < count; i++) {
        const item = this.items[this.cursor];
        this.cursor = (this.cursor + 1) % this.count;

        const isEmber = Math.random() < emberRatio;
        const hex = colors[i % colors.length];
        item.mat.color.setHex(isEmber ? 0xffb85c : hex);
        if (item.kind === "ember" || isEmber) {
          item.mat.emissive.setHex(isEmber ? 0xff6e24 : hex);
          item.mat.emissiveIntensity = isEmber ? 2.1 : 0.2;
        } else {
          item.mat.emissive.setHex(0x000000);
          item.mat.emissiveIntensity = 0;
        }

        const angle = Math.random() * Math.PI * 2;
        const horiz = speed * (0.35 + Math.random() * 0.85);
        let vx = Math.cos(angle) * horiz;
        let vz = Math.sin(angle) * horiz;
        if (dir) {
          vx = vx * 0.65 + dir.x * speed * 0.55;
          vz = vz * 0.65 + dir.z * speed * 0.55;
        }

        item.x = origin.x + (Math.random() - 0.5) * spread;
        item.y = Math.max(0.18, origin.y + Math.random() * 0.35);
        item.z = origin.z + (Math.random() - 0.5) * spread;
        item.vx = vx;
        item.vy = speed * (0.45 + Math.random() * 0.65) + 1.8;
        item.vz = vz;
        item.rx = (Math.random() - 0.5) * 18;
        item.ry = (Math.random() - 0.5) * 18;
        item.rz = (Math.random() - 0.5) * 18;
        item.baseScale = (0.65 + Math.random() * 0.7) * scaleMul;
        item.maxLife = item.life = 1.1 + Math.random() * 1.4;
        item.active = true;

        item.mesh.position.set(item.x, item.y, item.z);
        item.mesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI,
        );
        item.mesh.scale.setScalar(item.baseScale);
        item.mesh.visible = true;
      }
    }

    update(dt, fx) {
      if (!dt) return;
      const Arena = GC.Phys.Arena;
      const R = Arena.R;
      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        if (!item.active) continue;

        item.life -= dt;
        if (item.life <= 0 || item.y < -10) {
          item.active = false;
          item.mesh.visible = false;
          continue;
        }

        item.vy -= 22 * dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.z += item.vz * dt;

        const r = Math.hypot(item.x, item.z);
        // Rebound off circular stadium wall below wall height, unless exiting a gate
        if (r > R - 0.14 && r < R + 0.45 && item.y < 1.15 && item.y > -0.1) {
          if (Arena.gapAt(item.x, item.z, -0.02) === null) {
            const nx = item.x / (r || 1);
            const nz = item.z / (r || 1);
            item.x = nx * (R - 0.15);
            item.z = nz * (R - 0.15);
            const vn = item.vx * nx + item.vz * nz;
            if (vn > 0) {
              item.vx -= 1.55 * vn * nx;
              item.vz -= 1.55 * vn * nz;
            }
          }
        }

        // Bounce off circular arena deck
        if (item.y < 0.06 && r <= R + 0.15 && item.vy < 0) {
          item.y = 0.06;
          item.vy *= -0.42;
          item.vx *= 0.74;
          item.vz *= 0.74;
          item.rx *= 0.68;
          item.ry *= 0.68;
          item.rz *= 0.68;
          if (fx && item.kind === "ember" && Math.abs(item.vy) > 1.8) {
            fx.sparks({ x: item.x, y: 0.08, z: item.z }, 2, 0xffaa44, 2.2);
          }
        }

        // Bounce off arena pillars if present (used in Foundry Gauntlet)
        if (Arena.pillars && Arena.pillars.length && item.y < 2.2 && item.y > -0.1) {
          for (const p of Arena.pillars) {
            const dx = item.x - p.x;
            const dz = item.z - p.z;
            const dist = Math.hypot(dx, dz);
            const minD = p.r + 0.1;
            if (dist < minD && dist > 1e-4) {
              const nx = dx / dist;
              const nz = dz / dist;
              item.x = p.x + nx * minD;
              item.z = p.z + nz * minD;
              const vn = item.vx * nx + item.vz * nz;
              if (vn < 0) {
                item.vx -= 1.5 * vn * nx;
                item.vz -= 1.5 * vn * nz;
              }
            }
          }
        }

        item.mesh.position.set(item.x, item.y, item.z);
        item.mesh.rotation.x += item.rx * dt;
        item.mesh.rotation.y += item.ry * dt;
        item.mesh.rotation.z += item.rz * dt;

        const fade = item.life < 0.35 ? item.life / 0.35 : 1;
        item.mesh.scale.setScalar(item.baseScale * fade);
      }
    }
  }

  GC.Debris = Debris;
})((window.GC = window.GC || {}), THREE);
