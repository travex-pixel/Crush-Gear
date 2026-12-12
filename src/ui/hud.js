import { asset, BADGES } from "../render/assetManifest.ts";

!(function (e) {
  "use strict";
  const t = (e) => document.getElementById(e),
    s = {
      screens: [
        "loading",
        "title",
        "select",
        "garage",
        "cup",
        "howto",
        "settings",
        "pause",
        "results",
        "error",
      ],
      show(e) {
        for (const s of this.screens) t(s).classList.toggle("show", s === e);
        this.current = e;
      },
      overlay(e, s) {
        t(e).classList.toggle("show", s);
      },
      hideAll() {
        this.show(null);
      },
      buildSelect(s) {
        const fillTabs = (container, onPick) => {
          if (!container) return;
          container.innerHTML = "";
          for (const id of e.MACHINE_ORDER) {
            const def = e.MACHINES[id],
              btn = document.createElement("button");
            ((btn.textContent = def.name),
              btn.style.setProperty("--tc", def.palette.ui),
              (btn.dataset.id = id),
              (btn.onclick = () => {
                (e.Audio.click(), onPick(id));
              }),
              container.appendChild(btn));
          }
        };
        fillTabs(t("machineTabs"), (id) => s.pickMachine(id));
        fillTabs(t("p2Tabs"), (id) => s.pickP2(id));
        const o = t("diffSeg");
        o.innerHTML = "";
        for (const t in e.DIFFICULTY) {
          const n = document.createElement("button");
          ((n.textContent = e.DIFFICULTY[t].label),
            (n.dataset.v = t),
            n.setAttribute("role", "radio"),
            (n.onclick = () => {
              (e.Audio.click(), s.pickDiff(t));
            }),
            o.appendChild(n));
        }
      },
      renderSelect(s, r) {
        const app = e.App,
          twoP = Boolean(app?.twoPlayer && !app?.spectator),
          rival = !twoP && !app?.spectator ? app?.challengedRival : null,
          a = e.defFor ? e.defFor(s) : e.MACHINES[s],
          p2Id = app?.sel2 || e.MACHINE_ORDER.find((id) => id !== s),
          i = rival
            ? e.MACHINES[rival.machineId]
            : twoP
              ? e.MACHINES[p2Id]
              : e.MACHINES[e.MACHINE_ORDER.find((id) => id !== s)];
        (t("select").style.setProperty("--pc", a.palette.ui),
          document
            .querySelectorAll("#machineTabs button")
            .forEach((btn) =>
              btn.setAttribute("aria-pressed", btn.dataset.id === s),
            ),
          document
            .querySelectorAll("#p2Tabs button")
            .forEach((btn) =>
              btn.setAttribute("aria-pressed", btn.dataset.id === p2Id),
            ),
          document
            .querySelectorAll("#modeSeg button")
            .forEach((btn) =>
              btn.setAttribute(
                "aria-pressed",
                String((btn.dataset.mode === "2p") === twoP),
              ),
            ),
          t("p2Row") && (t("p2Row").hidden = !twoP),
          t("modeSeg") && (t("modeSeg").hidden = Boolean(app?.spectator)),
          t("diffSeg") && (t("diffSeg").style.opacity = twoP ? "0.4" : "1"),
          t("diffSeg") &&
            (t("diffSeg").style.pointerEvents = twoP ? "none" : "auto"),
          document.querySelectorAll("#diffSeg button").forEach((btn) => {
            const t = btn.dataset.v === r;
            (btn.setAttribute("aria-pressed", t),
              btn.setAttribute("aria-checked", t));
          }),
          (t("selGear").textContent = a.name),
          (t("selPilot").textContent =
            `Pilot ${a.pilot}, ${a.style.toLowerCase()}`),
          (t("selBlurb").textContent = a.blurb));
        const l = (e, t) =>
          `<span>${e}</span><i style="--v:${Math.round(100 * Math.max(0.08, Math.min(1, t)))}%"></i>`;
        ((t("selStats").innerHTML =
          l("Speed", a.maxSpeed / 13.5) +
          l("Power", (a.attack.front * a.mass) / 2) +
          l("Armour", (a.armor.front + a.armor.side) / 2.4) +
          l("Weight", a.mass / 1.8) +
          l("Spin", a.spin.max / 27)),
          (t("selFin").textContent = a.finisher.name),
          (t("selFinDesc").textContent = n[a.finisher.kind]),
          (t("selRival").innerHTML = twoP
            ? `P2 Local: <b>${i.pilot}</b> and <b style="color:${i.palette.ui}">${i.name}</b>`
            : rival
              ? `Shared rival: <b>${rival.name}</b> · <b style="color:${i.palette.ui}">${i.name}</b>`
              : `Your rival: <b>${i.pilot}</b> and <b style="color:${i.palette.ui}">${i.name}</b>`),
          (t("diffDesc").textContent = twoP
            ? "Local 2-Player battle: Player 1 uses keys 1-4, Player 2 uses J/K/L/I."
            : o[r]));
      },
      bindSettings(t) {
        (document.querySelectorAll("#settings .seg").forEach((s) => {
          const n = s.dataset.set;
          s.querySelectorAll("button").forEach(
            (s) =>
              (s.onclick = () => {
                (e.Audio.click(), t.setSetting(n, s.dataset.v));
              }),
          );
        }),
          document
            .querySelectorAll("#settings input[type=range]")
            .forEach(
              (e) => (e.oninput = () => t.setVolume(e.dataset.vol, +e.value)),
            ));
      },
      renderSettings(e, s) {
        (document
          .querySelectorAll("#settings .seg")
          .forEach((t) =>
            t
              .querySelectorAll("button")
              .forEach((s) =>
                s.setAttribute(
                  "aria-pressed",
                  e[t.dataset.set] === s.dataset.v,
                ),
              ),
          ),
          (t("vMaster").value = e.master),
          (t("vMusic").value = e.music),
          (t("vSfx").value = e.sfx),
          (t("applyQuality").hidden = !s),
          (t("qualityNote").textContent = s
            ? "Graphics changes apply after a reload. Your progress is saved."
            : "Sound and camera settings apply immediately."));
      },
      setupHUD(e) {
        (document.querySelectorAll("#hud .plate").forEach((t, s) => {
          const n = e[s];
          (t.style.setProperty("--pc", n.palette.ui),
            (t.querySelector(".gname").innerHTML =
              `<span class="full">${n.name}</span><span class="short">${n.short || n.name}</span>`),
            (t.querySelector(".pname").textContent = n.pilot));
        }),
          (this.ghost = [1, 1]),
          (this.ghostHold = [0, 0]),
          (t("roundNo").textContent = "Round 1"));
      },
      hud(e, s, n) {
        const o = document.querySelectorAll("#hud .plate");
        e.f.forEach((e, t) => {
          const n = o[t],
            r = Math.max(0, e.integrity);
          ((n.querySelector(".integ .fill").style.transform = `scaleX(${r})`),
            r < this.ghost[t]
              ? ((this.ghostHold[t] -= s),
                this.ghostHold[t] <= 0 &&
                  (this.ghost[t] = Math.max(r, this.ghost[t] - 0.6 * s)))
              : ((this.ghost[t] = r), (this.ghostHold[t] = 0.5)),
            r < this.ghost[t] - 0.001 &&
              this.ghostHold[t] > 0.45 &&
              (this.ghostHold[t] = 0.5),
            (n.querySelector(".integ .ghost").style.transform =
              `scaleX(${this.ghost[t]})`),
            n.querySelector(".integ").classList.toggle("low", r < 0.3));
          const a = n.querySelector(".gauge");
          ((a.querySelector(".fill").style.transform =
            `scaleX(${e.special / 100})`),
            a.classList.toggle("full", e.special >= 100));
          const i = n.querySelector(".energy");
          ((i.querySelector(".fill").style.transform =
            `scaleX(${Math.max(0, e.energy) / e.def.energy.max})`),
            i.classList.toggle("low", e.energy < 20),
            n.querySelectorAll(".parts i").forEach((t) => {
              const s = t.dataset.p,
                n = e.parts[s] / e.def.parts[s];
              (t.classList.toggle("warn", n < 0.5 && n >= 0.25),
                t.classList.toggle("crit", n < 0.25));
            }),
            (n.querySelector(".tag").textContent = (function (e) {
              switch (e.state) {
                case "stagger":
                  return "Staggered";
                case "down":
                case "rise":
                  return "Down";
                case "guard":
                  return e.guardT <= e.def.guard.parryWindow
                    ? "Parry!"
                    : "Guard";
                case "spin":
                  return "Spin " + Math.round(100 * e.spinCharge) + "%";
                case "strike_rec":
                case "spin_rec":
                  return "Open";
                case "special":
                  return e.def.finisher.name;
                case "out":
                  return "Ring out";
                case "crushed":
                  return "Crushed";
                case "flipped":
                  return "Flipped";
              }
              return e.energy < 15 ? "Low energy" : "";
            })(e)));
        });
        const r = t("clock"),
          a = Math.ceil(e.timeLeft);
        (r.textContent !== String(a) && (r.textContent = a),
          r.classList.toggle("hurry", e.timeLeft < 10));
      },
      rounds(e) {
        (document
          .querySelectorAll(".rounds .r0 i")
          .forEach((t, s) => t.classList.toggle("won", e.wins[0] > s)),
          document
            .querySelectorAll(".rounds .r1 i")
            .forEach((t, s) => t.classList.toggle("won", e.wins[1] > s)),
          (t("roundNo").textContent = "Round " + e.round));
      },
      flashPerfect() {
        const prompt = t("launchPrompt");
        if (!prompt) return;
        prompt.append(asset(BADGES.perfectLaunch));
        prompt.classList.add("perfect-flash");
        clearTimeout(this._flash);
        this._flash = setTimeout(() => prompt.classList.remove("perfect-flash"), 830);
      },
      announce(e, s, n, o, reason) {
        const r = t("announce");
        ((r.className = o || ""),
          (r.innerHTML = e + (s ? `<small>${s}</small>` : "")),
          reason === "ringout" && r.prepend(asset(BADGES.ringOut)),
          r.offsetWidth,
          r.classList.add("on"),
          clearTimeout(this._an),
          (this._an = setTimeout(() => r.classList.remove("on"), n || 900)));
      },
      call(e, s, n, o) {
        const r = t("call" + e);
        ((r.innerHTML = `<small>${s}</small>${n}`),
          r.classList.remove("on"),
          reason === "ringout" && r.prepend(asset(BADGES.ringOut)),
          r.offsetWidth,
          r.classList.add("on"),
          clearTimeout(this["_c" + e]),
          (this["_c" + e] = setTimeout(
            () => r.classList.remove("on"),
            o || 800,
          )));
      },
      popup(e, t, s, n, o, r) {
        const a = document.createElement("div");
        ((a.className = "pop " + o + (r > 14 ? " big" : "")),
          (a.innerHTML = `<b>${s}</b>${n ? `<span>${n}</span>` : ""}`),
          (a.style.left = Math.max(30, Math.min(innerWidth - 30, e)) + "px"),
          (a.style.top = Math.max(120, Math.min(innerHeight - 60, t)) + "px"),
          document.body.appendChild(a),
          setTimeout(() => a.remove(), 950));
        const i = document.querySelectorAll(".pop");
        i.length > 6 && i[0].remove();
      },
      coach(e, s) {
        const n = t("coach");
        ((n.textContent = e),
          n.classList.add("on"),
          clearTimeout(this._co),
          (this._co = setTimeout(() => n.classList.remove("on"), s || 4e3)));
      },
      toast(e) {
        const s = t("toast");
        ((s.textContent = e),
          s.classList.add("on"),
          clearTimeout(this._to),
          (this._to = setTimeout(() => s.classList.remove("on"), 1300)));
      },
      nameCard(e, s) {
        const n = t("nameCard");
        (s &&
          (n.style.setProperty("--nc", e.palette.ui),
          (n.querySelector(".pilot").textContent = "Pilot " + e.pilot),
          (n.querySelector(".gear").textContent = e.name),
          (n.querySelector(".line").textContent = e.calls.intro)),
          n.classList.toggle("on", s));
      },
      whiteout(e) {
        t("whiteout").style.opacity = matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches
          ? 0
          : e;
      },
      vignette(e, s) {
        const n = t("vignette");
        ((n.style.opacity = e),
          n.style.setProperty("--vx", s < 0 ? "0%" : "100%"));
      },
      clearMoments() {
        clearTimeout(this._flash);
        t("launchPrompt")?.classList.remove("perfect-flash");
        for (const e of [
          "announce",
          "call0",
          "call1",
          "coach",
          "nameCard",
          "skip",
        ])
          t(e).classList.remove("on");
        (this.vignette(0, 1), this.whiteout(0));
      },
      results(s, n, o) {
        const i = n.f[0],
          l = n.f[1],
          c = o ? i : l,
          d = o ? l : i;
        ((t("resTitle").textContent = s.spectator
          ? c.def.short + " wins"
          : s.twoPlayer
            ? o
              ? "Player 1 wins"
              : "Player 2 wins"
            : o
              ? "Victory"
              : "Defeat"),
          (t("resTitle").style.color = s.spectator
            ? c.def.palette.ui
            : o
              ? "var(--hazard)"
              : "var(--danger)"),
          (t("resQuote").innerHTML =
            `<b>${c.def.pilot}:</b> \u201c${c.def.calls.win}\u201d <span class="dim"><b>${d.def.pilot}:</b> \u201c${d.def.calls.lose}\u201d</span>`),
          (t("resRounds").innerHTML = n.history
            .map((e, t) => {
              const s = null === e.winner ? null : n.f[e.winner];
              return `<li style="--rc:${s ? s.def.palette.ui : "#888"}">Round ${t + 1}: ${s ? s.def.name : "No winner"}, ${r[e.reason]}${e.part ? " (" + a[e.part] + ")" : ""}</li>`;
            })
            .join("")));
        const u = s.matchStats,
          h = (e, t, s) => `<tr><th>${e}</th><td>${t}</td><td>${s}</td></tr>`;
        t("resStats").innerHTML =
          h("", i.def.short, l.def.short) +
          h("Hits landed", u[0].landed, u[1].landed) +
          h("Damage dealt", Math.round(u[0].dealt), Math.round(u[1].dealt)) +
          h("Parries", u[0].parries, u[1].parries) +
          h("Finishers landed", u[0].finishers, u[1].finishers) +
          h(
            "Hardest impact",
            u[0].topImpact.toFixed(1) + " m/s",
            u[1].topImpact.toFixed(1) + " m/s",
          );
        const p = s.newParts || [],
          g = e.Garage.nextGoal();
        t("resUnlock").innerHTML =
          (p.length
            ? `<div class="new"><b>New ${1 === p.length ? "part" : "parts"}:</b> ${p.map((t) => `${t.name} (${e.SLOTS.find((e) => e.id === t.slot).name.toLowerCase()})`).join(", ")}. Fit ${1 === p.length ? "it" : "them"} in the Garage.</div>`
            : "") +
          (g
            ? `<div class="dim">Next part: ${g.p.unlock.text} (${g.pr.have}/${g.pr.need}) unlocks ${g.p.name}.</div>`
            : '<div class="dim">Every part is unlocked.</div>');
        if (s.spectator) {
          t("resUnlock").textContent = "";
          const results = s.broadcastResults || [];
          const tally = e.MACHINE_ORDER.map((id) => {
            const wins = results.filter((bout) => bout.winner === id).length;
            return e.MACHINES[id].short + " " + wins;
          });
          t("resRecord").textContent =
            "Broadcast record · Last " +
            results.length +
            (results.length === 1 ? " bout · " : " bouts · ") +
            tally.join(" / ");
          return;
        }
        const m = e.Save.data.record;
        t("resRecord").textContent =
          `Career: ${m.wins} ${1 === m.wins ? "win" : "wins"}, ${m.losses} ${1 === m.losses ? "loss" : "losses"}. Current streak ${m.streak}, best ${m.best}.` +
          (e.Save.storageOk
            ? ""
            : " Progress could not be saved in this browser.");
      },
      recordLine() {
        const s = e.Save.data.record,
          cups = e.Save.data.career?.cupsWon || 0;
        t("recordLine").textContent =
          s.wins + s.losses || cups
            ? `Record: ${s.wins} ${1 === s.wins ? "win" : "wins"}, ${s.losses} ${1 === s.losses ? "loss" : "losses"}. Best streak ${s.best}.${cups ? ` Cups won: ${cups}.` : ""}`
            : "";
      },
      error(e) {
        ((t("errMsg").textContent = e), this.show("error"));
      },
    },
    n = {
      meteorDrop:
        "Spins up, leaps into an arc, then dives at the rival’s projected path. A direct hit sends the rival flying; a near miss still clips it. A clean miss leaves you crashed and open.",
      oxRampage:
        "Plants, then charges in unstoppable armour and scoops the rival onto its horns. It steers slowly: a sidestep beats it, a parry breaks it, and a barrier stops it cold.",
      skywardScoop:
        "Drops into a low hydro-dash and vaults the rival toward the nearest ring-out gate with massive scoop force.",
      cycloneSaw:
        "Spins the roof buzzsaw to redline, drawing nearby rivals into a high-RPM shred vortex before blasting them clear.",
    },
    o = {
      rookie:
        "Slow reactions and readable habits. Makes mistakes near the edges.",
      pro: "Reacts to your attacks, blocks, dodges and punishes misses.",
      champion:
        "Parries on reaction, aims finishers well and fights for position.",
    },
    r = {
      ringout: "ring out",
      crush: "crushed",
      flip: "flipped",
      decision: "decision",
      pinned: "pinned at the barrier",
      double: "double knockout",
      draw: "draw",
    },
    a = { weapon: "front weapon", cover: "body", wheels: "wheels" };
  ((s.REASON = r), (s.PART = a), (e.UI = s));
})((window.GC = window.GC || {}));

