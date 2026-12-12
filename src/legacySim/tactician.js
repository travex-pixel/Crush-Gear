// Owners call tactics. The motor controller alone produces simulation inputs.
// Both CPU and player-owned machines obey the same cooldown and motion limits.
(function (game) {
  "use strict";
  const openings = new Set([
    "down",
    "recover",
    "strike_rec",
    "spin_rec",
    "stagger",
    "rise",
    "dodge_rec",
  ]);
  const clamp = game.Phys.clamp;
  const arena = game.Phys.Arena;

  class Tactician {
    constructor(fighter, opponent, difficulty = "pro", options = {}) {
      this.fighter = fighter;
      this.opponent = opponent;
      this.level = game.DIFFICULTY[difficulty] || game.DIFFICULTY.pro;
      this.auto = !!options.auto;
      this.heavy = fighter.def.mass >= 1.35;
      this.input = {
        mx: 0,
        mz: 0,
        mag: 0,
        strike: false,
        guard: false,
        special: false,
        evade: false,
        tactical: true,
      };
      this.reset();
    }
    reset() {
      this.clock = 0;
      this.stance = this.heavy ? "counter" : "attack";
      this.action = "Launch";
      this.feedback = "";
      this.evadePending = false;
      this.signaturePending = false;
      this.nextRead = 0;
      this.nextCommit = 0.2;
      this.guardUntil = 0;
      this.peelUntil = 0;
      this.evadeUntil = 0;
      this.contactTime = 0;
      this.cpuReview = 0;
      this.orbit = Math.random() < 0.5 ? -1 : 1;
      // The line each pilot chooses at launch varies inside a safe approach cone.
      this.line = 0.45 + Math.random() * 1.55;
    }
    get evadeReady() {
      const f = this.fighter;
      return (
        f.alive &&
        ["drive", "guard"].includes(f.state) &&
        f.cd.dodge <= 0 &&
        this.clock >= this.evadeUntil &&
        f.energy >= f.def.cost.dodge &&
        !this.evadePending
      );
    }
    get signatureReady() {
      return (
        this.fighter.alive &&
        this.fighter.special >= 100 &&
        !this.signaturePending
      );
    }
    command(command) {
      const f = this.fighter;
      if (!f.alive) return false;
      if (command === "attack" || command === "counter") {
        this.stance = command;
        this.feedback = command === "attack" ? "Attack line" : "Counter stance";
        if (command === "counter" && this.clock >= this.nextRead) {
          const distance = Math.hypot(
            f.b.x - this.opponent.b.x,
            f.b.z - this.opponent.b.z,
          );
          if (distance < 5.8) {
            this.guardUntil = this.clock + 0.38;
            this.nextRead = this.clock + 0.92;
          }
        }
        return true;
      }
      if (command === "evade") {
        if (!this.evadeReady) {
          this.feedback =
            f.energy < f.def.cost.dodge ? "Low energy" : "Recovering";
          return false;
        }
        this.evadePending = true;
        this.feedback = "Break contact";
        return true;
      }
      if (command === "signature") {
        if (!this.signatureReady) {
          this.feedback = this.signaturePending ? "Lining up" : "Charging";
          return false;
        }
        this.signaturePending = true;
        this.feedback = "Signature armed";
        return true;
      }
      return false;
    }
    steer(dx, dz, throttle) {
      let lx = dx,
        lz = dz;
      const len = Math.hypot(lx, lz) || 1;
      lx /= len;
      lz /= len;
      if (arena.pillars && arena.pillars.length && throttle > 0.05) {
        const b = this.fighter.b;
        for (const p of arena.pillars) {
          const rx = p.x - b.x,
            rz = p.z - b.z;
          const dist = Math.hypot(rx, rz);
          const safe = p.r + 2.35;
          if (dist < safe && dist > 1e-4) {
            const dot = (rx / dist) * lx + (rz / dist) * lz;
            if (dot > -0.1) {
              const tx = -rz / dist,
                tz = rx / dist;
              const side = tx * lx + tz * lz >= 0 ? 1 : -1;
              const w = ((safe - dist) / safe) * 1.85;
              lx += (tx * side * 0.9 - (rx / dist) * 0.55) * w;
              lz += (tz * side * 0.9 - (rz / dist) * 0.55) * w;
            }
          }
        }
        const nlen = Math.hypot(lx, lz) || 1;
        lx /= nlen;
        lz /= nlen;
      }
      this.input.mx = lx;
      this.input.mz = lz;
      this.input.mag = clamp(throttle, 0, 1);
    }
    escape(dx, dz) {
      const b = this.fighter.b;
      // Pick the tangent whose endpoint is further from the nearest open gate.
      const length = Math.hypot(dx, dz) || 1;
      const tx = -dz / length,
        tz = dx / length;
      const score = (sign) => {
        const x = b.x + sign * tx * 3,
          z = b.z + sign * tz * 3;
        return arena.dangerDist(x, z) - Math.max(0, Math.hypot(x, z) - 8) * 2;
      };
      const side = score(1) > score(-1) ? 1 : -1;
      const recovery = Math.hypot(b.x, b.z) > 7 ? 0.17 : 0.04;
      this.steer(tx * side - b.x * recovery, tz * side - b.z * recovery, 1);
    }
    think(dt) {
      this.clock += dt;
      const now = this.clock,
        f = this.fighter,
        o = this.opponent;
      const b = f.b,
        enemy = o.b,
        input = this.input;
      const dx = enemy.x - b.x,
        dz = enemy.z - b.z;
      const distance = Math.hypot(dx, dz) || 0.001;
      const nx = dx / distance,
        nz = dz / distance;
      const facing = nx * b.fx + nz * b.fz;
      const closing = nx * (b.vx - enemy.vx) + nz * (b.vz - enemy.vz);
      input.guard = input.strike = input.special = input.evade = false;
      this.steer(dx, dz, 0);
      if (!f.alive || !o.alive) return input;

      if (f.sp) {
        this.action = f.def.finisher.name;
        const target = f.sp.T;
        if (f.sp.phase === "aim" && target) {
          const x = enemy.x + enemy.vx * 0.17 - target[0];
          const z = enemy.z + enemy.vz * 0.17 - target[1];
          this.steer(x, z, Math.min(1, Math.hypot(x, z) / 1.6));
          input.strike = f.sp.t > 0.21 && Math.hypot(x, z) < 1.25;
        } else this.steer(dx + enemy.vx * 0.16, dz + enemy.vz * 0.16, 1);
        return input;
      }

      const vulnerable = openings.has(o.state) || o.sp?.phase === "end";
      const gate = arena.dangerDist(b.x + b.vx * 0.23, b.z + b.vz * 0.23);
      const imminent = closing > 1.5 && distance < 2 + closing * 0.32;
      if (this.auto && now >= this.cpuReview) {
        this.cpuReview = now + this.level.decide + Math.random() * 0.18;
        const anticipation = Math.random() >= this.level.mistake;
        if (
          o.sp &&
          anticipation &&
          distance < 6 &&
          this.evadeReady &&
          Math.random() < this.level.dodge
        )
          this.command("evade");
        this.stance =
          !vulnerable &&
          ((this.heavy && distance < 6) ||
            f.energy < 30 ||
            (imminent && anticipation))
            ? "counter"
            : "attack";
        if (
          this.signatureReady &&
          !o.sp &&
          distance < (this.heavy ? 8.5 : 12) &&
          (vulnerable || facing > 0.65)
        )
          this.command("signature");
      }
      if (this.evadePending || now < this.peelUntil) {
        this.escape(dx, dz);
        if (this.evadePending) {
          input.evade = true;
          this.evadeUntil = now + 2.15;
          this.peelUntil = now + 0.58;
          this.evadePending = false;
        }
        this.action = input.evade ? "Evade" : "Reposition";
        return input;
      }
      if (this.signaturePending) {
        this.steer(
          dx + enemy.vx * 0.15,
          dz + enemy.vz * 0.15,
          distance > 5 ? 0.92 : 0.22,
        );
        this.action = "Align signature";
        if (
          f.state === "drive" &&
          (this.heavy ? distance < 10 && facing > 0.81 : distance < 14)
        ) {
          input.special = true;
          this.signaturePending = false;
        }
        return input;
      }
      if (gate < 2.5 && Math.hypot(b.x, b.z) > 7 && !b.air) {
        this.action = "Recover centre";
        this.steer(-b.x + nx, -b.z + nz, 1);
        return input;
      }

      this.contactTime =
        distance < 2.8 && f.contactT < 0.12
          ? this.contactTime + dt
          : Math.max(0, this.contactTime - dt * 2);
      if (this.contactTime > (this.heavy ? 1.05 : 0.55)) {
        this.orbit *= -1;
        this.contactTime = 0;
        this.peelUntil = now + (this.heavy ? 0.64 : 0.92);
      }

      const counter = this.stance === "counter";
      const striking =
        this.action === "Riposte" || this.action === "Weapon rush";
      const reach = this.heavy ? 4.6 : 5.6;
      const reserve = counter ? 0.34 : 0.22;
      const hasOpening =
        vulnerable ||
        !counter ||
        // The extended horns meet before the chassis. Capitalise on an exposed
        // flank or stalled weapon lock at actual engagement distance.
        (!o.attacking &&
          this.heavy &&
          distance < 4.3 &&
          (enemy.fx * nx + enemy.fz * nz > -0.65 || closing < 1));
      if (
        counter &&
        !vulnerable &&
        imminent &&
        now >= this.nextRead &&
        f.energy > 18 &&
        facing > 0.65
      ) {
        this.guardUntil = now + 0.34;
        this.nextRead = now + 0.7 + this.level.react;
      }
      const guard = counter && now < this.guardUntil;
      if (guard) {
        this.action = "Brace";
        this.steer(dx, dz, 0.12);
        input.guard = true;
      } else if (
        hasOpening &&
        now >= this.nextCommit &&
        f.state === "drive" &&
        f.cd.strike <= 0 &&
        f.energy > f.def.energy.max * reserve &&
        facing > 0.88 &&
        distance < reach
      ) {
        this.steer(dx + enemy.vx * 0.1, dz + enemy.vz * 0.1, 1);
        input.strike = true;
        this.nextCommit = now + (counter ? 1.05 : this.heavy ? 1.35 : 1.12);
        this.action = counter ? "Riposte" : "Weapon rush";
      } else if (striking && f.attacking) {
        this.steer(dx, dz, 1);
      } else {
        let lateral = 0,
          thrust = 1;
        if (counter && distance < 5.8 && !vulnerable) {
          this.action = "Hold centre";
          // Turning needs a little motor speed even while holding a defensive line.
          thrust = distance < 3.5 ? 0.14 : this.heavy ? 0.48 : 0.36;
          lateral = this.heavy ? 0.1 : this.orbit * 0.28;
        } else {
          this.action = vulnerable
            ? "Punish"
            : this.heavy
              ? "Drive through"
              : "Flank";
          lateral = vulnerable
            ? 0
            : this.orbit *
              Math.min(
                this.heavy ? 0.15 : 0.52,
                Math.max(0, distance - reach + 1) * 0.12,
              ) *
              this.line;
        }
        this.steer(
          nx + enemy.vx * 0.018 - nz * lateral,
          nz + enemy.vz * 0.018 + nx * lateral,
          thrust,
        );
      }
      return input;
    }
  }
  game.Tactician = Tactician;
})(globalThis.GC);

