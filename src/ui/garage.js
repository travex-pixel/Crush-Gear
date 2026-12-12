!(function (t) {
  "use strict";
  const e = (t) => document.getElementById(t),
    a = {
      maxSpeed: ["top speed", !0],
      accel: ["acceleration", !0],
      gripLimit: ["grip", !0],
      turnRate: ["turning", !0],
      mass: ["weight", null],
      "stability.max": ["stability", !0],
      "stability.regen": ["stability recovery", !0],
      "stability.resist": ["knockback resistance", !0],
      "armor.front": ["front armour", !0],
      "armor.side": ["side armour", !0],
      "parts.weapon": ["weapon toughness", !0],
      "parts.cover": ["body toughness", !0],
      "parts.wheels": ["wheel toughness", !0],
      "attack.front": ["front power", !0],
      "attack.strikeMul": ["strike power", !0],
      "dodge.speed": ["dodge distance", !0],
      "cost.dodge": ["dodge cost", !1],
      "spin.max": ["spin speed", !0],
      "spin.build": ["spin-up time", !1],
      "spin.stabilityLoss": ["wobble when hit mid-spin", !1],
      "energy.max": ["energy", !0],
      "energy.regen": ["energy recovery", !0],
      specialRate: ["special charge", !0],
    },
    s = [
      ["Top speed", (t) => t.maxSpeed, 9, 15],
      ["Acceleration", (t) => t.accel, 16, 40],
      ["Grip", (t) => t.gripLimit, 20, 38],
      ["Power", (t) => t.attack.front * t.attack.strikeMul, 1.4, 2.4],
      ["Armour", (t) => (t.armor.front + t.armor.side) / 2, 0.7, 1.4],
      [
        "Toughness",
        (t) => t.parts.weapon + t.parts.cover + t.parts.wheels,
        240,
        420,
      ],
      ["Weight", (t) => t.mass, 0.8, 2.1],
      ["Stability", (t) => t.stability.max * t.stability.resist, 70, 230],
      ["Spin", (t) => t.spin.max, 10, 30],
      ["Special charge", (t) => t.specialRate || 1, 0.7, 1.4],
    ],
    i = {
      slot: "wheels",
      render(i) {
        const r = i.sel,
          n = t.MACHINES[r],
          o = t.Save.data.builds[r],
          l = o.slots[o.active],
          c = t.applyBuild(n, l),
          d = t.applyBuild(n, t.stockBuild()),
          p = new Set(t.unlockedBy(t.Save.career())),
          u = t.Save.career();
        (e("garage").style.setProperty("--pc", n.palette.ui),
          (e("garTitle").textContent = n.name),
          (e("garBuilds").innerHTML = [0, 1, 2]
            .map(
              (t) =>
                `<button data-i="${t}" aria-pressed="${t === o.active}">Build ${"ABC"[t]}</button>`,
            )
            .join("")),
          e("garBuilds")
            .querySelectorAll("button")
            .forEach(
              (e) =>
                (e.onclick = () => {
                  (t.Audio.click(),
                    (o.active = +e.dataset.i),
                    t.Save.write(),
                    i.pickMachine(r),
                    this.render(i));
                }),
            ),
          (e("slotTabs").innerHTML = t.SLOTS.map((e) => {
            const a = t.PARTS[l[e.id]],
              s = a.id.endsWith("_stock"),
              i = t.PARTS_BY_SLOT[e.id].some(
                (t) => p.has(t.id) && !t.id.endsWith("_stock"),
              );
            return `<button data-s="${e.id}" aria-pressed="${e.id === this.slot}"><span>${e.name}</span><small>${s ? "Factory" : a.name}</small>${i && s ? '<i class="dot" title="Parts available"></i>' : ""}</button>`;
          }).join("")),
          e("slotTabs")
            .querySelectorAll("button")
            .forEach(
              (e) =>
                (e.onclick = () => {
                  (t.Audio.click(), (this.slot = e.dataset.s), this.render(i));
                }),
            ),
          (e("partList").innerHTML = t.PARTS_BY_SLOT[this.slot]
            .map((e) => {
              const s = p.has(e.id),
                i = l[this.slot] === e.id,
                r = t.RARITY[e.rarity],
                n = t.partProgress(e, u),
                o =
                  e.mods
                    .filter((t) => a[t[0]])
                    .map(([t, e, s]) => {
                      const [i, r] = a[t];
                      return `<li class="${null === r ? "neutral" : ("mul" === e ? s > 1 : s > 0) === r ? "good" : "bad"}">${((t, e) => ("mul" === t ? `${e > 1 ? "+" : "\u2212"}${Math.round(100 * Math.abs(e - 1))}%` : `${e > 0 ? "+" : "\u2212"}${Math.abs(e).toFixed(e % 1 ? 1 : 0)}`))(e, s)} ${i}</li>`;
                    })
                    .join("") ||
                  '<li class="neutral">Balanced factory part</li>';
              return `<button class="part${i ? " on" : ""}" data-id="${e.id}" ${s ? "" : 'aria-disabled="true"'} style="--rc:${r.color}">\n          <span class="pn">${e.name}</span><span class="rar">${r.name}</span>\n          <ul>${o}</ul>${s ? (i ? "<em>Equipped</em>" : "") : `<em class="lock">Locked: ${e.unlock.text} (${n.have}/${n.need})</em>`}</button>`;
            })
            .join("")),
          e("partList")
            .querySelectorAll(".part")
            .forEach(
              (e) =>
                (e.onclick = () => {
                  e.getAttribute("aria-disabled")
                    ? t.Audio.click()
                    : (t.Audio.click(),
                      (l[this.slot] = e.dataset.id),
                      t.Save.write(),
                      i.pickMachine(r),
                      this.render(i));
                }),
            ),
          (e("garStats").innerHTML = s
            .map(([t, e, a, s]) => {
              const i = e(c),
                r = e(d),
                n = (t) =>
                  Math.max(4, Math.min(100, ((t - a) / (s - a)) * 100)),
                o = r ? 100 * (i / r - 1) : 0,
                l =
                  Math.abs(o) < 0.5
                    ? ""
                    : "Weight" === t
                      ? "neutral"
                      : o > 0
                        ? "good"
                        : "bad";
              return `<span>${t}</span><i class="cmp" style="--v:${n(i)}%;--s:${n(r)}%"></i><b class="${l}">${Math.abs(o) < 0.5 ? "" : (o > 0 ? "+" : "\u2212") + Math.round(Math.abs(o)) + "%"}</b>`;
            })
            .join("")));
      },
      summary(e) {
        const a = t.Save.build(e),
          s = t.SLOTS.map((e) => t.PARTS[a[e.id]]).filter(
            (t) => !t.id.endsWith("_stock"),
          );
        return s.length ? s.map((t) => t.name).join(", ") : "Factory setup";
      },
      nextGoal() {
        const e = t.Save.career();
        let a = null;
        for (const s in t.PARTS) {
          const i = t.PARTS[s];
          if (!i.unlock) continue;
          const r = t.partProgress(i, e);
          if (r.done) continue;
          const n = r.have / r.need;
          (!a || n > a.ratio) && (a = { p: i, pr: r, ratio: n });
        }
        return a;
      },
    };
  t.Garage = i;
})((window.GC = window.GC || {}));

