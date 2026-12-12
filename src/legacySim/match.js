!(function (t) {
  "use strict";
  const i = t.CONST;
  class s {
    constructor(i, s) {
      ((this.f = [new t.Fighter(i, 0), new t.Fighter(s, 1)]),
        (this.events = []),
        (this.pairCd = 0),
        (this.time = 0),
        (this.fighting = !1));
      this.resetTelemetry();
    }
    resetTelemetry() {
      this.bindTime = 0;
      this.bindRecovery = 0;
      this.telemetry = { contacts: 0, weaponLocks: 0, maxNormalImpulse: 0 };
    }
    resetRound() {
      this.resetTelemetry();
      (this.f.forEach((t) => t.reset()),
        (this.events.length = 0),
        (this.pairCd = 0),
        (this.time = 0));
    }
    weaponBind(dt, contact) {
      const [a, b] = this.f;
      this.bindRecovery = Math.max(0, this.bindRecovery - dt);
      const noseToNose =
        contact &&
        contact.weapon &&
        a.alive &&
        b.alive &&
        a.b.fx * b.b.fx + a.b.fz * b.b.fz < -0.68 &&
        a.throttle + b.throttle > 0.55 &&
        !a.sp &&
        !b.sp &&
        a.b.speed + b.b.speed < 9;
      const previous = this.bindTime;
      this.bindTime =
        noseToNose && this.bindRecovery === 0
          ? this.bindTime + dt
          : Math.max(0, this.bindTime - 1.8 * dt);
      a.motorLoad = b.motorLoad = Math.min(1, this.bindTime / 0.4);
      if (previous < 0.12 && this.bindTime >= 0.12) {
        this.telemetry.weaponLocks++;
        this.events.push({ type: "lock", x: contact.px, z: contact.pz });
      }
      if (this.bindTime >= 0.56 && contact) {
        // Under sustained compression the lighter front slips off to one side.
        // The sign follows the lateral offset; spin direction resolves a dead centre lock.
        const sign =
          Math.sign(contact.nx * a.b.fz - contact.nz * a.b.fx) || a.spinDir;
        const impulse = 2.3 * sign;
        a.b.vx += (contact.nz * impulse) / a.b.m;
        a.b.vz -= (contact.nx * impulse) / a.b.m;
        b.b.vx -= (contact.nz * impulse) / b.b.m;
        b.b.vz += (contact.nx * impulse) / b.b.m;
        a.b.w += (sign * 2) / a.b.m;
        b.b.w -= (sign * 2) / b.b.m;
        this.bindTime = 0;
        this.bindRecovery = 0.8;
        this.events.push({
          type: "lock_release",
          x: contact.px,
          z: contact.pz,
        });
      }
    }
    step(i, s, n) {
      const [e, h] = this.f;
      let contact = null;
      if (
        ((this.time += i),
        (this.pairCd -= i),
        e.control(s, h, i, this),
        h.control(n, e, i, this),
        e.integrate(i),
        h.integrate(i),
        !e.b.air && !h.b.air && "out" !== e.state && "out" !== h.state)
      ) {
        contact = t.Phys.gearContact(e.b, h.b);
        if (contact) {
          this.telemetry.contacts++;
          t.exchange(e, h, contact, this);
          t.Phys.separateBodies(e.b, h.b);
        }
      }
      this.weaponBind(i, contact);
      e.walls(this);
      h.walls(this);
      if (
        !e.b.air &&
        !h.b.air &&
        e.alive &&
        h.alive &&
        (e.wallT === 0 || h.wallT === 0)
      ) {
        // A barrier contact can move a pinned chassis back into its attacker.
        // Resolve that coupled constraint without issuing extra impact events.
        for (let pass = 0; pass < 5; pass++) {
          const overlap = t.Phys.gearContact(e.b, h.b);
          if (!overlap || overlap.pen < 0.03) break;
          t.Phys.separateBodies(e.b, h.b);
          t.Phys.projectWall(e.b);
          t.Phys.projectWall(h.b);
          t.Phys.projectPillars?.(e.b);
          t.Phys.projectPillars?.(h.b);
        }
      }
      e.edges(this);
      h.edges(this);
      for (const t of this.f) {
        const i = t.b;
        (isFinite(i.x) && isFinite(i.z) && isFinite(i.vx) && isFinite(i.w)) ||
          ((i.vx = i.vz = i.w = 0),
          (i.x = t.side ? 5 : -5),
          (i.z = 0),
          this.events.push({ type: "nan", who: t.side }));
      }
    }
  }
  ((t.World = s),
    (t.Match = class {
      constructor(t, n) {
        ((this.world = new s(t, n)),
          (this.round = 1),
          (this.wins = [0, 0]),
          (this.timeLeft = i.ROUND_TIME),
          (this.over = !1),
          (this.roundResult = null),
          (this.history = []));
      }
      get f() {
        return this.world.f;
      }
      startRound() {
        (this.world.resetRound(),
          (this.timeLeft = i.ROUND_TIME),
          (this.roundResult = null),
          (this.world.fighting = !0));
      }
      check(t) {
        if (this.roundResult) return this.roundResult;
        this.timeLeft -= t;
        const [i, s] = this.f,
          n = this.f.filter((t) => !t.alive);
        if (n.length) {
          if (2 === n.length) return this.finish(null, "double");
          const t = n[0],
            i =
              "out" === t.state
                ? "ringout"
                : "crushed" === t.state
                  ? "crush"
                  : "flip";
          return this.finish(1 - t.side, i, { part: t.brokenPart });
        }
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          const t = this.f.filter((t) => t.wallT < 0.3 && t.contactT < 0.3);
          if (1 === t.length) return this.finish(1 - t[0].side, "pinned");
          const n = i.integrityAvg,
            e = s.integrityAvg;
          return Math.abs(n - e) < 0.005
            ? this.finish(null, "draw")
            : this.finish(n > e ? 0 : 1, "decision");
        }
        return null;
      }
      finish(t, s, n) {
        return (
          (this.world.fighting = !1),
          null !== t && this.wins[t]++,
          (this.roundResult = Object.assign(
            { winner: t, reason: s, round: this.round },
            n || {},
          )),
          this.history.push(this.roundResult),
          (this.wins[0] >= i.ROUNDS_TO_WIN ||
            this.wins[1] >= i.ROUNDS_TO_WIN) &&
            (this.over = !0),
          this.roundResult
        );
      }
      nextRound() {
        (this.roundResult && null !== this.roundResult.winner && this.round++,
          this.startRound());
      }
      get matchWinner() {
        return this.wins[0] >= i.ROUNDS_TO_WIN
          ? 0
          : this.wins[1] >= i.ROUNDS_TO_WIN
            ? 1
            : null;
      }
    }));
})(
  "undefined" != typeof window
    ? (window.GC = window.GC || {})
    : (globalThis.GC = globalThis.GC || {}),
);

