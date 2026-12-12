!(function (t) {
  "use strict";
  const n = 2 * Math.PI,
    s = (t) => ((t = (t + Math.PI) % n) < 0 && (t += n), t - Math.PI),
    i = (t, n, s) => (t < n ? n : t > s ? s : t),
    h = t.CONST,
    o = {
      id: "tokyo",
      theme: "tokyo",
      R: h.ARENA_R,
      half: h.GAP_HALF,
      gaps: h.GAPS_DEG.map((t) => (t * Math.PI) / 180),
      slopeK: 0,
      pillars: [],
      setArena(id) {
        const cfg = (t.ARENAS && t.ARENAS[id]) || t.ARENAS?.tokyo;
        if (!cfg) return this;
        this.id = cfg.id;
        this.theme = cfg.theme || cfg.id;
        this.R = cfg.R;
        this.half = cfg.gapHalf;
        this.gaps = cfg.gapsDeg.map((deg) => (deg * Math.PI) / 180);
        this.mouths = this.gaps.map((ang) => [
          Math.cos(ang) * this.R,
          Math.sin(ang) * this.R,
        ]);
        this.slopeK = cfg.slopeK || 0;
        this.pillars = (cfg.pillars || []).map((p) => ({ ...p }));
        return this;
      },
      gapAt(t, n, i) {
        const h = Math.atan2(n, t);
        for (const t of this.gaps)
          if (Math.abs(s(h - t)) < this.half + (i || 0)) return t;
        return null;
      },
      dangerDist(t, n) {
        let s = 1e9;
        for (const i of this.mouths)
          s = Math.min(s, Math.hypot(t - i[0], n - i[1]));
        return s;
      },
      nearestMouth(t, n) {
        let s = this.mouths[0],
          i = 1e9;
        for (const h of this.mouths) {
          const o = Math.hypot(t - h[0], n - h[1]);
          o < i && ((i = o), (s = h));
        }
        return s;
      },
      clampIn(t, n, s) {
        const i = Math.hypot(t, n);
        return i > s ? [(t / i) * s, (n / i) * s] : [t, n];
      },
    };
  ((o.mouths = o.gaps.map((t) => [Math.cos(t) * o.R, Math.sin(t) * o.R])),
    (t.Phys = {
      Body: class {
        constructor(t) {
          const n = t.body;
          const reachBase =
            t.model === "ox"
              ? 1.57
              : t.model === "mirage"
                ? 1.62
                : t.model === "vortex"
                  ? 1.54
                  : 1.66;
          this.weaponReach = reachBase * (t.vis?.frontScale || 1);
          this.weaponWidth =
            t.model === "ox"
              ? 0.38
              : t.model === "mirage"
                ? 0.42
                : t.model === "vortex"
                  ? 0.46
                  : 0.19;
          // Reuse collision proxies; each physics step only updates world coordinates.
          this.proxyOffsets = [n.circleOff, -n.circleOff, this.weaponReach];
          this.proxies = [
            [0, 0, n.circleR],
            [0, 0, n.circleR],
            [0, 0, this.weaponWidth],
          ];
          ((this.L = n.length),
            (this.W = n.width),
            (this.r = n.circleR),
            (this.off = n.circleOff),
            (this.m = t.mass),
            (this.I =
              ((t.mass * (n.length * n.length + n.width * n.width)) / 12) *
              t.inertiaK),
            (this.x = 0),
            (this.z = 0),
            (this.vx = 0),
            (this.vz = 0),
            (this.a = 0),
            (this.w = 0),
            (this.y = 0),
            (this.vy = 0),
            (this.air = !1));
        }
        get fx() {
          return Math.sin(this.a);
        }
        get fz() {
          return Math.cos(this.a);
        }
        get speed() {
          return Math.hypot(this.vx, this.vz);
        }
        get vf() {
          return this.vx * this.fx + this.vz * this.fz;
        }
        get vr() {
          return this.vx * this.fz - this.vz * this.fx;
        }
        circles() {
          const t = this.fx,
            n = this.fz;
          const proxies = this.proxies;
          const offsets = this.proxyOffsets;
          for (let j = 0; j < proxies.length; j++) {
            proxies[j][0] = this.x + t * offsets[j];
            proxies[j][1] = this.z + n * offsets[j];
          }
          return proxies;
        }
        pointVel(t, n) {
          return [this.vx + this.w * n, this.vz - this.w * t];
        }
        impulse(t, n, s, i, h, o) {
          ((this.vx += s * h),
            (this.vz += i * h),
            (this.w += (n * s - t * i) * o));
        }
        localAngle(t, n) {
          const s = t - this.x,
            i = n - this.z;
          return Math.atan2(
            s * this.fz - i * this.fx,
            s * this.fx + i * this.fz,
          );
        }
        zoneOf(t, n) {
          const s = Math.abs(this.localAngle(t, n));
          return s < 0.8 ? "front" : s > 2.3 ? "rear" : "side";
        }
      },
      gearContact(a, b) {
        const dx = b.x - a.x,
          dz = b.z - a.z;
        if (dx * dx + dz * dz > 25) return null;
        let deepest = null;
        const shapesA = a.circles(),
          shapesB = b.circles();
        for (let i = 0; i < shapesA.length; i++) {
          const pa = shapesA[i];
          for (let j = 0; j < shapesB.length; j++) {
            const pb = shapesB[j],
              radius = pa[2] + pb[2];
            const x = pb[0] - pa[0],
              z = pb[1] - pa[1];
            const squared = x * x + z * z;
            if (squared >= radius * radius) continue;
            const dist = Math.sqrt(squared),
              pen = radius - dist;
            if (deepest && pen <= deepest.pen) continue;
            const nx = dist > 1e-8 ? x / dist : 1,
              nz = dist > 1e-8 ? z / dist : 0;
            deepest = {
              pen,
              nx,
              nz,
              px: pa[0] + nx * (pa[2] - pen * 0.5),
              pz: pa[1] + nz * (pa[2] - pen * 0.5),
              weapon: i === 2 || j === 2,
            };
          }
        }
        return deepest;
      },
      // A vertical landing can place two compound silhouettes deeply inside
      // one another. Separate along their centre line once, without adding
      // kinetic energy or applying a second hit from another proxy.
      separateBodies(a, b) {
        const c = this.gearContact(a, b);
        if (!c || c.pen <= 0.028) return;
        const dx = b.x - a.x,
          dz = b.z - a.z,
          length = Math.hypot(dx, dz);
        const nx = length > 1e-4 ? dx / length : c.nx;
        const nz = length > 1e-4 ? dz / length : c.nz;
        let clearance = 0;
        const proxiesA = a.circles(),
          proxiesB = b.circles();
        for (const p of proxiesA)
          for (const q of proxiesB) {
            const x = q[0] - p[0],
              z = q[1] - p[1];
            const radius = p[2] + q[2],
              side = x * nz - z * nx;
            if (Math.abs(side) >= radius) continue;
            clearance = Math.max(
              clearance,
              Math.sqrt(radius * radius - side * side) - (x * nx + z * nz),
            );
          }
        const share = b.m / (a.m + b.m);
        a.x -= nx * clearance * share;
        a.z -= nz * clearance * share;
        b.x += nx * clearance * (1 - share);
        b.z += nz * clearance * (1 - share);
      },
      resolve: function (t, n, s, h, o, e, r) {
        const a = (h * t.m) / t.I,
          c = (o * n.m) / n.I,
          f = s.px - t.x,
          l = s.pz - t.z,
          p = s.px - n.x,
          u = s.pz - n.z,
          x = t.pointVel(f, l),
          z = n.pointVel(p, u),
          M = {
            jn: 0,
            jt: 0,
            vn: 0,
            contribA: Math.max(0, x[0] * s.nx + x[1] * s.nz),
            contribB: Math.max(0, -(z[0] * s.nx + z[1] * s.nz)),
            surfA: Math.abs(t.w) * Math.hypot(f, l),
            surfB: Math.abs(n.w) * Math.hypot(p, u),
          },
          m = h + o,
          v = (Math.max(0, s.pen - 0.005) / m) * 0.85;
        ((t.x -= s.nx * v * h),
          (t.z -= s.nz * v * h),
          (n.x += s.nx * v * o),
          (n.z += s.nz * v * o));
        const g = z[0] - x[0],
          w = z[1] - x[1],
          y = g * s.nx + w * s.nz;
        if (y >= 0) return M;
        const d = l * s.nx - f * s.nz,
          A = u * s.nx - p * s.nz,
          b = (-(1 + e) * y) / (h + o + d * d * a + A * A * c);
        (t.impulse(f, l, -s.nx * b, -s.nz * b, h, a),
          n.impulse(p, u, s.nx * b, s.nz * b, o, c));
        const I = -s.nz,
          C = s.nx,
          G = t.pointVel(f, l),
          P = n.pointVel(p, u),
          R = (P[0] - G[0]) * I + (P[1] - G[1]) * C,
          V = l * I - f * C,
          j = u * I - p * C,
          B = i(-R / (h + o + V * V * a + j * j * c), -r * b, r * b);
        return (
          t.impulse(f, l, -I * B, -C * B, h, a),
          n.impulse(p, u, I * B, C * B, o, c),
          (M.jn = b),
          (M.jt = Math.abs(B)),
          (M.vn = -y),
          M
        );
      },
      projectWall(body) {
        for (let i = 0; i < body.proxies.length; i++) {
          const p = body.circles()[i];
          const distance = Math.hypot(p[0], p[1]);
          const excess = distance + p[2] - o.R;
          if (excess <= 0 || o.gapAt(p[0], p[1], -0.02) !== null) continue;
          body.x -= (p[0] / distance) * excess;
          body.z -= (p[1] / distance) * excess;
        }
      },
      projectPillars(body) {
        if (!o.pillars || !o.pillars.length) return;
        for (const pl of o.pillars) {
          for (let idx = 0; idx < body.proxies.length; idx++) {
            const c = body.circles()[idx];
            const dx = c[0] - pl.x,
              dz = c[1] - pl.z;
            const dist = Math.hypot(dx, dz);
            const minD = pl.r + c[2];
            if (dist < minD) {
              const nx = dist > 1e-5 ? dx / dist : 1;
              const nz = dist > 1e-5 ? dz / dist : 0;
              const pen = minD - dist;
              body.x += nx * pen;
              body.z += nz * pen;
            }
          }
        }
      },
      pillarContact(body, invM, rest, fric) {
        if (!o.pillars || !o.pillars.length) return null;
        let best = null;
        const invI = (invM * body.m) / body.I;
        for (const pl of o.pillars) {
          for (let idx = 0; idx < body.proxies.length; idx++) {
            const c = body.circles()[idx];
            const dx = c[0] - pl.x,
              dz = c[1] - pl.z;
            const dist = Math.hypot(dx, dz);
            const minD = pl.r + c[2];
            if (dist >= minD || dist < 1e-6) continue;
            const nx = dx / dist,
              nz = dz / dist;
            const px = pl.x + nx * pl.r,
              pz = pl.z + nz * pl.r;
            const rx = px - body.x,
              rz = pz - body.z;
            const pen = minD - dist;
            body.x += nx * pen;
            body.z += nz * pen;
            const pv = body.pointVel(rx, rz);
            const vn = pv[0] * nx + pv[1] * nz;
            if (vn >= 0) {
              if (!best) best = { vn: 0, px, pz, nx, nz };
              continue;
            }
            const cr = rz * nx - rx * nz;
            const jn = (-(1 + rest) * vn) / (invM + cr * cr * invI);
            body.impulse(rx, rz, nx * jn, nz * jn, invM, invI);
            const tx = -nz,
              tz = nx;
            const pvt = body.pointVel(rx, rz);
            const vt = pvt[0] * tx + pvt[1] * tz;
            const crt = rz * tx - rx * tz;
            const jt = i(
              -vt / (invM + crt * crt * invI),
              -fric * jn,
              fric * jn,
            );
            body.impulse(rx, rz, tx * jt, tz * jt, invM, invI);
            if (!best || -vn > best.vn) best = { vn: -vn, px, pz, nx, nz, j: jn };
          }
        }
        return best;
      },
      wallContact: function (t, n, s, h) {
        let e = null;
        const r = o.R,
          a = (n * t.m) / t.I;
        for (let index = 0; index < t.proxies.length; index++) {
          // Each projection changes the other proxies' distance to the barrier.
          const c = t.circles()[index];
          const f = Math.hypot(c[0], c[1]),
            l = f + c[2] - r;
          if (l <= 0 || f < 1e-6) continue;
          if (null !== o.gapAt(c[0], c[1], -0.02)) continue;
          const p = -c[0] / f,
            u = -c[1] / f,
            x = -p * r,
            z = -u * r,
            M = x - t.x,
            m = z - t.z;
          ((t.x += p * l), (t.z += u * l));
          const v = t.pointVel(M, m),
            g = v[0] * p + v[1] * u;
          if (g >= 0) {
            e || (e = { vn: 0, px: x, pz: z, nx: p, nz: u });
            continue;
          }
          const w = m * p - M * u,
            y = (-(1 + s) * g) / (n + w * w * a);
          t.impulse(M, m, p * y, u * y, n, a);
          const d = -u,
            A = p,
            b = t.pointVel(M, m),
            I = b[0] * d + b[1] * A,
            C = m * d - M * A,
            G = i(-I / (n + C * C * a), -h * y, h * y);
          (t.impulse(M, m, d * G, A * G, n, a),
            (!e || -g > e.vn) &&
              (e = { vn: -g, px: x, pz: z, nx: p, nz: u, j: y }));
        }
        return e;
      },
      wrap: s,
      clamp: i,
      Arena: o,
    }));
})(
  "undefined" != typeof window
    ? (window.GC = window.GC || {})
    : (globalThis.GC = globalThis.GC || {}),
);

