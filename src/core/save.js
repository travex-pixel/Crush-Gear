!(function (s) {
  "use strict";
  const e = "gearClashTurbo.v2",
    t = {
      camera: ["chase", "gear", "broadcast"],
      steer: ["assist", "manual"],
      shake: ["full", "reduced", "off"],
      quality: ["auto", "high", "low"],
      haptics: ["on", "off"],
    };
  const o = [
      "matches",
      "parries",
      "finishers",
      "ringoutRounds",
      "crushRounds",
      "flipRounds",
      "winsPro",
      "winsChampion",
      "winsMeteor",
      "winsOx",
      "winsMirage",
      "winsVortex",
      "cupsWon",
    ],
    i = (s, e) =>
      "number" == typeof s && isFinite(s) ? Math.max(0, Math.min(1, s)) : e,
    a = (s, e) => (Number.isInteger(s) && s >= 0 && s < 1e7 ? s : e);
  function r(e) {
    const r = {
      v: 2,
      settings: {
        camera: "chase",
        steer: "assist",
        shake: "full",
        quality: "auto",
        haptics: "on",
        master: 0.8,
        music: 0.5,
        sfx: 0.9,
      },
      record: { wins: 0, losses: 0, streak: 0, best: 0, by: {} },
      last: { machine: "meteor", diff: "pro", arena: "tokyo" },
      coach: {},
      career: {
        matches: 0,
        parries: 0,
        finishers: 0,
        ringoutRounds: 0,
        crushRounds: 0,
        flipRounds: 0,
        winsPro: 0,
        winsChampion: 0,
        winsMeteor: 0,
        winsOx: 0,
        winsMirage: 0,
        winsVortex: 0,
        cupsWon: 0,
      },
      builds: {},
    };
    (e && "object" == typeof e) || (e = {});
    const c = e.settings || {};
    for (const s in t) t[s].includes(c[s]) && (r.settings[s] = c[s]);
    for (const s of ["master", "music", "sfx"])
      r.settings[s] = i(c[s], r.settings[s]);
    const u = e.record || {};
    for (const s of ["wins", "losses", "streak", "best"])
      r.record[s] = a(u[s], 0);
    if (u.by && "object" == typeof u.by)
      for (const e in u.by) {
        if (!s.MACHINES[e]) continue;
        const t = u.by[e] || {};
        r.record.by[e] = { wins: a(t.wins, 0), losses: a(t.losses, 0) };
      }
    const l = e.last || {};
    if (
      (s.MACHINES[l.machine] && (r.last.machine = l.machine),
      s.DIFFICULTY[l.diff] && (r.last.diff = l.diff),
      s.ARENAS?.[l.arena] && (r.last.arena = l.arena),
      e.coach && "object" == typeof e.coach)
    )
      for (const s in e.coach) !0 === e.coach[s] && (r.coach[s] = !0);
    if (e.coach && e.coach.used && "object" == typeof e.coach.used) {
      r.coach.used = {};
      for (const s of ["strike", "guard", "special"]) {
        const t = e.coach.used[s];
        "number" == typeof t &&
          t >= 0 &&
          t < 1e6 &&
          (r.coach.used[s] = Math.floor(t));
      }
    }
    const d = e.career || {};
    for (const s of o) r.career[s] = a(d[s], 0);
    const h = new Set(s.unlockedBy ? s.unlockedBy(n(r)) : []),
      f = e.builds || {};
    for (const e in s.MACHINES) {
      const t = f[e] || {},
        o = {
          active:
            Number.isInteger(t.active) && t.active >= 0 && t.active < 3
              ? t.active
              : 0,
          slots: [],
        };
      for (let e = 0; e < 3; e++) {
        const i = (Array.isArray(t.slots) && t.slots[e]) || {},
          a = s.stockBuild ? s.stockBuild() : {};
        for (const e in a) {
          const t = s.PARTS && s.PARTS[i[e]];
          t && t.slot === e && h.has(t.id) && (a[e] = t.id);
        }
        o.slots.push(a);
      }
      r.builds[e] = o;
    }
    return r;
  }
  function n(s) {
    return Object.assign({}, s.career, {
      wins: s.record.wins,
      bestStreak: s.record.best,
    });
  }
  const c = {
    data: {
      v: 2,
      settings: {
        camera: "chase",
        steer: "assist",
        shake: "full",
        quality: "auto",
        master: 0.8,
        music: 0.5,
        sfx: 0.9,
      },
      record: { wins: 0, losses: 0, streak: 0, best: 0, by: {} },
      last: { machine: "meteor", diff: "pro" },
      coach: {},
      career: {
        matches: 0,
        parries: 0,
        finishers: 0,
        ringoutRounds: 0,
        crushRounds: 0,
        flipRounds: 0,
        winsPro: 0,
        winsChampion: 0,
        winsMeteor: 0,
        winsOx: 0,
      },
      builds: {},
    },
    storageOk: !0,
    recovered: !1,
    load() {
      try {
        const s = localStorage.getItem(e);
        if (s) {
          const e = JSON.parse(s);
          this.data = r(e);
        } else this.data = r(null);
      } catch (s) {
        ((this.data = r(null)), (this.recovered = !0));
      }
      return this.data;
    },
    write() {
      try {
        (localStorage.setItem(e, JSON.stringify(this.data)),
          (this.storageOk = !0));
      } catch (s) {
        this.storageOk = !1;
      }
    },
    reset() {
      ((this.data = r(null)), this.write());
    },
    career() {
      return n(this.data);
    },
    build(e) {
      const t = this.data.builds[e];
      return t ? t.slots[t.active] : s.stockBuild();
    },
    sanitize: r,
    defaults: function () {
      return {
        v: 2,
        settings: {
          camera: "chase",
          steer: "assist",
          shake: "full",
          quality: "auto",
          master: 0.8,
          music: 0.5,
          sfx: 0.9,
        },
        record: { wins: 0, losses: 0, streak: 0, best: 0, by: {} },
        last: { machine: "meteor", diff: "pro" },
        coach: {},
        career: {
          matches: 0,
          parries: 0,
          finishers: 0,
          ringoutRounds: 0,
          crushRounds: 0,
          flipRounds: 0,
          winsPro: 0,
          winsChampion: 0,
          winsMeteor: 0,
          winsOx: 0,
        },
        builds: {},
      };
    },
  };
  ((s.Save = c), (s.defFor = (e) => s.applyBuild(s.MACHINES[e], c.build(e))));
})(
  "undefined" != typeof window
    ? (window.GC = window.GC || {})
    : (globalThis.GC = globalThis.GC || {}),
);

