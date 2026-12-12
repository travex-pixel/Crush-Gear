!(function (t) {
  "use strict";
  const s = THREE,
    { wrap: a, clamp: h } = t.Phys;
  t.CamRig = class {
    constructor(t) {
      ((this.cam = t),
        (this.pos = new s.Vector3(0, 8, 24)),
        (this.look = new s.Vector3()),
        (this.fov = 55),
        (this.yaw = null),
        (this.shake = 0),
        (this.fovKick = 0),
        (this.cutNext = !0),
        (this.orbit = 0),
        (this.t = 0),
        (this.dp = new s.Vector3()),
        (this.dl = new s.Vector3()),
        (this.off = new s.Vector3()),
        (this.side = 1));
    }
    cut() {
      this.cutNext = !0;
    }
    kick(t, s) {
      const a = null == s ? 1 : s;
      ((this.shake = Math.min(1, this.shake + t * a)),
        (this.fovKick = Math.min(7, this.fovKick + 5 * t * Math.max(0.3, a))));
    }
    rateYaw(t, s, i, e) {
      if (null === this.yaw || this.cutNext) return void (this.yaw = t);
      const o = a(t - this.yaw);
      this.yaw += h(o * Math.min(1, e * s), -i * s, i * s);
    }
    update(t, s) {
      if (s.shot === "select" && window.GC.Cinema)
        return window.GC.Cinema.showroom(this, t);
      this.t += t;
      const i = this.dp,
        e = this.dl,
        o = !!s.portrait;
      let c = 55,
        n = 6,
        M = 9;
      switch (s.shot) {
        case "title": {
          const t = 0.06 * this.t + 0.9,
            s = o ? 23 : 21;
          (i.set(
            Math.sin(t) * s,
            (o ? 11 : 8.5) + 0.6 * Math.sin(0.2 * this.t),
            Math.cos(t) * s,
          ),
            e.set(0, o ? -2.2 : -0.6, 0),
            (c = o ? 64 : 50),
            (n = 2));
          break;
        }
        case "select": {
          const t = 0.4 * this.t,
            s = o ? 5.6 : 4.4;
          (i.set(Math.sin(t) * s, o ? 2.6 : 1.7, Math.cos(t) * s),
            o
              ? e.set(0, -1.25, 0)
              : e.set(1.35 * -Math.cos(t), 0.45, 1.35 * Math.sin(t)),
            (c = o ? 56 : 40),
            (n = 3));
          break;
        }
        case "intro": {
          const t = s.focus.b,
            a = Math.sin(t.a),
            h = Math.cos(t.a),
            M = Math.cos(t.a),
            x = -Math.sin(t.a),
            r = s.introT || 0,
            p = (o ? 4.6 : 3.4) - 0.7 * r;
          (i.set(t.x + a * p + 1.7 * M, 0.6 + 0.5 * r, t.z + h * p + 1.7 * x),
            e.set(t.x, 0.5, t.z),
            (c = o ? 54 : 40),
            (n = 4));
          break;
        }
        case "ko": {
          const a = s.focus.b;
          this.orbit += 0.4 * t;
          const h = 6.5,
            x = a.y < -1 ? a.y + 4 : 3;
          i.set(
            a.x + Math.sin(this.orbit) * h,
            Math.max(-5, x),
            a.z + Math.cos(this.orbit) * h,
          );
          {
            const t = Math.hypot(i.x, i.z);
            t > 20 && ((i.x *= 20 / t), (i.z *= 20 / t));
          }
          (e.set(a.x, a.y + 0.4, a.z), (c = o ? 62 : 46), (n = 2.5), (M = 5));
          break;
        }
        case "establish": {
          const t = s.u || 0,
            a = 2.2 + 0.9 * t,
            h = (o ? 24 : 21) - 3 * t;
          (i.set(Math.sin(a) * h, (o ? 12 : 9) - 2.5 * t, Math.cos(a) * h),
            e.set(0, o ? -1.5 : 0, 0),
            (c = o ? 64 : 52),
            (n = 2.5));
          break;
        }
        case "launchDetail": {
          const body = s.focus.b;
          const forwardX = Math.sin(body.a);
          const forwardZ = Math.cos(body.a);
          const push = Math.min(1, s.introT || 0) * 0.42;
          const front = (o ? 4.1 : 3.4) - push;
          const flank = o ? 3.1 : 2.55;
          i.set(
            body.x + forwardX * front + forwardZ * flank,
            body.y + (o ? 2.35 : 1.8),
            body.z + forwardZ * front - forwardX * flank,
          );
          e.set(body.x, body.y + 0.5, body.z);
          c = o ? 48 : 39;
          n = 8;
          M = 10;
          break;
        }
        case "throwcam": {
          const t = s.owner,
            a = t.station,
            h = t.H,
            x = Math.sin(a.yaw),
            r = Math.cos(a.yaw),
            p = Math.cos(a.yaw),
            y = -Math.sin(a.yaw);
          (i.set(
            a.x - 2.5 * x - 3.2 * p,
            a.y + 1.05 * h,
            a.z - 2.5 * r - 3.2 * y,
          ),
            e.copy(s.target),
            (c = o ? 66 : 54),
            (n = 3),
            (M = 7));
          break;
        }
        case "faceoff": {
          const t = s.u || 0,
            a = (o ? 15 : 10.5) - 2.5 * t;
          (i.set(
            o ? 12.2 - t : 0.6 - 0.6 * t,
            (o ? 7.4 : 1.4) + 0.3 * t,
            o ? 5.8 : a,
          ),
            e.set(0, 0.6, 0),
            (c = o ? 62 : 46),
            (n = 3));
          break;
        }
        case "results": {
          const t = s.focus.b,
            a = 0.22 * this.t,
            h = o ? 6.8 : 7.8;
          (i.set(t.x + Math.sin(a) * h, o ? 3 : 2.2, t.z + Math.cos(a) * h),
            o
              ? e.set(t.x, -1.7, t.z)
              : e.set(t.x - 3.4 * Math.cos(a), 0.5, t.z + 3.4 * Math.sin(a)),
            (c = o ? 58 : 42),
            (n = 3));
          break;
        }
        default: {
          const x = s.P.b,
            r = s.E.b,
            p = s.special,
            y = x.x - r.x,
            w = x.z - r.z,
            z = Math.hypot(y, w),
            l = z > 1 ? Math.atan2(y, w) : x.a + Math.PI;
          if (
            p &&
            p.sp &&
            "meteorDrop" === p.sp.kind &&
            "wind" !== p.sp.phase
          ) {
            const t = p.b,
              a = (p === s.P ? s.E : s.P).b,
              h = (t.x + a.x) / 2,
              r = (t.z + a.z) / 2;
            let y = -(a.z - t.z),
              w = a.x - t.x;
            const z = Math.hypot(y, w) || 1;
            ((y /= z),
              (w /= z),
              (this.pos.x - h) * y + (this.pos.z - r) * w < 0 &&
                ((y = -y), (w = -w)));
            const l = "aim" === p.sp.phase,
              k = (o ? 18 : 14) + (l ? 2.5 : 0);
            (i.set(h + y * k, l ? 8.5 : 6, r + w * k),
              e.set(h, l ? 2.4 : Math.max(0.8, 0.55 * t.y), r),
              (c = o ? 70 : 56),
              (n = 3.2),
              (M = 5),
              (this.yaw = Math.atan2(i.x - x.x, i.z - x.z)));
          } else if (
            p &&
            p.sp &&
            "oxRampage" === p.sp.kind &&
            "charge" === p.sp.phase
          ) {
            const t = p.b,
              s = Math.sin(t.a),
              a = Math.cos(t.a);
            (i.set(t.x - 6 * s + 1.4 * a, 2, t.z - 6 * a - 1.4 * s),
              e.set(t.x + 6 * s, 0.6, t.z + 6 * a),
              (c = o ? 72 : 62),
              (n = 5),
              (this.yaw = Math.atan2(i.x - x.x, i.z - x.z)));
          } else if ("broadcast" === s.mode) {
            const t = (x.x + r.x) / 2,
              s = (x.z + r.z) / 2;
            (i.set(
              0.8 * t,
              (o ? 11 : 8) + 0.22 * z,
              s + (o ? 17 : 12) + 0.42 * z,
            ),
              e.set(t, 0.3, s),
              (c = o ? 64 : 48),
              (n = 3));
          } else if ("gear" === s.mode) {
            const s = x.a + Math.PI;
            let p = s;
            const y = a(l - s);
            (Math.abs(x.w) > 6
              ? (p = l)
              : Math.abs(y) > 0.85 && (p = l - 0.85 * Math.sign(y)),
              this.rateYaw(p, t, 4.5, 7));
            const w = o ? 4.4 : 3.3,
              z = o ? 1.7 : 1.15;
            (i.set(
              x.x + Math.sin(this.yaw) * w,
              z + Math.max(0, x.y),
              x.z + Math.cos(this.yaw) * w,
            ),
              e.set(
                x.x - 6 * Math.sin(this.yaw) * 0.7 + 0.3 * (r.x - x.x),
                0.55,
                x.z - 6 * Math.cos(this.yaw) * 0.7 + 0.3 * (r.z - x.z),
              ),
              (c = (o ? 76 : 64) + 0.8 * h(x.speed - 7, 0, 8)),
              (n = 9),
              (M = 12));
          } else {
            this.rateYaw(l, t, 2.4, 3.5);
            const s = (o ? 7.4 : 5.2) + 0.24 * z,
              a = (o ? 3.4 : 2.2) + 0.11 * z;
            (i.set(
              x.x + Math.sin(this.yaw) * s,
              a + 0.5 * Math.max(0, x.y),
              x.z + Math.cos(this.yaw) * s,
            ),
              e.set(
                x.x + 0.42 * (r.x - x.x),
                0.7 + 0.3 * Math.max(0, r.y),
                x.z + 0.42 * (r.z - x.z),
              ),
              (c = (o ? 66 : 54) + 0.6 * h(x.speed - 7, 0, 8)),
              (n = 7));
          }
          const k = Math.hypot(i.x, i.z) / 20;
          (k > 1 && ((i.x /= k), (i.z /= k)), (i.y = Math.max(0.9, i.y)));
        }
      }
      this.cutNext
        ? (this.pos.copy(i),
          this.look.copy(e),
          (this.fov = c),
          (this.cutNext = !1))
        : (this.pos.lerp(i, 1 - Math.exp(-n * t)),
          this.look.lerp(e, 1 - Math.exp(-M * t)),
          (this.fov += (c - this.fov) * (1 - Math.exp(-4 * t))));
      const x =
        this.shake *
        this.shake *
        0.28 *
        (null == s.shakeScale ? 1 : s.shakeScale);
      (this.off.set(
        (Math.random() - 0.5) * x,
        (Math.random() - 0.5) * x,
        (Math.random() - 0.5) * x,
      ),
        (this.shake *= Math.exp(-7 * t)),
        (this.fovKick *= Math.exp(-6 * t)),
        this.cam.position.copy(this.pos).add(this.off),
        this.cam.lookAt(this.look),
        (this.cam.fov = this.fov - this.fovKick),
        this.cam.updateProjectionMatrix());
    }
  };
})((window.GC = window.GC || {}));

