!(function (t) {
  "use strict";
  const e = THREE,
    i = {};
  function s(t, s, o, a) {
    if (i[t]) return i[t];
    const n = document.createElement("canvas");
    ((n.width = s), (n.height = o), a(n.getContext("2d"), s, o));
    const r = new e.CanvasTexture(n);
    return ((i[t] = r), r);
  }
  const o = () =>
      s("radial", 64, 64, (t, e) => {
        const i = t.createRadialGradient(32, 32, 0, 32, 32, 32);
        (i.addColorStop(0, "rgba(255,255,255,1)"),
          i.addColorStop(0.25, "rgba(255,255,255,.6)"),
          i.addColorStop(1, "rgba(255,255,255,0)"),
          (t.fillStyle = i),
          t.fillRect(0, 0, e, e));
      }),
    a = () =>
      s("smoke", 64, 64, (t) => {
        for (let e = 0; e < 9; e++) {
          const e = 20 + 24 * Math.random(),
            i = 20 + 24 * Math.random(),
            s = 10 + 12 * Math.random(),
            o = t.createRadialGradient(e, i, 0, e, i, s);
          (o.addColorStop(0, "rgba(255,255,255,.35)"),
            o.addColorStop(1, "rgba(255,255,255,0)"),
            (t.fillStyle = o),
            t.fillRect(0, 0, 64, 64));
        }
      });
  function impactStamp() {
    return s("impact stamp", 192, 192, (ctx) => {
      // Hand-inked impact frame. A dark keyline keeps the contact point legible
      // against an ivory deck while the brighter sparks travel away from it.
      ctx.translate(96, 96);
      const rays = [
        1, 0.48, 0.72, 0.35, 0.92, 0.58, 0.82, 0.51, 0.69, 0.37, 0.94, 0.49,
      ];
      ctx.beginPath();
      rays.forEach((length, i) => {
        const a = (i * Math.PI) / 6;
        const tip = 82 * length;
        ctx.lineTo(Math.cos(a - 0.17) * 8, Math.sin(a - 0.17) * 8);
        ctx.lineTo(Math.cos(a) * tip, Math.sin(a) * tip);
        ctx.lineTo(Math.cos(a + 0.065) * 18, Math.sin(a + 0.065) * 18);
      });
      ctx.closePath();
      ctx.strokeStyle = "#4e2c15";
      ctx.lineWidth = 2.7;
      ctx.stroke();
      ctx.fillStyle = "#ffc65e";
      ctx.fill();
      ctx.fillStyle = "#fff7dd";
      ctx.beginPath();
      ctx.moveTo(-29, 1);
      ctx.lineTo(-4, -4);
      ctx.lineTo(3, -25);
      ctx.lineTo(6, -3);
      ctx.lineTo(34, -1);
      ctx.lineTo(5, 5);
      ctx.lineTo(-4, 18);
      ctx.closePath();
      ctx.fill();
    });
  }
  class n {
    constructor(t, i) {
      this.scene = t;
      this.reducedMotion = matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      this.contactFrames = Array.from({ length: 5 }, () => {
        const sprite = new e.Sprite(
          new e.SpriteMaterial({
            map: impactStamp(),
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          }),
        );
        sprite.visible = false;
        t.add(sprite);
        return { sprite, life: 0 };
      });
      this.contactIndex = 0;
      const s = "low" !== i;
      this.SN = s ? 700 : 350;
      const n = new e.BufferGeometry();
      ((this.sPos = new Float32Array(6 * this.SN)),
        (this.sCol = new Float32Array(6 * this.SN)),
        n.setAttribute("position", new e.BufferAttribute(this.sPos, 3)),
        n.setAttribute("color", new e.BufferAttribute(this.sCol, 3)),
        (this.sparkMesh = new e.LineSegments(
          n,
          new e.LineBasicMaterial({
            vertexColors: !0,
            transparent: !0,
            blending: e.AdditiveBlending,
            depthWrite: !1,
            toneMapped: !1,
          }),
        )),
        (this.sparkMesh.frustumCulled = !1),
        (this.sparkMesh.visible = false),
        t.add(this.sparkMesh),
        (this.sVel = new Float32Array(3 * this.SN)),
        (this.sLife = new Float32Array(this.SN)),
        (this.sMax = new Float32Array(this.SN)),
        (this.sBase = new Float32Array(3 * this.SN)),
        (this.si = 0),
        (this.flashes = []));
      for (let i = 0; i < 18; i++) {
        const i = new e.Sprite(
          new e.SpriteMaterial({
            map: o(),
            blending: e.AdditiveBlending,
            transparent: !0,
            depthWrite: !1,
            opacity: 0,
            toneMapped: !1,
          }),
        );
        ((i.visible = !1),
          t.add(i),
          this.flashes.push({ s: i, life: 0, max: 1, size: 1 }));
      }
      this.rings = [];
      for (let i = 0; i < 8; i++) {
        const i = new e.Mesh(
          new e.RingGeometry(0.8, 1, 48),
          new e.MeshBasicMaterial({
            color: 16777215,
            transparent: !0,
            opacity: 0,
            blending: e.AdditiveBlending,
            depthWrite: !1,
            side: e.DoubleSide,
            toneMapped: !1,
          }),
        );
        ((i.rotation.x = -Math.PI / 2),
          (i.visible = !1),
          t.add(i),
          this.rings.push({ m: i, life: 0, max: 1, size: 1 }));
      }
      this.puffs = [];
      for (let i = 0; i < (s ? 70 : 35); i++) {
        const i = new e.Sprite(
          new e.SpriteMaterial({
            map: a(),
            transparent: !0,
            depthWrite: !1,
            opacity: 0,
          }),
        );
        ((i.visible = !1),
          t.add(i),
          this.puffs.push({
            s: i,
            life: 0,
            max: 1,
            vx: 0,
            vy: 0,
            vz: 0,
            grow: 1,
          }));
      }
      ((this.pi = 0),
        (this.fi = 0),
        (this.ri = 0),
        (this.trails = []),
        (this.bolts = []));
      for (let i = 0; i < 4; i++) {
        const i = new e.BufferGeometry();
        i.setAttribute(
          "position",
          new e.BufferAttribute(new Float32Array(30), 3),
        );
        const s = new e.Line(
          i,
          new e.LineBasicMaterial({
            color: 16770688,
            transparent: !0,
            blending: e.AdditiveBlending,
            depthWrite: !1,
            toneMapped: !1,
          }),
        );
        ((s.visible = !1),
          (s.frustumCulled = !1),
          t.add(s),
          this.bolts.push(s));
      }
      const r = new e.Group(),
        l = new e.MeshBasicMaterial({
          color: 16738858,
          transparent: !0,
          opacity: 0.9,
          blending: e.AdditiveBlending,
          depthWrite: !1,
          side: e.DoubleSide,
          toneMapped: !1,
        }),
        h = new e.Mesh(new e.RingGeometry(1.9, 2.1, 64), l);
      ((h.rotation.x = -Math.PI / 2), r.add(h));
      const d = new e.Mesh(new e.RingGeometry(0.5, 0.62, 40), l);
      ((d.rotation.x = -Math.PI / 2), r.add(d));
      for (let t = 0; t < 4; t++) {
        const i = new e.Mesh(new e.PlaneGeometry(0.12, 0.9), l);
        ((i.rotation.x = -Math.PI / 2),
          (i.rotation.z = (t * Math.PI) / 2),
          i.position.set(
            1.45 * Math.sin((t * Math.PI) / 2),
            0,
            1.45 * Math.cos((t * Math.PI) / 2),
          ),
          r.add(i));
      }
      const c = new e.Mesh(
        new e.CircleGeometry(2, 48),
        new e.MeshBasicMaterial({
          color: 16730650,
          transparent: !0,
          opacity: 0.12,
          blending: e.AdditiveBlending,
          depthWrite: !1,
          toneMapped: !1,
        }),
      );
      ((c.rotation.x = -Math.PI / 2), r.add(c));
      const p = new e.Mesh(
        new e.CylinderGeometry(0.06, 0.06, 1, 8, 1, !0),
        new e.MeshBasicMaterial({
          color: 16747066,
          transparent: !0,
          opacity: 0.6,
          blending: e.AdditiveBlending,
          depthWrite: !1,
          toneMapped: !1,
        }),
      );
      (r.add(p),
        (this.beam = p),
        (r.position.y = 0.03),
        (r.visible = !1),
        t.add(r),
        (this.marker = r),
        (this.markerMat = l),
        (this.light = new e.PointLight(16766624, 0, 16, 0)),
        t.add(this.light));
    }
    sparks(t, i, s, o, a) {
      this.sparkMesh.visible = true;
      const n = new e.Color(s);
      for (let e = 0; e < i; e++) {
        const e = (this.si = (this.si + 1) % this.SN),
          i = Math.random() * Math.PI * 2,
          s = 1.1 * Math.random(),
          r = o * (0.35 + 0.9 * Math.random());
        let l = Math.cos(i) * Math.cos(s) * r,
          h = Math.sin(s) * r + 1.5,
          d = Math.sin(i) * Math.cos(s) * r;
        (a && ((l = 0.5 * l + a.x * r), (d = 0.5 * d + a.z * r)),
          (this.sVel[3 * e] = l),
          (this.sVel[3 * e + 1] = h),
          (this.sVel[3 * e + 2] = d));
        for (let i = 0; i < 2; i++)
          ((this.sPos[6 * e + 3 * i] = t.x),
            (this.sPos[6 * e + 3 * i + 1] = t.y),
            (this.sPos[6 * e + 3 * i + 2] = t.z));
        const c = (0.75 + 0.5 * Math.random()) * 1.45;
        ((this.sBase[3 * e] = Math.min(2.2, n.r * c)),
          (this.sBase[3 * e + 1] = Math.min(2.2, n.g * c)),
          (this.sBase[3 * e + 2] = Math.min(2.2, n.b * c)),
          (this.sMax[e] = this.sLife[e] = 0.25 + 0.45 * Math.random()));
      }
    }
    flash(t, e, i, s) {
      const o = this.flashes[(this.fi = (this.fi + 1) % this.flashes.length)];
      (o.s.position.copy(t),
        o.s.material.color.set(e),
        (o.size = i),
        (o.max = o.life = s || 0.18),
        (o.s.visible = !0),
        this.light.position.copy(t),
        (this.light.position.y += 0.6),
        (this.light.intensity = Math.max(this.light.intensity, 1.4 * i)),
        this.light.color.set(e));
    }
    ring(t, e, i, s) {
      const o = this.rings[(this.ri = (this.ri + 1) % this.rings.length)];
      (o.m.position.set(t.x, 0.04, t.z),
        o.m.material.color.set(e),
        (o.size = i),
        (o.max = o.life = s || 0.4),
        (o.m.visible = !0));
    }
    smoke(t, e, i, s) {
      const o = this.puffs[(this.pi = (this.pi + 1) % this.puffs.length)];
      (o.s.position.copy(t),
        o.s.material.color.set(e),
        (o.max = o.life = 0.7 + 0.6 * Math.random()),
        (o.size = i),
        (o.vx = (s ? s.x : 0) + 0.6 * (Math.random() - 0.5)),
        (o.vy = 0.8 + 0.6 * Math.random()),
        (o.vz = (s ? s.z : 0) + 0.6 * (Math.random() - 0.5)),
        (o.s.visible = !0),
        (o.s.material.rotation = 6 * Math.random()));
    }
    impact(position, strength, color, options = {}) {
      const severity = Math.min(1, strength / 22),
        special = !!options.finisher;
      const direction = options.direction || options.dir;
      const glancing = !!options.glancing;
      const count = Math.round(4 + severity * (special ? 65 : 34));
      this.sparks(position, count, 0xffbd68, 3 + severity * 10, direction);
      if (severity > 0.3)
        this.sparks(
          position,
          Math.ceil(count * 0.35),
          0xfff6d7,
          5 + severity * 5,
          direction,
        );
      if (severity > 0.32 || special) {
        const frame =
          this.contactFrames[this.contactIndex++ % this.contactFrames.length];
        frame.life = this.reducedMotion ? 0.035 : special ? 0.15 : 0.085;
        frame.sprite.material.rotation = Math.random() * Math.PI;
        frame.sprite.material.opacity = 1;
        frame.sprite.position.copy(position);
        frame.sprite.scale.setScalar((special ? 2.4 : 1.3) + severity * 1.45);
        frame.sprite.visible = true;
      }
      this.flash(
        position,
        options.guarded ? 0xacdbff : 0xffc778,
        0.45 + severity * (special ? 3.2 : 1.4),
        0.085,
      );
      if ((severity > 0.7 || special) && !glancing && !this.reducedMotion) {
        this.ring(
          position,
          special ? 0xffb330 : 0xe9cc8e,
          1.8 + severity * (special ? 4 : 2),
          0.22,
        );
      }
      if (severity > 0.56) {
        this.smoke(position, 0x9c927f, 0.6 + severity * 0.6, direction);
        if (special) this.smoke(position, 0xd2c6b4, 1.25, direction);
      }
    }
    addTrail(t, i, s) {
      const o = s || 18,
        a = new e.BufferGeometry(),
        n = new Float32Array(2 * o * 3),
        r = new Float32Array(2 * o * 3),
        l = [];
      for (let t = 0; t < o - 1; t++) {
        const e = 2 * t;
        l.push(e, e + 1, e + 2, e + 1, e + 3, e + 2);
      }
      (a.setIndex(l),
        a.setAttribute("position", new e.BufferAttribute(n, 3)),
        a.setAttribute("color", new e.BufferAttribute(r, 3)));
      const h = new e.Mesh(
        a,
        new e.MeshBasicMaterial({
          vertexColors: !0,
          transparent: !0,
          blending: e.AdditiveBlending,
          depthWrite: !1,
          side: e.DoubleSide,
          toneMapped: !1,
        }),
      );
      ((h.frustumCulled = !1), this.scene.add(h));
      const d = { m: h, pts: [], N: o, color: new e.Color(t), width: i, on: 0 };
      return (this.trails.push(d), d);
    }
    feedTrail(t, e, i, s) {
      ((t.on += 0.25 * (i - t.on)),
        t.pts.unshift(e.clone()),
        t.pts.length > t.N && t.pts.pop());
      const o = t.m.geometry.attributes.position.array,
        a = t.m.geometry.attributes.color.array;
      for (let e = 0; e < t.N; e++) {
        const i = t.pts[Math.min(e, t.pts.length - 1)],
          s = t.pts[Math.min(e + 1, t.pts.length - 1)];
        let n = i.x - s.x,
          r = i.z - s.z;
        const l = Math.hypot(n, r) || 1;
        ((n /= l), (r /= l));
        const h = 1 - e / t.N,
          d = t.width * h;
        ((o[6 * e] = i.x - r * d),
          (o[6 * e + 1] = i.y + 0.4 * d),
          (o[6 * e + 2] = i.z + n * d),
          (o[6 * e + 3] = i.x + r * d),
          (o[6 * e + 4] = i.y - 0.2 * d),
          (o[6 * e + 5] = i.z - n * d));
        const c = h * h * t.on;
        for (let i = 0; i < 2; i++)
          ((a[6 * e + 3 * i] = t.color.r * c),
            (a[6 * e + 3 * i + 1] = t.color.g * c),
            (a[6 * e + 3 * i + 2] = t.color.b * c));
      }
      ((t.m.geometry.attributes.position.needsUpdate = !0),
        (t.m.geometry.attributes.color.needsUpdate = !0),
        (t.m.visible = t.on > 0.02));
    }
    clearTrails() {
      for (const t of this.trails)
        ((t.pts.length = 0), (t.on = 0), (t.m.visible = !1));
    }
    lightning(t, e, i) {
      for (let s = 0; s < this.bolts.length; s++) {
        const o = this.bolts[s];
        if (((o.visible = t && Math.random() < 0.8), !o.visible)) continue;
        const a = o.geometry.attributes.position.array,
          n = e[s % e.length],
          r = i.x + 3 * (Math.random() - 0.5),
          l = i.y + 1.5 * Math.random(),
          h = i.z + 3 * (Math.random() - 0.5);
        for (let t = 0; t < 10; t++) {
          const e = t / 9;
          ((a[3 * t] =
            n.x +
            (r - n.x) * e +
            (t && t < 9 ? 0.5 * (Math.random() - 0.5) : 0)),
            (a[3 * t + 1] =
              n.y +
              (l - n.y) * e +
              (t && t < 9 ? 0.5 * (Math.random() - 0.5) : 0)),
            (a[3 * t + 2] =
              n.z +
              (h - n.z) * e +
              (t && t < 9 ? 0.5 * (Math.random() - 0.5) : 0)));
        }
        o.geometry.attributes.position.needsUpdate = !0;
      }
    }
    showMarker(t, e, i, s, o, a) {
      if (((this.marker.visible = t), !t)) return;
      ((this.marker.position.x = e), (this.marker.position.z = i));
      const n = a ? 1.15 : 1 + 0.08 * Math.sin(0.02 * o);
      (this.marker.scale.set(n, 1, n),
        (this.marker.rotation.y += 0.04),
        this.markerMat.color.set(a ? 16769184 : 16738858),
        (this.beam.scale.y = s),
        (this.beam.position.y = s / 2));
    }
    update(t) {
      for (const frame of this.contactFrames) {
        if (!frame.sprite.visible) continue;
        frame.life -= t;
        frame.sprite.material.opacity = Math.min(
          1,
          Math.max(0, frame.life * 22),
        );
        frame.sprite.visible = frame.life > 0;
      }
      const e = this.sPos,
        i = this.sVel,
        s = this.sCol;
      let active = 0;
      if (this.sparkMesh.visible)
        for (let o = 0; o < this.SN; o++) {
          const a = this.sLife[o];
          if (a <= 0) {
            if (s[6 * o] || s[6 * o + 1])
              for (let t = 0; t < 6; t++) s[6 * o + t] = 0;
            continue;
          }
          active++;
          ((this.sLife[o] = a - t), (i[3 * o + 1] -= 16 * t));
          const n = 6 * o;
          ((e[n + 3] = e[n]),
            (e[n + 4] = e[n + 1]),
            (e[n + 5] = e[n + 2]),
            (e[n] += i[3 * o] * t),
            (e[n + 1] += i[3 * o + 1] * t),
            (e[n + 2] += i[3 * o + 2] * t),
            (e[n + 3] = e[n] - 0.035 * i[3 * o]),
            (e[n + 4] = e[n + 1] - 0.035 * i[3 * o + 1]),
            (e[n + 5] = e[n + 2] - 0.035 * i[3 * o + 2]),
            e[n + 1] < 0.02 &&
              Math.hypot(e[n], e[n + 2]) <= (t.Phys?.Arena?.R || 11) + 0.15 &&
              ((e[n + 1] = 0.02),
              (i[3 * o + 1] *= -0.35),
              (i[3 * o] *= 0.7),
              (i[3 * o + 2] *= 0.7)));
          const r = Math.max(0, this.sLife[o] / this.sMax[o]);
          for (let t = 0; t < 2; t++) {
            const e = t ? 0.25 : 1;
            ((s[n + 3 * t] = this.sBase[3 * o] * r * e),
              (s[n + 3 * t + 1] = this.sBase[3 * o + 1] * r * r * e),
              (s[n + 3 * t + 2] = this.sBase[3 * o + 2] * r * r * r * e));
          }
        }
      this.sparkMesh.visible = active > 0;
      if (active) {
        this.sparkMesh.geometry.attributes.position.needsUpdate = true;
        this.sparkMesh.geometry.attributes.color.needsUpdate = true;
      }
      for (const e of this.flashes) {
        if (!e.s.visible) continue;
        if (((e.life -= t), e.life <= 0)) {
          e.s.visible = !1;
          continue;
        }
        const i = e.life / e.max;
        e.s.material.opacity = i;
        const s = e.size * (1.3 - 0.3 * i);
        e.s.scale.set(s, s, s);
      }
      for (const e of this.rings) {
        if (!e.m.visible) continue;
        if (((e.life -= t), e.life <= 0)) {
          e.m.visible = !1;
          continue;
        }
        const i = 1 - e.life / e.max,
          s = 0.3 + i * e.size;
        (e.m.scale.set(s, s, s), (e.m.material.opacity = 0.8 * (1 - i)));
      }
      for (const e of this.puffs) {
        if (!e.s.visible) continue;
        if (((e.life -= t), e.life <= 0)) {
          e.s.visible = !1;
          continue;
        }
        const i = 1 - e.life / e.max;
        ((e.s.position.x += e.vx * t),
          (e.s.position.y += e.vy * t),
          (e.s.position.z += e.vz * t));
        const s = e.size * (0.6 + 1.6 * i);
        (e.s.scale.set(s, s, s),
          (e.s.material.opacity = 0.55 * Math.sin(i * Math.PI)));
      }
      this.light.intensity *= Math.exp(14 * -t);
    }
  }
  ((n.radialTex = o),
    (n.shadowTex = () =>
      s("shadow", 64, 64, (t) => {
        const e = t.createRadialGradient(32, 32, 4, 32, 32, 32);
        (e.addColorStop(0, "rgba(0,0,0,.75)"),
          e.addColorStop(0.55, "rgba(0,0,0,.4)"),
          e.addColorStop(1, "rgba(0,0,0,0)"),
          (t.fillStyle = e),
          t.fillRect(0, 0, 64, 64));
      })),
    (n.hexTex = () => {
      const t = s("hex", 128, 128, (t) => {
        ((t.strokeStyle = "rgba(255,255,255,.9)"), (t.lineWidth = 2));
        const e = 12 * Math.sqrt(3);
        for (let i = -1; i < 7; i++)
          for (let s = -1; s < 6; s++) {
            const o = 12 * s * 3 + (i % 2 ? 18 : 0),
              a = (i * e) / 2;
            t.beginPath();
            for (let e = 0; e <= 6; e++) {
              const i = (e / 6) * Math.PI * 2;
              t[e ? "lineTo" : "moveTo"](
                o + 12 * Math.cos(i),
                a + 12 * Math.sin(i),
              );
            }
            t.stroke();
          }
        const i = t.createLinearGradient(0, 0, 0, 128);
        (i.addColorStop(0, "rgba(255,255,255,.25)"),
          i.addColorStop(1, "rgba(255,255,255,.05)"),
          (t.fillStyle = i),
          t.fillRect(0, 0, 128, 128));
      });
      return ((t.wrapS = t.wrapT = e.RepeatWrapping), t.repeat.set(3, 1), t);
    }),
    (n.auraTex = () => {
      const t = s("aura", 64, 128, (t) => {
        for (let e = 0; e < 26; e++) {
          const e = 64 * Math.random(),
            i = 1 + 4 * Math.random(),
            s = 128 * Math.random(),
            o = t.createLinearGradient(0, s, 0, s + 60);
          (o.addColorStop(0, "rgba(255,255,255,0)"),
            o.addColorStop(0.5, "rgba(255,255,255,.7)"),
            o.addColorStop(1, "rgba(255,255,255,0)"),
            (t.fillStyle = o),
            t.fillRect(e, s, i, 60));
        }
        const e = t.createLinearGradient(0, 0, 0, 128);
        (e.addColorStop(0, "rgba(0,0,0,1)"),
          e.addColorStop(1, "rgba(0,0,0,0)"),
          (t.globalCompositeOperation = "destination-out"),
          (t.fillStyle = e),
          t.fillRect(0, 0, 64, 128));
      });
      return ((t.wrapS = t.wrapT = e.RepeatWrapping), t);
    }),
    (n.smokeTex = a),
    (t.FX = n));
})((window.GC = window.GC || {}));

