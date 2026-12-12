!(function (t) {
  "use strict";
  t.CONST;
  const { wrap: s, clamp: i, Arena: e } = t.Phys,
    a = new Set([
      "strike_rec",
      "spin_rec",
      "stagger",
      "down",
      "recover",
      "dodge_rec",
      "rise",
    ]);
  ((t.Brain = class {
    constructor(s, i, e) {
      ((this.me = s),
        (this.foe = i),
        (this.dk = t.DIFFICULTY[e] || t.DIFFICULTY.pro),
        (this.p = s.def.ai),
        this.reset());
    }
    reset() {
      ((this.buf = []),
        (this.time = 0),
        (this.plan = "press"),
        (this.decideT = 0),
        (this.orbit = Math.random() < 0.5 ? 1 : -1),
        (this.inp = {
          mx: 0,
          mz: 0,
          mag: 0,
          strike: !1,
          guard: !1,
          special: !1,
        }),
        (this.guardUntil = 0),
        (this.strikeUntil = 0),
        (this.spinUntil = 0),
        (this.hesitateUntil = 0),
        (this.mode = "none"),
        (this.wasThreat = !1),
        (this.dodgeDir = null),
        (this.dodgeStep = 0),
        (this.aimNoise = [0, 0]),
        (this.wx = 0),
        (this.wz = 0),
        (this.lastSpPhase = null));
    }
    snapshot() {
      const t = this.foe,
        s = t.b;
      return {
        x: s.x,
        z: s.z,
        vx: s.vx,
        vz: s.vz,
        a: s.a,
        w: s.w,
        state: t.state,
        attacking: t.attacking,
        guard: "guard" === t.state,
        spinning: "spin" === t.state || "spin_lunge" === t.state,
        vuln: a.has(t.state) || !(!t.sp || "end" !== t.sp.phase),
        sp: t.sp
          ? {
              kind: t.sp.kind,
              phase: t.sp.phase,
              T: t.sp.T ? [t.sp.T[0], t.sp.T[1]] : null,
            }
          : null,
      };
    }
    perceive() {
      this.buf.push({ t: this.time, s: this.snapshot() });
      const t = this.time - this.dk.react;
      for (; this.buf.length > 1 && this.buf[1].t <= t; ) this.buf.shift();
      return this.buf[0].s;
    }
    think(t) {
      this.time += t;
      const i = this.me,
        a = i.b,
        h = i.def,
        n = this.dk,
        r = this.p,
        o = this.inp,
        d = this.perceive();
      if (((o.special = !1), !i.alive))
        return ((o.mag = 0), (o.strike = o.guard = !1), o);
      const m = d.x - a.x,
        p = d.z - a.z,
        l = Math.hypot(m, p) || 0.001,
        c = m / l,
        g = p / l,
        u = s(Math.atan2(m, p) - a.a),
        x = e.dangerDist(a.x, a.z),
        z = e.dangerDist(d.x, d.z),
        M = -(d.vx * c + d.vz * g) + (a.vx * c + a.vz * g);
      if ("special" === i.state && i.sp) return this.specialControl(d, t);
      ((this.lastSpPhase = null),
        this.time >= this.decideT &&
          ((this.decideT = this.time + n.decide * (0.8 + 0.6 * Math.random())),
          this.choosePlan(d, l, x)));
      let f = a.x,
        k = a.z,
        v = 1;
      switch (this.plan) {
        case "press": {
          const t = e.nearestMouth(d.x, d.z);
          let s = t[0] - d.x,
            i = t[1] - d.z;
          const h = Math.hypot(s, i) || 1;
          ((s /= h), (i /= h));
          const n = (d.x - a.x) * s + (d.z - a.z) * i,
            r = Math.abs((d.x - a.x) * i - (d.z - a.z) * s);
          n > 1 && r < 3.2
            ? ((f = d.x), (k = d.z))
            : ((f = d.x - 3.4 * s), (k = d.z - 3.4 * i));
          break;
        }
        case "punish":
          ((f = d.x + 0.2 * d.vx), (k = d.z + 0.2 * d.vz));
          break;
        case "circle": {
          const t = Math.atan2(a.x - d.x, a.z - d.z) + 0.75 * this.orbit;
          ((f = d.x + 5 * Math.sin(t)), (k = d.z + 5 * Math.cos(t)));
          break;
        }
        case "hold":
          ((v = 0.4),
            l < 3.4
              ? ((f = a.x - 2 * c), (k = a.z - 2 * g))
              : ((f = 0.8 * a.x), (k = 0.75 * a.z)));
          break;
        case "reset":
          ((f = 0.35 * a.x), (k = 0.5 * a.z));
          break;
        case "wander":
          ((f = this.wx), (k = this.wz), (v = 0.7));
      }
      [f, k] = e.clampIn(f, k, e.R - 2.2);
      let b = f - a.x,
        w = k - a.z;
      const y = Math.hypot(b, w);
      y < 0.7
        ? ((b = c), (w = g), (v = 0.12))
        : ((b /= y), (w /= y), (v *= Math.min(1, y / 2.5)));
      const T = d.attacking && M > 3 && l < 7.5,
        P = d.sp,
        D = P && "meteorDrop" === P.kind ? P.phase : null;
      let U = !1;
      if (
        ("rise" === D && ((b = -g * this.orbit), (w = c * this.orbit), (v = 1)),
        ("aim" === D || "dive" === D) && P.T)
      ) {
        const t = a.x - P.T[0],
          s = a.z - P.T[1],
          i = Math.hypot(t, s);
        if (
          ("aim" !== this.lastFoePhase &&
            "dive" !== this.lastFoePhase &&
            (this.braceDrop = Math.random() < n.parry * (0.3 + r.guardPref)),
          i < 3.2 &&
            ((U = !0),
            this.braceDrop
              ? ((b = c), (w = g), (v = 0.12))
              : ((b = t / (i || 1)), (w = s / (i || 1)), (v = 1))),
          "dive" === D && i < 3.6 && "dive" !== this.lastFoePhase)
        ) {
          const t = this.braceDrop ? 0 : Math.random(),
            s = n.parry * (0.4 + r.guardPref);
          t < s
            ? (this.guardUntil = this.time + 0.4)
            : t < s + 0.7 * n.dodge && this.queueDodge(b, w);
        }
      }
      if (((this.lastFoePhase = D), T && !this.wasThreat)) {
        const t = Math.random(),
          s = n.parry * (0.45 + 0.7 * r.guardPref),
          i = n.dodge * r.dodgePref * 0.8;
        ((this.mode =
          t < s
            ? "parry"
            : t < s + i
              ? "dodge"
              : Math.random() < 0.6 * r.guardPref
                ? "block"
                : "none"),
          (this.timing =
            n.react + 0.06 + 0.14 * (Math.random() - 0.5) * (1 - n.parry)));
      }
      if (((this.wasThreat = T), T)) {
        const t = Math.max(0, l - 1.7) / Math.max(M, 0.5);
        if ("parry" === this.mode && t < this.timing)
          ((this.guardUntil = this.time + 0.4), (this.mode = "done"));
        else if ("block" === this.mode)
          ((this.guardUntil = this.time + 0.5), (this.mode = "done"));
        else if ("dodge" === this.mode && t < n.react + 0.25) {
          let t = -g,
            s = c;
          (t * -a.x + s * -a.z < 0 && ((t = -t), (s = -s)),
            this.queueDodge(t, s),
            (this.mode = "done"));
        }
      }
      if (
        (d.spinning &&
          l < 4 &&
          "drive" === i.state &&
          this.time > this.guardUntil &&
          (Math.random() < r.guardPref * t * 3
            ? (this.guardUntil = this.time + 0.5)
            : ((b = -c), (w = -g), (v = 0.8))),
        x < 3.2)
      ) {
        const t = e.nearestMouth(a.x, a.z);
        if (b * (t[0] - a.x) + w * (t[1] - a.z) > 0) {
          const t = Math.hypot(a.x, a.z) || 1;
          ((b = -a.x / t), (w = -a.z / t));
        }
      }
      let S = this.time < this.strikeUntil || this.time < this.spinUntil,
        F = this.time < this.guardUntil;
      if ("spin" === i.state || "strike" === i.state) {
        const t = d.x + 0.25 * d.vx - a.x,
          s = d.z + 0.25 * d.vz - a.z,
          i = Math.hypot(t, s) || 1;
        ((b = t / i), (w = s / i), (v = 1));
      }
      if (
        "drive" === i.state &&
        this.time > this.hesitateUntil &&
        !U &&
        !F &&
        !S
      ) {
        if (i.special >= 100 && this.wantFinisher(d, l, u, z)) o.special = !0;
        else {
          const s = Math.random() < 0.05 * n.mistake;
          if (
            Math.abs(u) < (s ? 0.8 : 0.3) &&
            l > 2 &&
            l < (s ? 9 : 6.2) &&
            i.energy >= h.cost.strike + 6 &&
            i.cd.strike <= 0
          ) {
            const s =
                {
                  punish: 3.2,
                  press: 1.4,
                  circle: 0.9,
                  hold: 0.55,
                  reset: 0.2,
                  wander: 0.4,
                }[this.plan] || 1,
              e = 1.9 * r.aggression * s * (d.guard && !d.vuln ? 0.45 : 1);
            Math.random() < t * e &&
              ((S = !0),
              l < 4.4 &&
              i.energy > 45 &&
              Math.random() < r.spinPref * (d.guard ? 1.6 : 1)
                ? (this.spinUntil = this.time + 0.75 + 0.6 * Math.random())
                : (this.strikeUntil = this.time + 0.05));
          }
        }
        Math.random() < n.mistake * t * 0.8 &&
          (this.hesitateUntil = this.time + 0.45);
      }
      if (e.pillars && e.pillars.length && v > 0.05) {
        let lx = b,
          lz = w;
        for (const p of e.pillars) {
          const rx = p.x - a.x,
            rz = p.z - a.z;
          const dist = Math.hypot(rx, rz);
          const safe = p.r + 2.35;
          if (dist < safe && dist > 1e-4) {
            const dot = (rx / dist) * lx + (rz / dist) * lz;
            if (dot > -0.1) {
              const tx = -rz / dist,
                tz = rx / dist;
              const side = tx * lx + tz * lz >= 0 ? 1 : -1;
              const wt = ((safe - dist) / safe) * 1.85;
              lx += (tx * side * 0.9 - (rx / dist) * 0.55) * wt;
              lz += (tz * side * 0.9 - (rz / dist) * 0.55) * wt;
            }
          }
        }
        const nl = Math.hypot(lx, lz) || 1;
        b = lx / nl;
        w = lz / nl;
      }
      return (
        this.dodgeStep > 0 &&
          ((F = 2 === this.dodgeStep),
          this.dodgeStep--,
          (b = this.dodgeDir[0]),
          (w = this.dodgeDir[1]),
          (v = 1),
          (S = !1)),
        (o.mx = b),
        (o.mz = w),
        (o.mag = v),
        (o.strike = S),
        (o.guard = F),
        o
      );
    }
    queueDodge(t, s) {
      if (
        "drive" !== this.me.state ||
        this.me.energy < this.me.def.cost.dodge ||
        this.me.cd.dodge > 0
      )
        return;
      const i = Math.hypot(t, s) || 1;
      ((this.dodgeDir = [t / i, s / i]), (this.dodgeStep = 2));
    }
    choosePlan(t, s, i) {
      const a = this.me,
        h = this.dk,
        n = this.p;
      if (i < h.edge) return void (this.plan = "reset");
      if (t.vuln && s < 9) return void (this.plan = "punish");
      if (Math.random() < h.mistake) {
        this.plan = "wander";
        const t = Math.random() * Math.PI * 2,
          s = Math.random() * (e.R - 3);
        return ((this.wx = Math.cos(t) * s), void (this.wz = Math.sin(t) * s));
      }
      const r = 1.4 * n.aggression * (a.energy > 40 ? 1 : 0.4),
        o = 0.35 + (t.guard ? 0.7 : 0) + 0.3 * (1 - n.aggression),
        d = 0.9 * (1 - n.aggression) + (a.energy < 35 ? 0.7 : 0);
      let m = Math.random() * (r + o + d);
      ((this.plan = (m -= r) < 0 ? "press" : (m -= o) < 0 ? "circle" : "hold"),
        "circle" === this.plan && Math.random() < 0.3 && (this.orbit *= -1));
    }
    wantFinisher(t, s, i, a) {
      const h = this.me,
        n = this.p;
      if (t.attacking) return !1;
      if ("meteorDrop" === h.def.finisher.kind)
        return (
          s < 16 &&
          (t.vuln ||
            a < 5 ||
            Math.random() < (0.004 * n.aggression * 120) / 120)
        );
      const r = e.nearestMouth(t.x, t.z),
        o =
          (t.x - h.b.x) * (r[0] - t.x) + (t.z - h.b.z) * (r[1] - t.z) > 0 &&
          a < 8;
      return (
        Math.abs(i) < 0.25 && s < 11 && (t.vuln || o || Math.random() < 0.003)
      );
    }
    specialControl(t, s) {
      const i = this.me,
        e = i.b,
        a = i.sp,
        h = this.inp,
        n = this.dk;
      if (
        ((h.strike = !1),
        (h.guard = !1),
        (h.special = !1),
        "meteorDrop" === a.kind)
      )
        if ("aim" === a.phase) {
          "aim" !== this.lastSpPhase &&
            (this.aimNoise = [
              (Math.random() - 0.5) * n.aimErr * 2,
              (Math.random() - 0.5) * n.aimErr * 2,
            ]);
          const s = t.x + 0.35 * t.vx + this.aimNoise[0],
            i = t.z + 0.35 * t.vz + this.aimNoise[1],
            e = s - a.T[0],
            r = i - a.T[1],
            o = Math.hypot(e, r);
          o > 0.4
            ? ((h.mx = e / o), (h.mz = r / o), (h.mag = Math.min(1, o / 2)))
            : ((h.mag = 0), a.t > 0.2 && (h.strike = !0));
        } else h.mag = 0;
      else {
        const s = t.x + 0.3 * t.vx - e.x,
          i = t.z + 0.3 * t.vz - e.z,
          a = Math.hypot(s, i) || 1;
        ((h.mx = s / a), (h.mz = i / a), (h.mag = 1));
      }
      return ((this.lastSpPhase = a.phase), h);
    }
  }),
    (t.assistMove = function (t, s, i) {
      const a = t.b,
        h = s.b,
        n = h.x - a.x,
        r = h.z - a.z,
        o = Math.hypot(n, r) || 0.001,
        d = n / o,
        m = r / o;
      let p, l;
      (o > 5.2
        ? ((p = h.x - 4 * d), (l = h.z - 4 * m))
        : o < 3.2
          ? ((p = a.x - 1.5 * d - 1.5 * m), (l = a.z - 1.5 * m + 1.5 * d))
          : ((p = a.x), (l = a.z)),
        ([p, l] = e.clampIn(p, l, e.R - 2.6)),
        e.dangerDist(p, l) < 4 && ((p *= 0.7), (l *= 0.7)));
      let c = p - a.x,
        g = l - a.z;
      const u = Math.hypot(c, g);
      return u < 0.8
        ? ((i.mx = d), (i.mz = m), (i.mag = 0.12), i)
        : ((i.mx = c / u), (i.mz = g / u), (i.mag = Math.min(0.85, u / 3)), i);
    }));
})(
  "undefined" != typeof window
    ? (window.GC = window.GC || {})
    : (globalThis.GC = globalThis.GC || {}),
);

