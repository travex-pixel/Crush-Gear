!(function (e) {
  "use strict";
  ((e.SLOTS = [
    { id: "wheels", name: "Wheels" },
    { id: "front", name: "Front weapon" },
    { id: "guards", name: "Side guards" },
    { id: "rear", name: "Rear stabiliser" },
    { id: "module", name: "Special module" },
    { id: "chassis", name: "Chassis" },
  ]),
    (e.RARITY = {
      common: { name: "Common", color: "#A9B3C6" },
      uncommon: { name: "Uncommon", color: "#5FD38A" },
      rare: { name: "Rare", color: "#4FB3FF" },
      legendary: { name: "Legendary", color: "#FFC531" },
    }));
  const s = [
    {
      id: "wheels_stock",
      slot: "wheels",
      name: "Factory tyres",
      rarity: "common",
      mods: [],
      vis: {},
      unlock: null,
    },
    {
      id: "wheels_rally",
      slot: "wheels",
      name: "Soft compound rollers",
      rarity: "common",
      mods: [
        ["gripLimit", "mul", 1.16],
        ["turnRate", "mul", 1.04],
        ["maxSpeed", "mul", 0.93],
      ],
      vis: { wheelScale: 1.035, rim: 0xb39763 },
      unlock: null,
    },
    {
      id: "wheels_slick",
      slot: "wheels",
      name: "Slick racers",
      rarity: "uncommon",
      mods: [
        ["maxSpeed", "mul", 1.08],
        ["accel", "mul", 1.06],
        ["gripLimit", "mul", 0.82],
      ],
      vis: { wheelScale: 0.95, rim: 15265010 },
      unlock: { stat: "matches", n: 1, text: "Finish a match" },
    },
    {
      id: "wheels_bigbore",
      slot: "wheels",
      name: "Big-bore wheels",
      rarity: "uncommon",
      mods: [
        ["stability.max", "mul", 1.15],
        ["mass", "mul", 1.05],
        ["turnRate", "mul", 0.9],
      ],
      vis: { wheelScale: 1.14 },
      unlock: { stat: "wins", n: 3, text: "Win 3 matches" },
    },
    {
      id: "wheels_spike",
      slot: "wheels",
      name: "Spiked grip",
      rarity: "rare",
      mods: [
        ["gripLimit", "mul", 1.25],
        ["turnRate", "mul", 1.08],
        ["maxSpeed", "mul", 0.92],
      ],
      vis: { wheelScale: 1.05, studs: !0 },
      unlock: { stat: "ringoutRounds", n: 2, text: "Win 2 rounds by ring-out" },
    },
    {
      id: "front_stock",
      slot: "front",
      name: "Factory weapon",
      rarity: "common",
      mods: [],
      vis: {},
      unlock: null,
    },
    {
      id: "front_sprint",
      slot: "front",
      name: "Long-reach mount",
      rarity: "common",
      mods: [
        ["attack.front", "mul", 1.07],
        ["parts.weapon", "mul", 0.88],
        ["turnRate", "mul", 0.97],
      ],
      vis: { frontScale: 1.12 },
      unlock: null,
    },
    {
      id: "front_bumper",
      slot: "front",
      name: "Bumper plate",
      rarity: "uncommon",
      mods: [
        ["armor.front", "mul", 1.2],
        ["parts.weapon", "add", 25],
        ["attack.front", "mul", 0.9],
      ],
      vis: { frontScale: 0.92, bumper: !0 },
      unlock: { stat: "parries", n: 3, text: "Parry 3 hits" },
    },
    {
      id: "front_breaker",
      slot: "front",
      name: "Breaker blade",
      rarity: "rare",
      mods: [
        ["attack.front", "mul", 1.15],
        ["attack.strikeMul", "add", 0.1],
        ["armor.side", "mul", 0.9],
      ],
      vis: { frontScale: 1.18, blade: !0 },
      unlock: { stat: "finishers", n: 3, text: "Land 3 finishers" },
    },
    {
      id: "guards_stock",
      slot: "guards",
      name: "Factory guards",
      rarity: "common",
      mods: [],
      vis: {},
      unlock: null,
    },
    {
      id: "guards_heavy",
      slot: "guards",
      name: "Heavy side armour",
      rarity: "uncommon",
      mods: [
        ["armor.side", "mul", 1.25],
        ["parts.wheels", "add", 20],
        ["mass", "mul", 1.1],
        ["turnRate", "mul", 0.92],
      ],
      vis: { plates: !0 },
      unlock: {
        stat: "crushRounds",
        n: 1,
        text: "Win a round by crushing a part",
      },
    },
    {
      id: "guards_skirt",
      slot: "guards",
      name: "Skirt fins",
      rarity: "rare",
      mods: [
        ["dodge.speed", "mul", 1.2],
        ["cost.dodge", "add", -4],
        ["armor.side", "mul", 0.9],
      ],
      vis: { fins: !0 },
      unlock: {
        stat: "winsPro",
        n: 1,
        text: "Win a match against a Pro or better",
      },
    },
    {
      id: "rear_stock",
      slot: "rear",
      name: "Factory stabiliser",
      rarity: "common",
      mods: [],
      vis: {},
      unlock: null,
    },
    {
      id: "rear_gyro",
      slot: "rear",
      name: "Gyro stabiliser",
      rarity: "rare",
      mods: [
        ["stability.max", "mul", 1.2],
        ["stability.regen", "mul", 1.15],
        ["spin.max", "mul", 0.9],
      ],
      vis: { gyro: !0 },
      unlock: {
        stat: "flipRounds",
        n: 1,
        text: "Win a round by flipping the rival",
      },
    },
    {
      id: "rear_turbo",
      slot: "rear",
      name: "Turbo wing",
      rarity: "rare",
      mods: [
        ["spin.max", "mul", 1.15],
        ["spin.build", "mul", 0.85],
        ["spin.stabilityLoss", "mul", 1.15],
      ],
      vis: { wing: !0 },
      unlock: { stat: "wins", n: 5, text: "Win 5 matches" },
    },
    {
      id: "module_stock",
      slot: "module",
      name: "Factory cell",
      rarity: "common",
      mods: [],
      vis: {},
      unlock: null,
    },
    {
      id: "module_endurance",
      slot: "module",
      name: "Endurance cell",
      rarity: "uncommon",
      mods: [
        ["energy.max", "add", 20],
        ["energy.regen", "mul", 1.1],
        ["specialRate", "mul", 0.85],
      ],
      vis: { glow: 5628042 },
      unlock: { stat: "wins", n: 1, text: "Win a match" },
    },
    {
      id: "module_overcharge",
      slot: "module",
      name: "Overcharge cell",
      rarity: "rare",
      mods: [
        ["specialRate", "mul", 1.25],
        ["energy.max", "add", -15],
      ],
      vis: { glow: 16762161 },
      unlock: { stat: "finishers", n: 6, text: "Land 6 finishers" },
    },
    {
      id: "module_storm",
      slot: "module",
      name: "Stormheart core",
      rarity: "legendary",
      mods: [
        ["energy.regen", "mul", 1.2],
        ["specialRate", "mul", 1.15],
        ["parts.cover", "add", -20],
      ],
      vis: { glow: 11696127 },
      unlock: {
        stat: "winsChampion",
        n: 1,
        text: "Win a match against a Champion",
      },
    },
    {
      id: "chassis_stock",
      slot: "chassis",
      name: "Factory frame",
      rarity: "common",
      mods: [],
      vis: {},
      unlock: null,
    },
    {
      id: "chassis_feather",
      slot: "chassis",
      name: "Featherweight frame",
      rarity: "uncommon",
      mods: [
        ["mass", "mul", 0.9],
        ["accel", "mul", 1.12],
        ["maxSpeed", "mul", 1.05],
        ["turnRate", "mul", 1.06],
        ["parts.weapon", "mul", 0.94],
        ["parts.cover", "mul", 0.94],
        ["parts.wheels", "mul", 0.94],
        ["stability.resist", "mul", 0.94],
        ["body.circleR", "mul", 0.97],
      ],
      vis: { scale: 0.97 },
      unlock: {
        stat: "winsMeteor",
        n: 1,
        text: "Win a match with Garuda Eagle",
      },
    },
    {
      id: "chassis_reinforced",
      slot: "chassis",
      name: "Reinforced frame",
      rarity: "uncommon",
      mods: [
        ["mass", "mul", 1.15],
        ["parts.weapon", "mul", 1.12],
        ["parts.cover", "mul", 1.12],
        ["parts.wheels", "mul", 1.12],
        ["accel", "mul", 0.9],
        ["maxSpeed", "mul", 0.95],
        ["body.circleR", "mul", 1.03],
      ],
      vis: { scale: 1.03 },
      unlock: { stat: "winsOx", n: 1, text: "Win a match with Raijin Ox" },
    },
    {
      id: "chassis_titan",
      slot: "chassis",
      name: "Titan frame",
      rarity: "legendary",
      mods: [
        ["mass", "mul", 1.2],
        ["parts.weapon", "mul", 1.1],
        ["parts.cover", "mul", 1.1],
        ["parts.wheels", "mul", 1.1],
        ["stability.resist", "mul", 1.06],
        ["maxSpeed", "mul", 0.85],
        ["accel", "mul", 0.8],
        ["turnRate", "mul", 0.85],
        ["energy.regen", "mul", 0.88],
        ["body.circleR", "mul", 1.06],
      ],
      vis: { scale: 1.06 },
      unlock: { stat: "bestStreak", n: 3, text: "Win 3 matches in a row" },
    },
  ];
  ((e.PARTS = {}),
    s.forEach((s) => {
      e.PARTS[s.id] = s;
    }),
    (e.PARTS_BY_SLOT = {}),
    e.SLOTS.forEach((a) => {
      e.PARTS_BY_SLOT[a.id] = s.filter((e) => e.slot === a.id);
    }),
    (e.stockBuild = () => {
      const s = {};
      return (
        e.SLOTS.forEach((e) => {
          s[e.id] = e.id + "_stock";
        }),
        s
      );
    }));
  const a = (e, s) => s.split(".").reduce((e, s) => e && e[s], e),
    t = (e, s, a) => {
      const t = s.split("."),
        r = t.pop();
      t.reduce((e, s) => e[s], e)[r] = a;
    };
  ((e.applyBuild = function (s, r) {
    const o = JSON.parse(JSON.stringify(s));
    void 0 === o.specialRate && (o.specialRate = 1);
    const n = {};
    for (const s of e.SLOTS) {
      const i = e.PARTS[(r && r[s.id]) || s.id + "_stock"];
      if (i && i.slot === s.id) {
        for (const [e, s, r] of i.mods) {
          const n = a(o, e);
          "number" == typeof n && t(o, e, "mul" === s ? n * r : n + r);
        }
        Object.assign(n, i.vis);
      }
    }
    return ((o.build = Object.assign(e.stockBuild(), r || {})), (o.vis = n), o);
  }),
    (e.partProgress = function (e, s) {
      if (!e.unlock) return { done: !0, have: 0, need: 0 };
      const a = (s && s[e.unlock.stat]) || 0;
      return {
        done: a >= e.unlock.n,
        have: Math.min(a, e.unlock.n),
        need: e.unlock.n,
      };
    }),
    (e.unlockedBy = function (a) {
      return s.filter((s) => e.partProgress(s, a).done).map((e) => e.id);
    }));
})(
  "undefined" != typeof window
    ? (window.GC = window.GC || {})
    : (globalThis.GC = globalThis.GC || {}),
);

