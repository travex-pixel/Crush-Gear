!(function (t) {
  "use strict";
  const { Body: s, wrap: e, clamp: i } = t.Phys,
    a = t.CONST,
    r = new Set([
      "strike_wind",
      "strike",
      "strike_rec",
      "spin",
      "spin_lunge",
      "spin_rec",
      "dodge",
      "dodge_rec",
      "stagger",
      "recover",
      "down",
      "rise",
      "special",
      "out",
      "crushed",
      "flipped",
    ]),
    h = new Set(["strike_wind", "strike", "spin_lunge"]),
    n = { front: "weapon", side: "wheels", rear: "cover" },
    p = { front: 0.8, side: 1.35, rear: 1.2 };
  function o(t, s, e, i, r, h, n, o, g) {
    const d = {
      X: t,
      Y: s,
      zX: e,
      zY: i,
      share: r,
      res: n,
      c: o,
      nx: o.nx * g,
      nz: o.nz * g,
      dmg: 0,
      parry: !1,
      guarded: !1,
      sl: 0,
      xState: t.state,
      xRampage: !(
        !t.sp ||
        "oxRampage" !== t.sp.kind ||
        "charge" !== t.sp.phase
      ),
    };
    if (r < 0.05 || !s.alive) return d;
    d.dmg = ((h * r * t.atkMul(e)) / s.def.armor[i]) * s.vulnMul();
    let c = 1;
    const l = Math.abs(s.b.localAngle(o.px, o.pz));
    if ("guard" === s.state && l < 1.2) {
      if (s.guardT <= s.def.guard.parryWindow && r > 0.35 && d.dmg > 2)
        return ((d.parry = !0), d);
      ((d.spinPressure =
        "spin" === t.state || "spin_lunge" === t.state ? 2.5 : 1),
        (d.guardCost = 1.2 * d.dmg * d.spinPressure),
        (d.dmg *= s.def.guard.dmgMul),
        (c = 0.4),
        (d.guarded = !0));
    }
    return (
      s.superArmor && (d.dmg *= 0.6),
      (d.sl =
        ((n.jn * a.STAB_K * p[i] * c) / s.def.stability.resist) *
        ("spin" === s.state || "spin_lunge" === s.state
          ? s.def.spin.stabilityLoss
          : 1)),
      d
    );
  }
  function g(t, s) {
    const { X: e, Y: r, zX: h, zY: p, res: o, c: g, nx: d, nz: c } = t;
    if (t.parry)
      return (
        (r.special = Math.min(100, r.special + 25)),
        r.stats.parries++,
        (e.b.vx -= (6 * d) / e.b.m),
        (e.b.vz -= (6 * c) / e.b.m),
        e.stagger(0.8, s, !0),
        s.events.push({
          type: "parry",
          x: g.px,
          z: g.pz,
          by: r.side,
          who: r.side,
        }),
        r.emit(s, "call", { text: r.def.calls.parry, kind: "parry" }),
        0
      );
    if (t.dmg < 0.4 || !r.alive) return 0;
    t.guarded &&
      ((r.energy = Math.max(0, r.energy - t.guardCost)),
      r.energy <= 0 &&
        "guard" === r.state &&
        (r.emit(s, "guardbreak"), r.stagger(0.7, s, !0)));
    const l = t.dmg;
    if (
      (r.damagePart(n[p], l, s),
      "front" === h && e.alive && e.damagePart("weapon", 0.15 * l, s),
      (r.stability -= t.sl),
      (e.special = Math.min(100, e.special + l * (e.def.specialRate || 1))),
      (r.special = Math.min(
        100,
        r.special + 0.5 * l * (r.def.specialRate || 1),
      )),
      (e.stats.dealt += l),
      (e.stats.topImpact = Math.max(e.stats.topImpact, o.vn)),
      l > 4 && e.stats.landed++,
      (r.lastHitT = 0),
      "strike" === t.xState && "front" === h && (e.hitConfirm = !0),
      t.xRampage && "front" === h && (r.hooked = 0.6),
      r.alive && !t.guarded)
    ) {
      const e = Math.sign(d * r.b.fz - c * r.b.fx) || 1;
      "down" === r.state
        ? o.jn * t.share > a.FLIP_IMPULSE && r.flip(s)
        : r.stability <= 0
          ? r.knockDown(s, e)
          : t.sl > 16 || l > 9
            ? r.stagger(i(0.15 + 0.02 * t.sl, 0.2, 0.85), s)
            : "spin" === r.state &&
              r.stability < 0.35 * r.def.stability.max &&
              (r.emit(s, "wobble"), r.stagger(0.6, s));
    }
    return l;
  }
  ((t.Fighter = class {
    constructor(t, e) {
      ((this.def = t), (this.side = e), (this.b = new s(t)), this.reset());
    }
    reset() {
      const t = this.def,
        s = this.b,
        e = this.side;
      ((s.x = e ? 7 : -7),
        (s.z = 0),
        (s.vx = s.vz = 0),
        (s.a = e ? -Math.PI / 2 : Math.PI / 2),
        (s.w = 0),
        (s.y = 0),
        (s.vy = 0),
        (s.air = !1),
        (this.state = "drive"),
        (this.t = 0),
        (this.energy = t.energy.max),
        (this.special = 0),
        (this.stability = t.stability.max),
        (this.parts = {
          weapon: t.parts.weapon,
          cover: t.parts.cover,
          wheels: t.parts.wheels,
        }),
        (this.brokenPart = null),
        (this.cd = { strike: 0, dodge: 0 }),
        (this.pStrike = this.pGuard = this.pSpecial = !1),
        (this.strikeHeld = 0),
        (this.guardT = 0),
        (this.spinCharge = 0),
        (this.spinDir = t.spin.dir),
        (this.stagDur = 0),
        (this.hitConfirm = !1),
        (this.superArmor = !1),
        (this.hooked = 0),
        (this.sp = null),
        (this.skid = 0),
        (this.throttle = 0),
        (this.motorLoad = 0),
        (this.downDir = 1),
        (this.wallT = 9),
        (this.contactT = 9),
        (this.lastHitT = 9),
        (this.stats = {
          landed: 0,
          dealt: 0,
          parries: 0,
          topImpact: 0,
          finishers: 0,
        }));
    }
    get alive() {
      return !(
        "out" === this.state ||
        "crushed" === this.state ||
        "flipped" === this.state
      );
    }
    get busy() {
      return r.has(this.state);
    }
    get attacking() {
      return (
        h.has(this.state) ||
        (this.sp &&
          (("oxRampage" === this.sp.kind && "charge" === this.sp.phase) ||
            ("meteorDrop" === this.sp.kind && "dive" === this.sp.phase) ||
            ("skywardScoop" === this.sp.kind && "dash" === this.sp.phase) ||
            ("cycloneSaw" === this.sp.kind && "shred" === this.sp.phase)))
      );
    }
    get integrity() {
      const t = this.def.parts;
      return Math.min(
        this.parts.weapon / t.weapon,
        this.parts.cover / t.cover,
        this.parts.wheels / t.wheels,
      );
    }
    get integrityAvg() {
      const t = this.def.parts;
      return (
        (this.parts.weapon / t.weapon +
          this.parts.cover / t.cover +
          this.parts.wheels / t.wheels) /
        3
      );
    }
    go(t) {
      ((this.state = t), (this.t = 0));
    }
    emit(t, s, e) {
      t.events.push(Object.assign({ type: s, who: this.side }, e || {}));
    }
    stagger(t, s, e) {
      !this.alive ||
        (this.superArmor && !e) ||
        ("down" !== this.state &&
          "rise" !== this.state &&
          (this.sp && this.endSpecial(),
          (this.stagDur = t),
          this.go("stagger")));
    }
    knockDown(t, s) {
      this.alive && !this.superArmor
        ? (this.sp && this.endSpecial(),
          (this.downDir = s || 1),
          this.go("down"),
          (this.stability = 0),
          this.emit(t, "down"))
        : (this.stability = Math.max(this.stability, 1));
    }
    flip(t) {
      this.alive && (this.go("flipped"), this.emit(t, "flipped"));
    }
    damagePart(t, s, e) {
      this.alive &&
        ((this.parts[t] = Math.max(0, this.parts[t] - s)),
        this.parts[t] <= 0 &&
          ((this.brokenPart = t),
          this.go("crushed"),
          this.emit(e, "crushed", { part: t })));
    }
    vulnMul() {
      const t = this.state;
      return "down" === t
        ? 1.5
        : "strike_rec" === t ||
            "spin_rec" === t ||
            "stagger" === t ||
            (this.sp && "end" === this.sp.phase)
          ? 1.25
          : 1;
    }
    atkMul(t) {
      const s = this.def;
      let e = s.attack[t];
      return (
        "front" === t &&
          ("strike" === this.state && (e *= s.attack.strikeMul),
          this.sp &&
            "oxRampage" === this.sp.kind &&
            "charge" === this.sp.phase &&
            (e *= 1.9)),
        "spin_lunge" === this.state && (e *= 1.25),
        e
      );
    }
    control(t, s, e, i) {
      const r = this.def,
        h = this.b;
      this.t += e;
      const n = t.strike && !this.pStrike,
        p = t.special && !this.pSpecial;
      ((this.pStrike = t.strike),
        (this.pGuard = t.guard),
        (this.pSpecial = t.special),
        (this.strikeHeld = t.strike ? this.strikeHeld + e : 0),
        (this.cd.strike -= e),
        (this.cd.dodge -= e),
        (this.wallT += e),
        (this.contactT += e),
        (this.lastHitT += e),
        this.hooked > 0 && (this.hooked -= e));
      if (
        t.evade &&
        (this.state === "drive" || this.state === "guard") &&
        this.cd.dodge <= 0 &&
        this.energy >= r.cost.dodge
      ) {
        this.startDodge(t, s, i);
        this.cd.dodge = 2.15;
      }
      const o = {
        grip: 1,
        steer: 0,
        thr: 0,
        cap: 1,
        faceFoe: !1,
        angDamp: 0,
        regen: !0,
        extraAccel: 1,
      };
      let g = s.b.x - h.x,
        d = s.b.z - h.z;
      const c = Math.hypot(g, d) || 1;
      switch (
        ((g /= c),
        (d /= c),
        t.mag > 0.3 && ((g = t.mx), (d = t.mz)),
        this.state)
      ) {
        case "drive":
          if (((o.steer = 1), (o.thr = 1), p && this.special >= 100)) {
            this.startSpecial(s, t, i);
            break;
          }
          if (n && this.cd.strike <= 0 && this.energy >= r.cost.strike) {
            ((this.energy -= r.cost.strike),
              (this.cd.strike = 0.55),
              this.go("strike_wind"),
              this.emit(i, "strike_wind"));
            break;
          }
          t.guard &&
            this.energy > 4 &&
            ((this.guardT = 0), this.go("guard"), this.emit(i, "guard"));
          break;
        case "strike_wind":
          if (
            ((o.steer = 0.4),
            (o.thr = 0.15),
            (o.faceFoe = t.mag < 0.1),
            this.t >= 0.12)
          ) {
            const t = h.vf,
              s = Math.min(
                1.55 * r.maxSpeed,
                Math.max(t, 0) + r.attack.strikeSpeed,
              );
            ((h.vx += h.fx * (s - t)),
              (h.vz += h.fz * (s - t)),
              (this.hitConfirm = !1),
              this.go("strike"),
              this.emit(i, "call", { text: r.calls.strike, kind: "strike" }));
          }
          break;
        case "strike":
          ((o.steer = 0.25),
            (o.thr = 1),
            (o.cap = 1.55),
            this.t >= 0.3 &&
              (t.strike && this.strikeHeld > 0.3 && this.energy > 12
                ? this.enterSpin(t, i)
                : this.go("strike_rec")));
          break;
        case "strike_rec":
          ((o.grip = 0.65),
            (o.regen = !1),
            (o.angDamp = 4),
            this.t >= (this.hitConfirm ? 0.16 : 0.36) && this.go("drive"));
          break;
        case "spin": {
          ((o.grip = 0.3),
            (o.regen = !1),
            (this.spinCharge = Math.min(
              1,
              this.spinCharge + e / r.spin.build,
            )));
          const s = this.spinDir * r.spin.max * (0.35 + 0.65 * this.spinCharge);
          if (
            ((h.w += (s - h.w) * Math.min(1, 5 * e)),
            (this.energy -= r.spin.energyRate * e),
            t.mag > 0.1 &&
              ((h.vx += t.mx * r.spin.drift * e),
              (h.vz += t.mz * r.spin.drift * e)),
            !t.strike || this.energy <= 0)
          )
            if (
              (this.energy <= 0 && (this.energy = 0), this.spinCharge > 0.3)
            ) {
              const t = r.spin.lunge * (0.45 + 0.55 * this.spinCharge);
              ((h.vx = 0.3 * h.vx + g * t),
                (h.vz = 0.3 * h.vz + d * t),
                this.go("spin_lunge"),
                this.emit(i, "call", { text: r.calls.spin, kind: "spin" }));
            } else this.go("spin_rec");
          break;
        }
        case "spin_lunge":
          ((o.grip = 0.45),
            (o.regen = !1),
            this.t >= 0.42 && this.go("spin_rec"));
          break;
        case "spin_rec":
          ((o.grip = 0.6),
            (o.angDamp = 5),
            (o.regen = !1),
            this.t >= 0.3 && this.go("drive"));
          break;
        case "guard":
          ((o.steer = 0.75),
            (o.thr = 0.35),
            (o.cap = 0.35),
            (o.faceFoe = !0),
            (o.regen = !1),
            (this.guardT += e),
            (this.energy -= r.guard.drain * e),
            t.guard
              ? this.energy <= 0 &&
                ((this.energy = 0),
                this.emit(i, "guardbreak"),
                this.stagger(0.6, i, !0))
              : !t.tactical &&
                  this.guardT < 0.2 &&
                  this.cd.dodge <= 0 &&
                  this.energy >= r.cost.dodge
                ? this.startDodge(t, s, i)
                : this.go("drive"));
          break;
        case "dodge":
          ((o.grip = 0.3),
            (o.regen = !1),
            this.t >= 0.24 && this.go("dodge_rec"));
          break;
        case "dodge_rec":
          ((o.grip = 0.85),
            (o.steer = 0.5),
            (o.thr = 0.5),
            this.t >= 0.14 && this.go("drive"));
          break;
        case "stagger":
          ((o.grip = 0.25),
            (o.angDamp = 1.2),
            (o.regen = !1),
            this.t >= this.stagDur && this.go("recover"));
          break;
        case "recover":
          ((o.grip = 0.8),
            (o.steer = 0.6),
            (o.thr = 0.5),
            this.t >= 0.2 && this.go("drive"));
          break;
        case "down":
          ((o.grip = 0.12),
            (o.angDamp = 2),
            (o.regen = !1),
            this.t >= 1.25 && (this.go("rise"), this.emit(i, "rise")));
          break;
        case "rise":
          ((o.grip = 0.5),
            (o.angDamp = 4),
            this.t >= 0.35 &&
              ((this.stability = Math.max(
                this.stability,
                0.55 * r.stability.max,
              )),
              this.go("recover")));
          break;
        case "special":
          this.specialStep(t, s, e, i, o, n || p);
          break;
        default:
          ((o.grip = "out" === this.state ? 0 : 0.3),
            (o.angDamp = 1),
            (o.regen = !1));
      }
      if (
        (this.hooked > 0 && (o.grip *= 0.15),
        "out" !== this.state && this.drive(t, s, e, o),
        o.regen &&
          this.alive &&
          (this.energy = Math.min(
            r.energy.max,
            this.energy + r.energy.regen * e,
          )),
        this.alive && "down" !== this.state)
      ) {
        const t =
          "stagger" === this.state || "spin" === this.state
            ? 0
            : r.stability.regen;
        this.stability = Math.min(r.stability.max, this.stability + t * e);
      }
      // The motor builds charge under load: a moving contest or a recent hit.
      // Sitting idle beyond engagement distance never fills the gauge.
      if (
        this.alive &&
        i.fighting &&
        !this.sp &&
        c < 6.5 &&
        (this.contactT < 0.5 ||
          this.lastHitT < 1.2 ||
          (h.speed > 2 && this.throttle > 0.2))
      ) {
        this.special = Math.min(
          100,
          this.special + 3.6 * (r.specialRate || 1) * e,
        );
      }
    }
    drive(t, s, a, r) {
      const h = this.def,
        n = this.b;
      let p = 0;
      if (r.steer > 0 && (t.mag >= 0.1 || r.faceFoe)) {
        let o = t.mx,
          g = t.mz,
          d = t.mag;
        t.mag < 0.1 && ((o = s.b.x - n.x), (g = s.b.z - n.z), (d = 0));
        const c = e(Math.atan2(o, g) - n.a),
          l = Math.min(1, Math.abs(n.vf) / h.maxSpeed),
          m = h.turnRate * (1 - (1 - h.turnHighSpeed) * l) * r.steer,
          f = i(7 * c, -m, m);
        n.w += (f - n.w) * Math.min(1, h.steerResp * a * r.grip);
        const b = Math.cos(c);
        p = d * r.thr * (b > 0.2 ? b : 0.12);
      } else
        r.steer > 0
          ? (n.w *= Math.exp(-8 * r.grip * a))
          : r.angDamp > 0 && (n.w *= Math.exp(-r.angDamp * a));
      ("strike" === this.state && (p = 1),
        this.sp &&
          (("oxRampage" === this.sp.kind && "charge" === this.sp.phase) ||
            ("skywardScoop" === this.sp.kind && "dash" === this.sp.phase) ||
            ("cycloneSaw" === this.sp.kind && "shred" === this.sp.phase)) &&
          (p = 1),
        (this.throttle = p));
      const o = n.fx,
        g = n.fz;
      if (p > 0) {
        const t = h.maxSpeed * r.cap,
          s = n.vf,
          e = h.accel * r.extraAccel * p * Math.max(0, 1 - Math.max(0, s) / t);
        ((n.vx += o * e * a), (n.vz += g * e * a));
      }
      const d = n.vr,
        c = h.gripLimit * r.grip * a,
        l = i(-d, -c, c);
      ((n.vx += g * l),
        (n.vz += -o * l),
        (this.skid =
          Math.abs(d) > 1.05 * c && n.speed > 2.5 ? Math.abs(d) : 0));
      const m = h.drag * (p > 0.05 ? 1 : 2.2) * (0.45 + 0.55 * r.grip),
        f = Math.exp(-m * a);
      ((n.vx *= f), (n.vz *= f));
    }
    enterSpin(t, s) {
      ((this.spinCharge = 0), this.go("spin"), this.emit(s, "spin_start"));
    }
    startDodge(t, s, e) {
      const i = this.b,
        a = this.def;
      let r, h;
      if (t.mag > 0.3) ((r = t.mx), (h = t.mz));
      else {
        const t = s.b.x - i.x,
          e = s.b.z - i.z,
          a = Math.hypot(t, e) || 1;
        ((r = -e / a),
          (h = t / a),
          r * -i.x + h * -i.z < 0 && ((r = -r), (h = -h)));
      }
      const n = Math.hypot(r, h) || 1;
      ((i.vx = 0.3 * i.vx + (r / n) * a.dodge.speed),
        (i.vz = 0.3 * i.vz + (h / n) * a.dodge.speed),
        (this.energy -= a.cost.dodge),
        (this.cd.dodge = 0.55),
        this.go("dodge"),
        this.emit(e, "call", { text: a.calls.dodge, kind: "dodge" }));
    }
    startSpecial(t, s, e) {
      ((this.special = 0),
        this.go("special"),
        (this.sp = { kind: this.def.finisher.kind, phase: "wind", t: 0 }),
        this.emit(e, "special", {
          name: this.def.finisher.name,
          kind: this.sp.kind,
        }));
    }
    endSpecial() {
      ((this.sp = null),
        (this.superArmor = !1),
        (this.b.air = !1),
        (this.b.y = 0));
    }
    specialStep(s, e, i, a, r, h) {
      const n = this.sp,
        p = this.b,
        o = this.def,
        partMap = { front: "weapon", side: "wheels", rear: "cover" };
      if (((n.t += i), (r.regen = !1), "meteorDrop" !== n.kind)) {
        if ("oxRampage" === n.kind) {
          "wind" === n.phase
            ? ((this.superArmor = !0),
              (r.steer = 0.6),
              (r.faceFoe = !0),
              (r.thr = 0),
              (r.grip = 1),
              n.t >= 0.55 &&
                ((n.phase = "charge"), (n.t = 0), this.emit(a, "charge")))
            : "charge" === n.phase
              ? ((this.superArmor = !0),
                (r.steer = 0.26),
                (r.faceFoe = !0),
                (r.thr = 1),
                (r.cap = 15 / o.maxSpeed),
                (r.extraAccel = 2.4),
                (r.grip = 1),
                n.t >= 1.6 &&
                  ((n.phase = "end"), (n.t = 0), (this.superArmor = !1)))
              : ((this.superArmor = !1),
                (r.grip = 0.7),
                (r.angDamp = 3),
                n.t >= 0.6 && (this.endSpecial(), this.go("drive")));
        } else if ("skywardScoop" === n.kind) {
          if ("wind" === n.phase) {
            this.superArmor = !0;
            r.steer = 0.8;
            r.faceFoe = !0;
            r.thr = 0.1;
            r.grip = 1;
            if (n.t >= 0.38) {
              n.phase = "dash";
              n.t = 0;
              this.emit(a, "charge");
            }
          } else if ("dash" === n.phase) {
            this.superArmor = !0;
            r.steer = 0.48;
            r.faceFoe = !0;
            r.thr = 1;
            r.cap = 15.8 / o.maxSpeed;
            r.extraAccel = 2.8;
            r.grip = 1.1;
            const dx = e.b.x - p.x,
              dz = e.b.z - p.z,
              dist = Math.hypot(dx, dz) || 1;
            if (e.alive && !e.b.air && dist < 2.35) {
              const nx = dx / dist,
                nz = dz / dist;
              const hx = e.b.x - nx * e.b.r,
                hz = e.b.z - nz * e.b.r;
              const zone = e.b.zoneOf(hx, hz);
              const guarded =
                "guard" === e.state && Math.abs(e.b.localAngle(hx, hz)) < 1.2;
              if (guarded && e.guardT <= 1.35 * e.def.guard.parryWindow) {
                e.special = Math.min(100, e.special + 28);
                e.stats.parries++;
                p.vx = -6 * nx;
                p.vz = -6 * nz;
                this.endSpecial();
                this.stagger(1.3, a, !0);
                return void this.emit(a, "parry", {
                  x: hx,
                  z: hz,
                  by: e.side,
                  finisher: !0,
                });
              }
              const dmg =
                ((24 * o.attack.front) / e.def.armor[zone]) *
                e.vulnMul() *
                (guarded ? 0.42 : 1);
              const mouth = t.Phys.Arena.nearestMouth(e.b.x, e.b.z);
              const mx = mouth[0] - e.b.x,
                mz = mouth[1] - e.b.z,
                ml = Math.hypot(mx, mz) || 1;
              const kx = guarded ? nx : mx / ml * 0.65 + nx * 0.35;
              const kz = guarded ? nz : mz / ml * 0.65 + nz * 0.35;
              const klen = Math.hypot(kx, kz) || 1;
              const imp = (17.5 * o.mass * (guarded ? 0.52 : 1)) / e.b.m;
              e.b.vx += (kx / klen) * imp;
              e.b.vz += (kz / klen) * imp;
              e.b.vy = guarded ? 1.5 : 4.6;
              e.b.w += 15 * (Math.random() - 0.5);
              e.damagePart(partMap[zone], dmg, a);
              this.special = 0;
              e.special = Math.min(100, e.special + 0.5 * dmg);
              this.stats.landed++;
              this.stats.finishers++;
              this.stats.dealt += dmg;
              this.stats.topImpact = Math.max(this.stats.topImpact, 16.5);
              p.vx *= 0.3;
              p.vz *= 0.3;
              if (e.alive) {
                if ("down" === e.state) e.flip(a);
                else {
                  e.stability -= guarded ? 24 : 72;
                  e.stability <= 0
                    ? e.knockDown(a, Math.sign(nx * e.b.fz - nz * e.b.fx) || 1)
                    : e.stagger(0.95, a);
                }
              }
              this.emit(a, "impact", {
                x: hx,
                z: hz,
                strength: 28,
                dmg,
                zone,
                finisher: !0,
                attacker: this.side,
                guarded,
              });
              n.phase = "end";
              n.t = 0;
              this.superArmor = !1;
              return;
            }
            if (n.t >= 0.85) {
              n.phase = "end";
              n.t = 0;
              this.superArmor = !1;
            }
          } else {
            this.superArmor = !1;
            r.grip = 0.75;
            r.angDamp = 3;
            n.t >= 0.45 && (this.endSpecial(), this.go("drive"));
          }
        } else if ("cycloneSaw" === n.kind) {
          if ("wind" === n.phase) {
            this.superArmor = !0;
            r.grip = 0.8;
            r.angDamp = 0;
            p.w += (26 * this.spinDir - p.w) * Math.min(1, 7 * i);
            if (n.t >= 0.4) {
              n.phase = "shred";
              n.t = 0;
              n.tick = 0;
              n.nextTick = 0.05;
              this.emit(a, "spin_start");
            }
          } else if ("shred" === n.phase) {
            this.superArmor = !0;
            p.w = 34 * this.spinDir;
            r.steer = 0.45;
            r.faceFoe = !0;
            r.thr = 0.88;
            r.cap = 1.15;
            r.extraAccel = 1.9;
            r.grip = 0.9;
            const dx = e.b.x - p.x,
              dz = e.b.z - p.z,
              dist = Math.hypot(dx, dz) || 1;
            if (e.alive && !e.b.air) {
              if (dist < 3.9 && dist > 1.75) {
                e.b.vx -= (dx / dist) * 4.5 * i;
                e.b.vz -= (dz / dist) * 4.5 * i;
              }
              if (dist < 2.65 && n.t >= (n.nextTick || 0)) {
                n.tick = (n.tick || 0) + 1;
                n.nextTick = n.t + 0.21;
                const nx = dx / dist,
                  nz = dz / dist;
                const hx = e.b.x - nx * e.b.r,
                  hz = e.b.z - nz * e.b.r;
                const zone = e.b.zoneOf(hx, hz);
                const guarded =
                  "guard" === e.state && Math.abs(e.b.localAngle(hx, hz)) < 1.2;
                if (1 === n.tick && guarded && e.guardT <= 1.2 * e.def.guard.parryWindow) {
                  e.special = Math.min(100, e.special + 26);
                  e.stats.parries++;
                  p.vx = -5.5 * nx;
                  p.vz = -5.5 * nz;
                  this.endSpecial();
                  this.stagger(1.2, a, !0);
                  return void this.emit(a, "parry", {
                    x: hx,
                    z: hz,
                    by: e.side,
                    finisher: !0,
                  });
                }
                const lastBurst = n.tick >= 4;
                const dmg =
                  ((6.8 * o.attack.front) / e.def.armor[zone]) *
                  e.vulnMul() *
                  (guarded ? 0.5 : 1);
                e.damagePart(partMap[zone], dmg, a);
                e.stability -= guarded ? 7 : 18;
                e.b.w += 10 * this.spinDir;
                if (lastBurst) {
                  const imp = (12.5 * o.mass) / e.b.m;
                  e.b.vx += nx * imp;
                  e.b.vz += nz * imp;
                }
                e.special = Math.min(100, e.special + 0.45 * dmg);
                this.stats.landed++;
                if (1 === n.tick) this.stats.finishers++;
                this.stats.dealt += dmg;
                this.stats.topImpact = Math.max(this.stats.topImpact, 12.5);
                if (e.alive && e.stability <= 0) {
                  e.knockDown(a, this.spinDir);
                }
                this.emit(a, "impact", {
                  x: hx,
                  z: hz,
                  strength: lastBurst ? 24 : 14,
                  dmg,
                  zone,
                  finisher: !0,
                  glancing: !lastBurst,
                  attacker: this.side,
                  guarded,
                });
              }
            }
            if (n.t >= 1.35) {
              n.phase = "end";
              n.t = 0;
              this.superArmor = !1;
            }
          } else {
            this.superArmor = !1;
            r.grip = 0.7;
            r.angDamp = 3;
            n.t >= 0.5 && (this.endSpecial(), this.go("drive"));
          }
        }
      } else {
        const o = t.Phys.Arena;
        if ("wind" === n.phase) {
          if (
            ((r.grip = 0.6),
            (r.angDamp = 0),
            (p.w += (26 * this.spinDir - p.w) * Math.min(1, 6 * i)),
            n.t >= 0.42)
          ) {
            const t = e.b.x,
              i = e.b.z;
            let r = t - p.x,
              h = i - p.z;
            const g = Math.hypot(r, h) || 1;
            ((r /= g), (h /= g));
            const d = -h,
              c = r;
            let l =
              Math.hypot(t + 3.5 * d, i + 3.5 * c) <
              Math.hypot(t - 3.5 * d, i - 3.5 * c)
                ? 1
                : -1;
            s.mag > 0.3 && (l = s.mx * d + s.mz * c > 0 ? 1 : -1);
            const m = o.clampIn(
                t + d * l * 3.5 - 1.5 * r,
                i + c * l * 3.5 - 1.5 * h,
                o.R - 1.6,
              ),
              f = [p.x, p.z],
              b = [
                (f[0] + m[0]) / 2 + d * l * 5,
                (f[1] + m[1]) / 2 + c * l * 5,
              ];
            (Object.assign(n, { phase: "rise", t: 0, S: f, A: m, C: b, s: l }),
              (p.air = !0),
              (p.vx = p.vz = 0),
              this.emit(a, "launch"));
          }
        } else if ("rise" === n.phase) {
          const t = Math.min(1, n.t / 0.7),
            s = 1 - (1 - t) * (1 - t),
            r = (t) =>
              (1 - s) * (1 - s) * n.S[t] +
              2 * (1 - s) * s * n.C[t] +
              s * s * n.A[t],
            h = r(0),
            o = r(1);
          ((n.vel = [(h - p.x) / i, (o - p.z) / i]),
            (p.x = h),
            (p.z = o),
            (p.y = 5.2 * Math.sin((t * Math.PI) / 2)),
            (p.w = 28 * this.spinDir),
            (p.a += p.w * i),
            t >= 1 &&
              ((n.phase = "aim"),
              (n.t = 0),
              (n.T = [e.b.x, e.b.z]),
              this.emit(a, "aim")));
        } else if ("aim" === n.phase) {
          if (
            ((p.y = 5.2 + 0.08 * Math.sin(12 * n.t)),
            (p.w = 30 * this.spinDir),
            (p.a += p.w * i),
            s.mag > 0.15)
          )
            ((n.T[0] += s.mx * s.mag * 12 * i),
              (n.T[1] += s.mz * s.mag * 12 * i));
          else {
            const t = e.b.x - n.T[0],
              s = e.b.z - n.T[1],
              a = Math.hypot(t, s);
            if (a > 0.01) {
              const e = Math.min(a, 6.5 * i);
              ((n.T[0] += (t / a) * e), (n.T[1] += (s / a) * e));
            }
          }
          const t = o.clampIn(n.T[0], n.T[1], o.R - 0.6);
          ((n.T[0] = t[0]),
            (n.T[1] = t[1]),
            (n.t >= 0.55 || (h && n.t > 0.12)) &&
              ((n.phase = "dive"), (n.t = 0), this.emit(a, "dive")));
        } else if ("dive" === n.phase) {
          const t = Math.min(1, n.t / 0.28),
            s = t * t;
          ((p.x = n.A[0] + (n.T[0] - n.A[0]) * s),
            (p.z = n.A[1] + (n.T[1] - n.A[1]) * s),
            (p.y = 5.2 * (1 - s)),
            (p.w = 30 * this.spinDir),
            (p.a += p.w * i),
            t >= 1 && this.meteorLand(e, a));
        }
      }
    }
    meteorLand(t, s) {
      const e = this.b,
        i = this.sp,
        a = this.def,
        r = i.T[0] - i.A[0],
        h = i.T[1] - i.A[1],
        p = Math.hypot(r, h) || 1,
        o = r / p,
        g = h / p;
      ((e.air = !1),
        (e.y = 0),
        (e.x = i.T[0]),
        (e.z = i.T[1]),
        (s.pairCd = 0.3));
      const d = Math.hypot(t.b.x - i.T[0], t.b.z - i.T[1]);
      this.endSpecial();
      const c = 1.2 + t.b.L / 2;
      if (d < c && t.alive && !t.b.air) {
        const i = t.b.x - o * t.b.r,
          r = t.b.z - g * t.b.r,
          h = t.b.zoneOf(i, r),
          p = "guard" === t.state && Math.abs(t.b.localAngle(i, r)) < 1.2;
        if (p && t.guardT <= 1.4 * t.def.guard.parryWindow)
          return (
            (t.special = Math.min(100, t.special + 30)),
            t.stats.parries++,
            (e.vx = 6 * -o),
            (e.vz = 6 * -g),
            this.stagger(1.4, s, !0),
            void this.emit(s, "parry", { x: i, z: r, by: t.side, finisher: !0 })
          );
        const d =
            ((28 * a.attack.front) / t.def.armor[h]) *
            t.vulnMul() *
            (p ? 0.4 : 1),
          c = 16 * a.mass * (p ? 0.55 : 1);
        ((t.b.vx += (o * c) / t.b.m),
          (t.b.vz += (g * c) / t.b.m),
          (t.b.w += 14 * (Math.random() - 0.5)),
          t.damagePart(n[h], d, s),
          (this.special = 0),
          (t.special = Math.min(100, t.special + 0.5 * d)),
          this.stats.landed++,
          this.stats.finishers++,
          (this.stats.dealt += d),
          (this.stats.topImpact = Math.max(this.stats.topImpact, 16)),
          (e.vx = 3 * -o),
          (e.vz = 3 * -g),
          this.go("recover"),
          t.alive &&
            ("down" === t.state
              ? t.flip(s)
              : ((t.stability -= p ? 25 : 75),
                t.stability <= 0
                  ? t.knockDown(s, Math.sign(o * t.b.fz - g * t.b.fx) || 1)
                  : t.stagger(1, s))),
          this.emit(s, "impact", {
            x: i,
            z: r,
            strength: 30,
            dmg: d,
            zone: h,
            finisher: !0,
            attacker: this.side,
            guarded: p,
          }));
      } else if (d < c + 1 && t.alive && !t.b.air) {
        let i = t.b.x - e.x,
          a = t.b.z - e.z;
        const r = Math.hypot(i, a) || 1;
        ((i /= r),
          (a /= r),
          (t.b.vx += (7 * i) / t.b.m),
          (t.b.vz += (7 * a) / t.b.m));
        const h = t.b.zoneOf(t.b.x - i, t.b.z - a),
          p = 8 / t.def.armor[h];
        (t.damagePart(n[h], p, s),
          (t.stability -= 20),
          t.alive && "guard" !== t.state && t.stagger(0.45, s),
          (this.stats.dealt += p),
          (e.vx = 4 * o),
          (e.vz = 4 * g),
          this.go("recover"),
          this.emit(s, "impact", {
            x: e.x + 1.2 * i,
            z: e.z + 1.2 * a,
            strength: 12,
            dmg: p,
            zone: h,
            finisher: !0,
            glancing: !0,
            attacker: this.side,
          }));
      } else
        ((e.vx = 7 * o),
          (e.vz = 7 * g),
          (this.stability -= 30),
          this.stagger(1.1, s, !0),
          this.emit(s, "whiff", { x: e.x, z: e.z }));
    }
    integrate(dt) {
      const s = this.b;
      if ("out" === this.state)
        return (
          (s.vy -= 25 * dt),
          (s.y += s.vy * dt),
          (s.x += s.vx * dt),
          (s.z += s.vz * dt),
          void (s.a += s.w * dt)
        );
      if (!s.air && t.Phys.Arena.slopeK > 0) {
        const r = Math.hypot(s.x, s.z);
        if (r > 0.35) {
          const pull = ((t.Phys.Arena.slopeK * r) / t.Phys.Arena.R) * dt;
          s.vx -= (s.x / r) * pull;
          s.vz -= (s.z / r) * pull;
        }
      }
      s.air ||
        ((s.x += s.vx * dt), (s.z += s.vz * dt), (s.a = e(s.a + s.w * dt)));
    }
    edges(s) {
      const e = this.b;
      "out" === this.state ||
        e.air ||
        (Math.hypot(e.x, e.z) > t.Phys.Arena.R + 0.1 &&
          (this.sp && this.endSpecial(),
          this.go("out"),
          (e.vy = 1.5),
          this.emit(s, "ringout")));
    }
    walls(s) {
      const e = this.b;
      if ("out" === this.state || e.air) return;
      const i = 1 / e.m;
      const pHit = t.Phys.pillarContact?.(e, i, 0.55, 0.25);
      if (pHit && pHit.vn > 1.5) {
        this.emit(s, "wall", { x: pHit.px, z: pHit.pz, strength: pHit.vn });
      }
      const r = t.Phys.wallContact(e, i, 0.45, 0.35);
      if (!r) return;
      this.wallT = 0;
      const h = r.vn;
      if (
        h > a.WALL_BREAK &&
        ("stagger" === this.state || "down" === this.state || this.hooked > 0)
      )
        return (
          this.sp && this.endSpecial(),
          (e.vy = 6),
          (e.vx -= 3 * r.nx),
          (e.vz -= 3 * r.nz),
          (e.x -= 0.5 * r.nx),
          (e.z -= 0.5 * r.nz),
          this.go("out"),
          void this.emit(s, "ringout", { overWall: !0 })
        );
      if (
        (h > 3 && this.emit(s, "wall", { x: r.px, z: r.pz, strength: h }),
        h > 7)
      ) {
        const t = e.zoneOf(r.px, r.pz);
        (this.damagePart(n[t], (0.8 * (h - 7)) / this.def.armor[t], s),
          (this.stability -= (3 * (h - 7)) / this.def.stability.resist),
          this.alive &&
            (this.sp &&
            "oxRampage" === this.sp.kind &&
            "charge" === this.sp.phase &&
            "front" === t &&
            h > 9.5
              ? (this.endSpecial(),
                this.emit(s, "wallslam"),
                this.stagger(1, s, !0))
              : this.stability <= 0 &&
                  "down" !== this.state &&
                  "rise" !== this.state
                ? this.knockDown(s, Math.sign(r.nx * e.fz - r.nz * e.fx) || 1)
                : h > 10 && this.stagger(0.3, s)));
      }
    }
  }),
    (t.exchange = function (s, e, i, r) {
      const h = s.b,
        n = e.b,
        p =
          "guard" === s.state && Math.abs(h.localAngle(i.px, i.pz)) < 1.2
            ? s.def.guard.brace
            : 1,
        d =
          "guard" === e.state && Math.abs(n.localAngle(i.px, i.pz)) < 1.2
            ? e.def.guard.brace
            : 1,
        c =
          (1 / h.m) *
          p *
          (s.superArmor ? 0.6 : 1) *
          ("down" === s.state ? 1.3 : 1),
        l =
          (1 / n.m) *
          d *
          (e.superArmor ? 0.6 : 1) *
          ("down" === e.state ? 1.3 : 1),
        m = (s.def.restitution + e.def.restitution) / 2,
        f = (s.def.friction + e.def.friction) / 2,
        b = t.Phys.resolve(h, n, i, c, l, m, f);
      r.telemetry.maxNormalImpulse = Math.max(
        r.telemetry.maxNormalImpulse,
        b.jn,
      );
      if (((s.contactT = 0), (e.contactT = 0), b.jn <= 0.05)) return;
      if (!(r.pairCd <= 0 || b.vn > 4)) return;
      r.pairCd = 0.12;
      const u = h.zoneOf(i.px, i.pz),
        x = n.zoneOf(i.px, i.pz),
        v = "spin" === s.state || "spin_lunge" === s.state ? 0.5 * b.surfA : 0,
        k = "spin" === e.state || "spin_lunge" === e.state ? 0.5 * b.surfB : 0,
        y = b.contribA + b.contribB + v + k + 0.6,
        z = b.jn * a.DMG_N + b.jt * a.DMG_T,
        w = o(s, e, u, x, (b.contribA + v) / y, z, b, i, 1),
        M = o(e, s, x, u, (b.contribB + k) / y, z, b, i, -1),
        T = g(w, r),
        A = g(M, r),
        S = Math.max(T, A);
      (b.vn > 1.5 || S > 1) &&
        r.events.push({
          type: "impact",
          x: i.px,
          z: i.pz,
          strength: b.vn,
          nx: i.nx,
          nz: i.nz,
          impulse: b.jn,
          glancing: b.jt > b.jn * 0.33,
          weapon: i.weapon,
          guarded: T >= A ? w.guarded : M.guarded,
          dmg: S,
          spin: v + k > 2,
          attacker: T >= A ? s.side : e.side,
          zone: T >= A ? x : u,
        });
    }),
    (t.PART_FOR_ZONE = n));
})(
  "undefined" != typeof window
    ? (window.GC = window.GC || {})
    : (globalThis.GC = globalThis.GC || {}),
);

