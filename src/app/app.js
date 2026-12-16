!(function (t) {
  "use strict";
  const e = (t) => document.getElementById(t),
    s = t.CONST,
    i = {
      meteor: [
        [-0.28, 0.42, -1.22],
        [0.28, 0.42, -1.22],
      ],
      ox: [
        [-0.55, 0.45, -1.22],
        [0.55, 0.45, -1.22],
      ],
      mirage: [
        [-0.36, 0.46, -1.08],
        [0.36, 0.46, -1.08],
      ],
      vortex: [
        [-0.46, 0.94, -1.16],
        [0.46, 0.94, -1.16],
      ],
    },
    a = [
      [-0.7, 1.22, 1.66],
      [0.7, 1.22, 1.66],
    ],
    h = ["chase", "gear", "broadcast"],
    o = {
      chase: "Chase camera",
      gear: "Gear-level camera",
      broadcast: "Broadcast camera",
    },
    n = { full: 1, reduced: 0.4, off: 0 },
    r = { mx: 0, mz: 0, mag: 0, strike: !1, guard: !1, special: !1 },
    c = {
      state: "loading",
      last: 0,
      acc: 0,
      timeScale: 1,
      hitstop: 0,
      slowT: 0,
      now: 0,
      sel: "meteor",
      sel2: "ox",
      arena: "tokyo",
      cupMode: false,
      twoPlayer: false,
      challengedRival: null,
      launchBonus: null,
      launchUI: null,
      diff: "pro",
      spectator: false,
      session: "night",
      backTo: "title",
      openEntry(isSpectator) {
        this.spectator = Boolean(isSpectator);
        if (this.spectator) this.twoPlayer = false;
        else this.stopBroadcastLoop();
        t.Audio.click();
        this.go("select");
      },
      previewSignature() {
        if (this.state !== "garage" || this.benchRun) return false;
        const model = this.showcase[this.sel];
        const rival = t.MACHINES[t.MACHINE_ORDER.find((id) => id !== this.sel)];
        this.benchRun = new t.BenchRun(model.def, rival, model.b.a);
        return true;
      },
      stopBroadcastLoop() {
        this.continuousBroadcast = false;
        this.nextBroadcastIn = 0;
        dispatchEvent(
          new CustomEvent("gear-broadcast", { detail: { seconds: 0 } }),
        );
      },
      issueCommand(type) {
        if (this.spectator || this.state !== "fight") return false;
        const accepted = this.tactician.command(type);
        if (accepted) t.Audio.command(type);
        if (!this.twoPlayer) t.UI.toast(this.tactician.feedback);
        return accepted;
      },
      issueCommandP2(type) {
        if (this.spectator || !this.twoPlayer || this.state !== "fight" || !this.tactician2)
          return false;
        const accepted = this.tactician2.command(type);
        if (accepted) t.Audio.command(type);
        return accepted;
      },
      pickP2(id) {
        if (!t.MACHINES[id]) return;
        this.sel2 = id;
        t.UI.renderSelect(this.sel, this.diff);
      },
      renderRivalBanners() {
        const r = this.challengedRival;
        const label = r
          ? `Rival Challenge: <strong>${r.name}</strong> · ${t.MACHINES[r.machineId].name} (${t.Share.summary(r.loadout)})`
          : "";
        for (const [bannerId, textId] of [
          ["rivalBannerTitle", "rivalBannerTitleText"],
          ["rivalBannerSelect", "rivalBannerSelectText"],
        ]) {
          const b = e(bannerId),
            tx = e(textId);
          if (b && tx) {
            b.hidden = !r;
            if (r) tx.innerHTML = label;
          }
        }
      },
      syncRivalHash() {
        const parsed = t.Share?.decode(location.hash) || null;
        this.challengedRival = parsed;
        if (parsed && this.twoPlayer) this.twoPlayer = false;
        this.renderRivalBanners();
        if (this.state === "select") t.UI.renderSelect(this.sel, this.diff);
      },
      clearRival() {
        this.challengedRival = null;
        if (location.hash.includes("rival=")) {
          try {
            history.replaceState(null, "", location.pathname + location.search);
          } catch {
            location.hash = "";
          }
        }
        this.renderRivalBanners();
        if (this.state === "select") t.UI.renderSelect(this.sel, this.diff);
      },
      shareCurrentBuild() {
        const id = this.sel;
        const def = t.MACHINES[id];
        const loadout = t.Save.build(id);
        const url = t.Share?.buildUrl(id, loadout, def?.pilot || "Rival");
        if (!url) return;
        try {
          if (history.replaceState) {
            history.replaceState(null, "", "#rival=" + url.split("#rival=")[1]);
          }
        } catch {}
        if (navigator.clipboard?.writeText) {
          navigator.clipboard
            .writeText(url)
            .then(() => t.UI.toast("Rival build link copied!"))
            .catch(() => t.UI.toast("Rival URL updated in address bar."));
        } else {
          t.UI.toast("Rival URL updated in address bar.");
        }
      },
      selectLaunchLane(lane) {
        if (!this.launchUI || this.launchUI.locked) return;
        this.launchUI.lane = lane;
        document.querySelectorAll("#launchLanes button").forEach((btn) => {
          btn.setAttribute("aria-pressed", String(btn.dataset.lane === lane));
        });
      },
      lockInteractiveLaunch() {
        if (this.state !== "release" || this.spectator || !this.launchUI || this.launchUI.locked)
          return false;
        const ui = this.launchUI;
        ui.locked = true;
        const val = ui.val ?? 0.5;
        const dist = Math.abs(val - 0.5);
        const laneAngles = { left: 0.26, center: 0, right: -0.26 };
        const angleOff = laneAngles[ui.lane] ?? 0;
        let bonus;
        if (dist <= 0.085) {
          bonus = { speedMul: 1.14, special: 25, angleOff, grade: "PERFECT" };
          t.UI.flashPerfect();
          t.UI.announce("PERFECT LAUNCH!", "+25% Special · High Boost", 900, "parry");
          this.stage.postfx?.pulse(0.65);
          t.Haptics?.play("finisher");
        } else if (dist <= 0.2) {
          bonus = { speedMul: 1.07, special: 12, angleOff, grade: "GOOD" };
          t.UI.announce("GOOD LAUNCH!", "+12% Special", 750, "go");
          this.stage.postfx?.pulse(0.35);
          t.Haptics?.play("impact");
        } else {
          bonus = { speedMul: 1.0, special: 0, angleOff, grade: "OK" };
          t.UI.announce("LAUNCH!", null, 600);
        }
        this.launchBonus = bonus;
        const prompt = e("launchPrompt");
        if (prompt) prompt.hidden = true;
        t.Audio.beep(true);
        this.skipRelease();
        return true;
      },
      applyLaunchBonus() {
        const b = this.launchBonus;
        if (!b || !this.match?.f?.[0]) return;
        const f0 = this.match.f[0];
        f0.special = Math.min(100, f0.special + b.special);
        f0.b.a += b.angleOff;
        const boost = f0.def.maxSpeed * 0.52 * b.speedMul;
        f0.b.vx = Math.sin(f0.b.a) * boost;
        f0.b.vz = Math.cos(f0.b.a) * boost;
        this.launchBonus = null;
      },
      pausedFrom: null,
      pin: { mx: 0, mz: 0, mag: 0, strike: !1, guard: !1, special: !1 },
      init() {
        if (!window.THREE)
          return void t.UI.error(
            "The 3D engine (Three.js) did not load. Check your connection and reload.",
          );
        this.signatureCard = new t.SignatureCard();
        const s = t.Save.load(),
          a = s.settings;
        ((this.sel = s.last.machine),
          (this.diff = s.last.diff),
          (this.arena = s.last.arena || "tokyo"));
        this.sel2 = t.MACHINE_ORDER.find((id) => id !== this.sel) || "ox";
        const h =
          matchMedia("(pointer:coarse)").matches ||
          navigator.maxTouchPoints > 0;
        ((this.quality =
          "auto" === a.quality ? (h ? "low" : "high") : a.quality),
          (this.bootQuality = a.quality));
        try {
          this.stage = new t.Stage(e("view"), this.quality);
        } catch (e) {
          return void t.UI.error(
            "WebGL is not available in this browser, so the arena cannot be drawn. Try an up-to-date Chrome, Edge, Firefox or Safari.",
          );
        }
        const o = this.stage.scene;
        this.tracks = new t.TireMarks(o);
        this.workshop = new t.Workshop(o.environment);
        this.nativeRatio = this.stage.renderer.getPixelRatio();
        ((this.fx = new t.FX(o, this.quality)),
          (this.debris = new t.Debris(o, this.quality)),
          (this.views = {}),
          (this.mirrorViews = {}),
          (this.mirrorBays = {}),
          (this.mirrorTrails = {}),
          (this.trails = {}));
        for (const e of t.MACHINE_ORDER) {
          const s = t.MACHINES[e];
          ((this.views[e] = new t.GearView(s, o)),
            (this.trails[e] = i[s.model].map(() =>
              this.fx.addTrail(s.palette.glow, 0.16, 16),
            )));
        }
        ((this.comet = this.fx.addTrail(16751162, 0.55, 26)), (this.bays = {}));
        for (const e of t.MACHINE_ORDER)
          this.bays[e] = new t.LaunchBay(t.MACHINES[e], o);
        ((this.tmpV = new THREE.Vector3()),
          (this.cam = new t.CamRig(this.stage.camera)),
          t.Input.init({ onAction: (type, key) => this.onAction(type, key) }),
          t.UI.buildSelect(this),
          t.UI.bindSettings(this),
          t.UI.renderSettings(a, !1),
          t.UI.recordLine(),
          t.Audio.setVolume({ master: a.master, music: a.music, sfx: a.sfx }),
          this.bindButtons(),
          this.syncRivalHash(),
          addEventListener("hashchange", () => this.syncRivalHash()),
          addEventListener("resize", () => this.resize()),
          this.resize(),
          document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
              if (this.inBattle()) this.pause();
              if (t.Audio.ctx?.state === "running")
                t.Audio.ctx.suspend().catch(() => {});
            } else {
              this.last = performance.now();
              this.acc = 0;
              if (this.state !== "paused" && t.Audio.ctx) t.Audio.resume();
            }
          }));
        const n = () => {
          (t.Audio.init(),
            t.Audio.resume(),
            t.Audio.setVolume({ master: a.master, music: a.music, sfx: a.sfx }),
            t.Audio.musicOn || t.Audio.startMusic(0.3));
        };
        (addEventListener("pointerdown", n, { capture: !0 }),
          addEventListener("keydown", n, { capture: !0 }),
          e("view").addEventListener("pointerdown", () => {
            "release" === this.state &&
              (this.spectator ? this.skipRelease() : this.lockInteractiveLaunch());
          }),
          e("skip").addEventListener("pointerdown", () => {
            "release" === this.state && this.skipRelease();
          }),
          t.Save.recovered &&
            t.UI.toast("Saved data was unreadable and has been reset."),
          this.startAttract(),
          this.go("title"),
          (this.last = performance.now()),
          requestAnimationFrame((t) => this.frame(t)));
      },
      bindButtons() {
        (document.querySelectorAll("[data-go]").forEach((e) =>
          e.addEventListener("click", () => {
            (t.Audio.click(), this.go(e.dataset.go));
          }),
        ),
          document.querySelectorAll("[data-back]").forEach((e) =>
            e.addEventListener("click", () => {
              (t.Audio.click(), this.go(this.backTo));
            }),
          ),
          document.querySelectorAll("#modeSeg button").forEach((btn) =>
            btn.addEventListener("click", () => {
              (t.Audio.click(),
                (this.twoPlayer = btn.dataset.mode === "2p"),
                t.UI.renderSelect(this.sel, this.diff));
            }),
          ),
          e("arenaSelect") &&
            (e("arenaSelect").onchange = () => {
              ((this.arena = e("arenaSelect").value),
                (t.Save.data.last.arena = this.arena),
                t.Save.write(),
                this.stage?.setArena?.(this.arena),
                t.Audio.click());
            }),
          e("cupBtn") &&
            (e("cupBtn").onclick = () => {
              (t.Audio.click(),
                t.Cup?.setup(this.sel),
                this.go("cup"));
            }),
          e("cupBackBtn") &&
            (e("cupBackBtn").onclick = () => {
              (t.Audio.click(), this.go("title"));
            }),
          e("cupFightBtn") &&
            (e("cupFightBtn").onclick = () => {
              (t.Audio.click(),
                t.Cup?.won || t.Cup?.lost
                  ? t.Cup?.setup(t.Cup.playerId)
                  : this.startCupBout());
            }),
          e("cupNextBtn") &&
            (e("cupNextBtn").onclick = () => {
              (t.Audio.click(), this.endBattleUI(), this.go("cup"));
            }),
          e("shareRivalBtn") &&
            (e("shareRivalBtn").onclick = () => {
              (t.Audio.click(), this.shareCurrentBuild());
            }),
          e("garShareBtn") &&
            (e("garShareBtn").onclick = () => {
              (t.Audio.click(), this.shareCurrentBuild());
            }),
          e("acceptRivalTitle") &&
            (e("acceptRivalTitle").onclick = () => {
              (t.Audio.click(), (this.spectator = false), (this.twoPlayer = false), this.go("select"));
            }),
          e("clearRivalTitle") &&
            (e("clearRivalTitle").onclick = () => {
              (t.Audio.click(), this.clearRival());
            }),
          e("clearRivalSelect") &&
            (e("clearRivalSelect").onclick = () => {
              (t.Audio.click(), this.clearRival());
            }),
          document.querySelectorAll("#launchLanes button").forEach((btn) =>
            btn.addEventListener("click", (ev) => {
              (ev.stopPropagation(), t.Audio.click(), this.selectLaunchLane(btn.dataset.lane));
            }),
          ),
          e("launchLockBtn") &&
            e("launchLockBtn").addEventListener("click", (ev) => {
              (ev.stopPropagation(), this.lockInteractiveLaunch());
            }),
          e("launchPrompt") &&
            e("launchPrompt").addEventListener("pointerdown", (ev) => ev.stopPropagation()),
          (e("fightBtn").onclick = () => {
            (t.Audio.click(), this.startMatch());
          }),
          (e("garageBtn").onclick = () => {
            (t.Audio.click(), this.go("garage"));
          }),
          (e("garageBack").onclick = e("garDone").onclick =
            () => {
              (t.Audio.click(), this.go("select"));
            }),
          (e("resumeBtn").onclick = () => this.resume()),
          (e("restartBtn").onclick = () => {
            this.cupMode ? this.startCupBout() : this.startMatch();
          }),
          (e("quitBtn").onclick = () => {
            (this.endBattleUI(), this.startAttract(), this.go("title"));
          }),
          (e("rematchBtn").onclick = () => {
            (t.Audio.click(), this.startMatch());
          }),
          (e("toTitleBtn").onclick = () => {
            (t.Audio.click(),
              this.endBattleUI(),
              this.startAttract(),
              this.go("title"));
          }),
          (e("pauseBtn").onclick = () => this.pause()),
          (e("applyQuality").onclick = () => location.reload()),
          (e("resetSave").onclick = () => {
            if (!confirm("Reset your record, settings and seen tips?")) return;
            t.Save.reset();
            const e = t.Save.data.settings;
            (t.UI.renderSettings(e, !1),
              t.UI.recordLine(),
              t.Audio.setVolume({
                master: e.master,
                music: e.music,
                sfx: e.sfx,
              }),
              t.UI.toast("Progress reset"));
          }));
      },
      go(e) {
        return "select" === e
          ? ((this.cupMode = false),
            (this.state = "select"),
            document.getElementById("arenaSelect") &&
              (document.getElementById("arenaSelect").value = this.arena || "tokyo"),
            t.UI.show("select"),
            this.pickMachine(this.sel),
            this.pickDiff(this.diff),
            void this.cam.cut())
          : "cup" === e
            ? ((this.state = "cup"),
              t.Cup?.render(),
              void t.UI.show("cup"))
          : "garage" === e
            ? ((this.state = "garage"),
              t.UI.show("garage"),
              this.pickMachine(this.sel),
              void t.Garage.render(this))
            : "title" === e
              ? ("title" !== this.state &&
                  "howto" !== this.state &&
                  "settings" !== this.state &&
                  this.cam.cut(),
                this.workshop.setViews(this.views, this.stage.scene),
                (this.state = "title"),
                (this.backTo = "title"),
                t.UI.show("title"),
                t.UI.recordLine(),
                Object.values(this.views).forEach(
                  (v) => (v.outer.visible = v.shadow.visible = false),
                ),
                this.pv && (this.pv.outer.visible = this.pv.shadow.visible = !0),
                void (this.ev && (this.ev.outer.visible = this.ev.shadow.visible = !0)))
              : "pause" === e
                ? ((this.state = "paused"), void t.UI.show("pause"))
                : "howto" === e || "settings" === e
                  ? ((this.backTo =
                      "paused" === this.state ? "pause" : "title"),
                    "paused" !== this.state && (this.state = e),
                    "settings" === e &&
                      t.UI.renderSettings(
                        t.Save.data.settings,
                        t.Save.data.settings.quality !== this.bootQuality,
                      ),
                    void t.UI.show(e))
                  : void 0;
      },
      pickMachine(e) {
        if (this.benchRun) {
          this.benchRun.notify("");
          this.benchRun = null;
        }
        this.workshop.setViews(this.views, this.workshop.scene);
        ((this.sel = e),
          (t.Save.data.last.machine = e),
          t.Save.write(),
          t.UI.renderSelect(e, this.diff));
        for (const t in this.views) {
          const s = this.views[t];
          ((s.outer.visible = t === e), (s.shadow.visible = t === e));
        }
        this.showcase = this.showcase || {};
        const s = t.defFor(e);
        this.showcase[e] = new t.Fighter(s, 0);
        const i = this.showcase[e];
        (i.reset(),
          (i.b.x = 0),
          (i.b.z = 0),
          (i.b.a = 0.5),
          (i.special = 100),
          Object.values(this.bays).forEach((owner) => owner.setVisible(false)),
          this.views[e].reset(),
          this.views[e].applyVis(s.vis),
          this.renderBuildRow(e));
      },
      renderBuildRow(s) {
        const i = t.Save.data.builds[s];
        ((e("buildSeg").innerHTML = [0, 1, 2]
          .map(
            (t) =>
              `<button data-i="${t}" aria-pressed="${t === i.active}">Build ${"ABC"[t]}</button>`,
          )
          .join("")),
          e("buildSeg")
            .querySelectorAll("button")
            .forEach(
              (e) =>
                (e.onclick = () => {
                  (t.Audio.click(),
                    (i.active = +e.dataset.i),
                    t.Save.write(),
                    this.pickMachine(s));
                }),
            ),
          (e("buildSummary").textContent = t.Garage.summary(s)));
      },
      pickDiff(e) {
        ((this.diff = e),
          (t.Save.data.last.diff = e),
          t.Save.write(),
          t.UI.renderSelect(this.sel, e));
      },
      showAll() {
        for (const view of Object.values(this.views))
          view.outer.visible = view.shadow.visible = true;
        for (const view of Object.values(this.mirrorViews || {}))
          view.outer.visible = view.shadow.visible = false;
      },
      setSetting(e, s) {
        const i = t.Save.data.settings;
        ((i[e] = s),
          t.Save.write(),
          t.UI.renderSettings(i, i.quality !== this.bootQuality));
      },
      setVolume(e, s) {
        ((t.Save.data.settings[e] = s),
          t.Save.write(),
          t.Audio.setVolume({ [e]: s }));
      },
      startAttract() {
        document.body.classList.remove("two-player");
        this.cupMode = false;
        this.tactician2 = null;
        t.Phys.Arena.setArena?.("tokyo");
        this.stage?.setArena?.("tokyo");
        ((this.match = new t.Match(t.MACHINES.meteor, t.MACHINES.ox)),
          this.match.startRound(),
          (this.brains = [
            new t.Brain(this.match.f[0], this.match.f[1], "pro"),
            new t.Brain(this.match.f[1], this.match.f[0], "pro"),
          ]));
        for (const t in this.views) this.views[t].applyVis({});
        (this.bindViews(),
          (this.attract = !0),
          (this.attractEnd = 0),
          this.stage.setScreen(
            "CRUSH GEAR",
            "CHAMPIONSHIP",
            "#427bdf",
            "#ff623c",
          ));
      },
      bindViews() {
        this.workshop.setViews(this.views, this.stage.scene);
        const [f0, f1] = this.match.f;
        const same = f0.def.id === f1.def.id;
        const scene = this.stage.scene;
        if (same && !this.mirrorViews[f1.def.id]) {
          this.mirrorViews[f1.def.id] = new t.GearView(
            t.MACHINES[f1.def.id],
            scene,
          );
          this.mirrorBays[f1.def.id] = new t.LaunchBay(
            t.MACHINES[f1.def.id],
            scene,
          );
          this.mirrorTrails[f1.def.id] = i[f1.def.model].map(() =>
            this.fx.addTrail(0xff5a36, 0.16, 16),
          );
        }
        this.pv = this.views[f0.def.id];
        this.ev = same ? this.mirrorViews[f1.def.id] : this.views[f1.def.id];
        this.pv.reset();
        this.ev.reset();
        this.fx.clearTrails();
        for (const view of Object.values(this.views))
          view.outer.visible = view.shadow.visible = false;
        for (const view of Object.values(this.mirrorViews || {}))
          view.outer.visible = view.shadow.visible = false;
        this.pv.outer.visible = this.pv.shadow.visible = true;
        this.ev.outer.visible = this.ev.shadow.visible = true;
        for (const b of Object.values(this.bays)) b.setVisible(!1);
        for (const b of Object.values(this.mirrorBays || {})) b.setVisible(!1);
        const bay0 = this.bays[f0.def.id];
        const bay1 = same ? this.mirrorBays[f1.def.id] : this.bays[f1.def.id];
        this.sideBays = [bay0, bay1];
        this.sideTrails = [
          this.trails[f0.def.id],
          same ? this.mirrorTrails[f1.def.id] : this.trails[f1.def.id],
        ];
        this.sideBays.forEach((s, e) => {
          (s.place(this.stage.stations[e]), s.rest(), s.setVisible(!0));
        });
      },
      startCupBout() {
        const bout = t.Cup?.currentBout();
        if (!bout) return;
        this.sel = t.Cup.playerId;
        this.spectator = false;
        this.twoPlayer = false;
        this.diff = bout.diff;
        this.startMatch(bout);
      },
      startMatch(cupBout = null) {
        this.signatureCard.close();
        (t.Audio.init(), t.UI.clearMoments(), t.UI.show(null));
        this.cupMode = Boolean(cupBout);
        const arenaId = cupBout ? cupBout.arenaId : this.arena || "tokyo";
        t.Phys.Arena.setArena?.(arenaId);
        this.stage?.setArena?.(arenaId);
        const twoP = Boolean(this.twoPlayer && !this.spectator && !cupBout);
        const rival =
          !twoP && !this.spectator && !cupBout ? this.challengedRival : null;
        const e = t.defFor(this.sel);
        const p2Id = cupBout
          ? cupBout.rivalId
          : twoP
            ? this.sel2
            : rival
              ? rival.machineId
              : t.MACHINE_ORDER.find((id) => id !== this.sel);
        const s = cupBout
          ? t.applyBuild(t.MACHINES[p2Id], cupBout.loadout)
          : rival
            ? t.applyBuild(t.MACHINES[p2Id], rival.loadout)
            : twoP
              ? t.applyBuild(t.MACHINES[p2Id], t.Save.build(p2Id))
              : t.applyBuild(t.MACHINES[p2Id], t.stockBuild());
        this.match = new t.Match(e, s);
        this.stage.setSession(this.session);
        this.attract = !1;
        this.bindViews();
        this.pv.applyVis(e.vis);
        this.ev.applyVis(
          e.id === s.id
            ? { ...s.vis, glow: 0xff5a36 }
            : cupBout || rival || twoP
              ? s.vis
              : {},
        );
        const aiDiff = cupBout ? cupBout.diff : this.diff;
        this.tactician = new t.Tactician(
          this.match.f[0],
          this.match.f[1],
          this.spectator ? aiDiff : "pro",
          { auto: this.spectator },
        );
        this.tactician2 = twoP
          ? new t.Tactician(this.match.f[1], this.match.f[0], "pro", {
              auto: false,
            })
          : null;
        this.brain = new t.Tactician(
          this.match.f[1],
          this.match.f[0],
          aiDiff,
          { auto: true },
        );
        document.body.classList.toggle("two-player", twoP);
        ((this.matchStats = [0, 1].map(() => ({
          landed: 0,
          dealt: 0,
          parries: 0,
          finishers: 0,
          topImpact: 0,
        }))),
          t.UI.setupHUD([e, s]),
          t.UI.rounds(this.match),
          this.stage.setScreen(
            `${e.name}`,
            cupBout
              ? `${cupBout.stageName}  \xb7  vs ${s.name}`
              : twoP
                ? `vs ${s.name}  \xb7  2P LOCAL`
                : rival
                  ? `vs ${rival.name}  \xb7  CHALLENGE`
                  : `vs ${s.name}  \xb7  ${t.DIFFICULTY[this.diff].label}`,
            e.palette.ui,
            s.palette.ui,
          ),
          t.Audio.startMusic(1),
          this.startRound(!0));
      },
      startRound(s) {
        const i = this.match;
        this.tracks.clear();
        this.debris?.clear();
        this.halfDamaged = [new Set(), new Set()];
        (s ? i.startRound() : i.nextRound(),
          (this.tracks.mesh.visible = true),
          this.brain.reset(),
          this.tactician.reset(),
          this.tactician2?.reset(),
          this.bindViews(),
          (this.acc = 0),
          (this.timeScale = 1),
          (this.hitstop = 0),
          (this.slowT = 0),
          (this.coachT = 0),
          t.UI.rounds(i),
          t.UI.hud(i, 0),
          (e("hud").hidden = !1),
          this.cam.cut(),
          this.beginRelease(s));
      },
      fakeFighter(t) {
        const e = t.def;
        return {
          def: e,
          b: { x: 0, y: 0, z: 0, a: 0, vx: 0, vz: 0, w: 0, air: !1 },
          state: "drive",
          t: 0,
          special: 0,
          alive: !0,
          parts: Object.assign({}, e.parts),
          throttle: 0,
          stability: e.stability.max,
          sp: null,
          attacking: !1,
          guardT: 9,
          downDir: 1,
        };
      },
      beginRelease(s) {
        const i = this.match,
          a = !!t.Save.data.coach.release,
          h = (this.rel = {
            t: 0,
            full: s && !a,
            skippable: true,
            g: [],
            shot: null,
            counted: 0,
          });
        this.launchBonus = null;
        this.launchUI = this.spectator
          ? null
          : { clock: 0, val: 0.5, lane: "center", locked: false };
        const prompt = e("launchPrompt");
        if (prompt) {
          prompt.hidden = Boolean(this.spectator);
          this.selectLaunchLane("center");
          const needle = e("launchNeedle");
          if (needle) needle.style.left = "50%";
        }
        ((h.T = h.full
          ? { throw0: 0.95, throw1: 2.15, faceoff: 3.5, count: 3.85, go: 5.05 }
          : { throw0: 0.1, throw1: 0.1, faceoff: 1.55, count: 1.7, go: 2.85 }),
          (this.state = "release"),
          this.setControls(!1),
          t.Input.clear(),
          e("skip").classList.toggle("on", h.skippable),
          i.f.forEach((t, e) => {
            const s = this.sideBays?.[e] || this.bays[t.def.id];
            (s.hold(),
              (h.g[e] = {
                f: t,
                O: s,
                phase: "held",
                t: 0,
                ff: this.fakeFighter(t),
                from: new THREE.Vector3(),
                to: new THREE.Vector3(t.b.x, 0, t.b.z),
                aT: t.b.a,
              }));
          }),
          s || t.UI.announce("ROUND " + i.round, null, 1100));
      },
      skipRelease() {
        const s = this.rel;
        if (s && s.skippable && !(s.t >= s.T.count)) {
          for (const t of s.g)
            ((t.phase = "landed"),
              (t.t = 1),
              (t.ff.b.x = t.to.x),
              (t.ff.b.z = t.to.z),
              (t.ff.b.y = 0),
              (t.ff.b.a = t.aT),
              (t.ff.b.air = !1),
              t.O.rest());
          ((s.t = s.T.count),
            t.UI.nameCard(null, !1),
            e("skip").classList.remove("on"),
            e("launchPrompt") && (e("launchPrompt").hidden = true),
            this.cam.cut());
        }
      },
      tickRelease(s, i) {
        const a = this.rel,
          h = a.T,
          o = (this.match, this.now);
        let n, r;
        if (this.launchUI && !this.launchUI.locked && !this.spectator) {
          this.launchUI.clock += s * 1.45;
          const phase = this.launchUI.clock % 2;
          this.launchUI.val = phase <= 1 ? phase : 2 - phase;
          const needle = e("launchNeedle");
          if (needle) needle.style.left = (this.launchUI.val * 100).toFixed(1) + "%";
        }
        ((a.t += s),
          a.g.forEach((e, n) => {
            const r = e.ff,
              c = r.b,
              d = e.f.def;
            if (
              ("held" === e.phase &&
                a.t >= (n ? h.throw1 : h.throw0) &&
                (e.O.throwIt(), (e.phase = "winding")),
              e.O.update(s, o),
              ("held" !== e.phase && "winding" !== e.phase) ||
                (e.O.gripWorld(this.tmpV),
                "winding" === e.phase && e.O.released
                  ? (e.from.copy(this.tmpV),
                    (e.from.y = Math.max(e.from.y - 0.45, 1)),
                    (e.phase = "flight"),
                    (e.t = 0),
                    t.Audio.launch(),
                    t.UI.nameCard(null, !1),
                    t.UI.call(
                      n,
                      d.pilot,
                      d.calls.launch || d.name + ", go!",
                      900,
                    ))
                  : ((c.x = this.tmpV.x),
                    (c.y = this.tmpV.y - 0.45),
                    (c.z = this.tmpV.z),
                    (c.a = e.O.station.yaw),
                    (c.air = !1))),
              "flight" === e.phase)
            ) {
              e.t += s;
              const a = Math.min(1, e.t / 0.85),
                h = "meteor" === d.model ? 2 : 0.22;
              if (
                ((c.x = e.from.x + (e.to.x - e.from.x) * a),
                (c.z = e.from.z + (e.to.z - e.from.z) * a),
                (c.y = e.from.y * (1 - a) + 4.6 * a * (1 - a)),
                (c.a = e.aT + h * Math.PI * a * (1 - a) * (n ? -1 : 1)),
                (c.air = !0),
                a >= 1)
              ) {
                ((e.phase = "landed"),
                  (e.t = 0),
                  (c.y = 0),
                  (c.a = e.aT),
                  (c.air = !1),
                  this.tmpV.set(e.to.x, 0.1, e.to.z),
                  this.fx.ring(this.tmpV, d.palette.glow, 4.5, 0.5),
                  this.fx.sparks(this.tmpV, 26, 16765562, 6));
                for (let t = 0; t < 6; t++)
                  this.fx.smoke(this.tmpV, 8224648, 1.2);
                (t.Audio.wall(10),
                  this.cam.kick(0.35, i),
                  this.stage.cheer(0.6),
                  t.Audio.cheer(0.2));
              }
            }
            if ("landed" === e.phase) {
              ((e.t += s),
                (c.y = e.t < 0.3 ? 0.5 * Math.sin((Math.PI * e.t) / 0.3) : 0));
              const t = a.t > h.faceoff;
              ((r.throttle = t ? 0.6 + 0.4 * Math.sin(0.02 * o) : 0.2),
                (c.air = t && Math.sin(0.015 * o) > 0.2),
                t &&
                  Math.random() < 0.12 &&
                  (this.tmpV.set(
                    c.x - 1.2 * Math.sin(c.a),
                    0.2,
                    c.z - 1.2 * Math.cos(c.a),
                  ),
                  this.fx.smoke(this.tmpV, 9079440, 0.7)));
            }
          }),
          this.pv.update(s, a.g[0].ff, this.fx, o),
          this.ev.update(s, a.g[1].ff, this.fx, o),
          a.g.forEach((t, e) => {
            "flight" === t.phase &&
              (e ? this.ev : this.pv).tilt.rotation.set(
                "meteor" === t.f.def.model ? 0.25 : 0.3 * Math.sin(9 * t.t),
                0,
                0.15 * Math.sin(7 * t.t),
              );
          }));
        const c = (t) =>
          this.tmpV.set(t.ff.b.x, t.ff.b.y + 0.4, t.ff.b.z).clone();
        if (a.full && a.t < 0.55)
          ((n = { shot: "establish", u: a.t / 0.55 }), (r = "est"));
        else if (a.full && a.t < h.faceoff) {
          const e = a.t < h.throw1 - 0.15 ? 0 : 1,
            s = a.g[e];
          "held" === s.phase || "winding" === s.phase
            ? ((n = { shot: "launchDetail", focus: s.ff, introT: a.t % 1.15 }),
              (r = "own" + e),
              a.shot !== r && t.UI.nameCard(s.f.def, !0))
            : ((n = {
                shot: "throwcam",
                owner: s.O,
                target:
                  "flight" === s.phase
                    ? c(s)
                    : new THREE.Vector3(s.to.x, 0.5, s.to.z),
              }),
              (r = "thr" + e));
        } else
          a.t < h.faceoff
            ? ((n = { shot: "establish", u: 0.55 + (0.45 * a.t) / h.faceoff }),
              (r = "est2"))
            : ((n = {
                shot: "faceoff",
                u: Math.min(1, (a.t - h.faceoff) / (h.go - h.faceoff)),
              }),
              (r = "face"));
        (a.shot !== r && (a.shot && this.cam.cut(), (a.shot = r)),
          (n.portrait = this.portrait),
          (n.shakeScale = i),
          this.cam.update(s, n));
        const d = [h.count, h.count + 0.38, h.count + 0.76];
        for (; a.counted < 3 && a.t >= d[a.counted]; )
          (0 === a.counted &&
            (this.setControls(!0),
            e("skip").classList.remove("on"),
            e("launchPrompt") && (e("launchPrompt").hidden = true),
            t.UI.nameCard(null, !1)),
            t.UI.announce(String(3 - a.counted), null, 330, "count"),
            t.Audio.beep(!1),
            a.counted++);
        a.t >= h.go &&
          (e("launchPrompt") && (e("launchPrompt").hidden = true),
          t.UI.announce("GEAR FIGHT!", null, 800, "go"),
          t.Audio.beep(!0),
          this.stage.cheer(0.8),
          t.Audio.cheer(0.25),
          t.Save.data.coach.release ||
            ((t.Save.data.coach.release = !0), t.Save.write()),
          this.bindViews(),
          (this.state = "fight"),
          t.UI.syncDeck?.(),
          this.applyLaunchBonus(),
          this.coachIntro());
      },
      skipIntro() {
        this.skipRelease();
      },
      beginRoundIntro() {
        (e("launchPrompt") && (e("launchPrompt").hidden = true),
          (this.state = "roundIntro"),
          (this.riT = 0),
          (this.riStage = 0),
          this.cam.cut(),
          t.UI.nameCard(null, !1),
          e("skip").classList.remove("on"),
          t.UI.announce("ROUND " + this.match.round, null, 900),
          t.Audio.beep(!1),
          this.setControls(!0));
      },
      setControls(visible) {
        e("pauseBtn").hidden = !visible;
      },
      inBattle() {
        return (
          "fight" === this.state ||
          "release" === this.state ||
          "roundEnd" === this.state
        );
      },
      endBattleUI() {
        ((e("hud").hidden = !0),
          e("launchPrompt") && (e("launchPrompt").hidden = !0),
          e("battleDeckP2") && (e("battleDeckP2").hidden = !0),
          document.body.classList.remove("two-player"),
          this.setControls(!1),
          t.UI.clearMoments(),
          t.Input.clear(),
          this.fx.showMarker(!1),
          this.fx.lightning(!1, [], new THREE.Vector3()),
          t.Audio.startMusic(0.3));
      },
      pause() {
        if (this.inBattle()) {
          this.signatureCard.close();
          t.Audio.quiet();
        }
        this.inBattle() &&
          ((this.pausedFrom = this.state),
          (this.state = "paused"),
          t.Input.clear(),
          (this.backTo = "pause"),
          t.UI.show("pause"));
      },
      resume() {
        ("paused" !== this.state && "pause" !== t.UI.current) ||
          (t.UI.show(null),
          (this.state = this.pausedFrom || "fight"),
          (this.last = performance.now()),
          t.Input.clear());
      },
      onAction(type, key) {
        if (key === "KeyP" || key === "Escape" || key === "start") {
          if (this.state === "paused" && t.UI.current === "pause")
            this.resume();
          else this.pause();
          return;
        }
        if (this.state === "release") {
          if (!this.spectator && this.launchUI && !this.launchUI.locked) {
            if (key === "KeyA" || key === "ArrowLeft") {
              this.selectLaunchLane(
                this.launchUI.lane === "right" ? "center" : "left",
              );
              return;
            }
            if (key === "KeyD" || key === "ArrowRight") {
              this.selectLaunchLane(
                this.launchUI.lane === "left" ? "center" : "right",
              );
              return;
            }
            if (key === "Space" || key === "Enter" || type === "padbtn") {
              this.lockInteractiveLaunch();
              return;
            }
          } else if (key === "Space" || key === "Enter" || type === "padbtn") {
            this.skipRelease();
            return;
          }
        }
        if (type === "padbtn") this.issueCommand(key);
        if (key === "KeyM") {
          const settings = t.Save.data.settings;
          this.savedMaster = settings.master || this.savedMaster || 0.8;
          this.setVolume("master", settings.master ? 0 : this.savedMaster);
          t.UI.renderSettings(settings, settings.quality !== this.bootQuality);
          t.UI.toast(settings.master ? "Sound on" : "Muted");
        }
      },
      resize() {
        const t = innerWidth,
          e = innerHeight;
        ((this.portrait = e > 1.05 * t),
          this.stage.resize(t, e, this.portrait));
      },
      frame(e) {
        requestAnimationFrame((t) => this.frame(t));
        const frameMs = e - this.last;
        let s = frameMs / 1e3;
        if (!document.hidden && this.state === "fight")
          this.adaptResolution(frameMs);
        ((this.last = e),
          s > 0 || (s = 0),
          (s = Math.min(s, 0.32)),
          (this.now = e));
        try {
          if (document.hidden) return;
          t.Input.poll();
          if (this.state === "title") {
            t.Audio.frame(s, null, false);
            return;
          }
          this.tracks.mesh.visible =
            this.state === "fight" || this.state === "roundEnd";
          // Presentation springs and replay sampling advance between slow displays.
          // Fixed-step collision work remains in simulate(), with a bounded catch-up.
          const steps = Math.max(1, Math.ceil(s / 0.05));
          const interval = s / steps;
          for (let step = 0; step < steps; step++) {
            this.now = e - (steps - 1 - step) * interval * 1000;
            this.tick(interval);
          }
        } catch (e) {
          (console.error(e),
            this.crashed ||
              ((this.crashed = !0),
              t.UI.toast("Something went wrong: " + e.message)));
        }
        const showroom = this.state === "garage" || this.state === "select";
        this.stage.render(
          showroom ? this.workshop.scene : this.stage.scene,
          this.stage.camera,
        );
      },
      adaptResolution(ms) {
        // Evaluate in windows. Fast and slow thresholds differ to avoid oscillation.
        this.frameCount = (this.frameCount || 0) + 1;
        this.frameSum = (this.frameSum || 0) + Math.min(250, ms);
        if (this.frameCount < 30) return;
        const mean = this.frameSum / this.frameCount;
        this.frameSum = this.frameCount = 0;
        const renderer = this.stage.renderer;
        const ratio = renderer.getPixelRatio();
        const floor = Math.min(this.nativeRatio, 0.66);
        const next =
          mean > 32
            ? Math.max(floor, ratio * 0.86)
            : mean < 17
              ? Math.min(this.nativeRatio, ratio + 0.08)
              : ratio;
        if (Math.abs(next - ratio) > 0.005) {
          renderer.setPixelRatio(next);
          this.stage.postfx?.setSize(innerWidth, innerHeight);
        }
      },
      tick(e) {
        const s = this.state,
          i = this.match,
          a = t.Save.data.settings,
          h = n[a.shake];
        if ("paused" !== s) {
          if ("select" === s || "garage" === s) {
            let s = this.showcase[this.sel];
            if (this.benchRun) {
              if (this.benchRun.step(e)) s = this.benchRun.actor;
              else {
                this.benchRun = null;
                this.views[this.sel].reset();
              }
            }
            return (
              (s.special = 100),
              this.views[this.sel].update(e, s, this.fx, this.now),
              this.cam.update(e, {
                shot: "select",
                portrait: this.portrait,
                shakeScale: h,
              }),
              this.fx.update(e),
              this.stage.update(e),
              void t.Audio.frame(e, null, !1)
            );
          }
          if ("title" === s || "howto" === s || "settings" === s)
            return (
              this.attract && this.simulate(e, !0),
              this.renderViews(e),
              this.updateBays(e),
              this.cam.update(e, {
                shot: "title",
                portrait: this.portrait,
                shakeScale: 0,
              }),
              this.debris?.update(e, this.fx),
              this.fx.update(e),
              this.stage.update(e),
              void t.Audio.frame(e, null, !1)
            );
          if ("results" === s)
            return (
              this.updateBroadcastLoop(e),
              this.renderViews(e),
              this.updateBays(e),
              this.cam.update(e, {
                shot: "results",
                focus: this.resultFocus,
                portrait: this.portrait,
                shakeScale: h,
              }),
              this.debris?.update(e, this.fx),
              this.fx.update(e),
              this.stage.update(e),
              void t.Audio.frame(e, i.f, !1)
            );
          if ("release" === s)
            return (
              this.tickRelease(e, h),
              this.debris?.update(e, this.fx),
              this.fx.update(e),
              this.stage.update(e),
              void t.Audio.frame(e, i.f, !1)
            );
          if ("intro" === s) {
            if (((this.introT += e), i.f[this.introIdx], this.introT > 2.1)) {
              if (((this.introT = 0), this.introIdx++, this.introIdx > 1))
                return void this.beginRoundIntro();
              (t.UI.nameCard(i.f[1].def, !0), this.cam.cut());
            }
            return (
              this.renderViews(e),
              this.cam.update(e, {
                shot: "intro",
                focus: i.f[this.introIdx],
                introT: this.introT / 2.1,
                portrait: this.portrait,
                shakeScale: h,
              }),
              this.debris?.update(e, this.fx),
              this.fx.update(e),
              this.stage.update(e),
              void t.Audio.frame(e, i.f, !1)
            );
          }
          if ("roundIntro" === s)
            return (
              (this.riT += e),
              0 === this.riStage &&
                this.riT > 1 &&
                ((this.riStage = 1),
                t.UI.announce("GEAR FIGHT!", null, 800, "go"),
                t.Audio.beep(!0),
                this.stage.cheer(0.8),
                t.Audio.cheer(0.25)),
              this.riT > 1.6 &&
                ((this.state = "fight"),
                t.UI.syncDeck?.(),
          this.applyLaunchBonus(),
                this.coachIntro()),
              this.renderViews(e),
              this.frameCam(e, h),
              this.debris?.update(e, this.fx),
              this.fx.update(e),
              this.stage.update(e),
              t.Audio.frame(e, i.f, !0),
              t.UI.hud(i, e)
            );
          (this.simulate(e, !1),
            this.renderViews(e),
            i.f.forEach((fighter) => this.tracks.sample(fighter)),
            this.frameCam(e, h),
            this.updateBays(e),
            this.debris?.update(e, this.fx),
            this.fx.update(e),
            this.stage.update(e),
            t.Audio.frame(e, i.f, !0),
            this.refreshBattleHUD(i, e),
            this.edgeWarning(),
            "fight" === this.state && this.coachTick(e));
        } else this.renderViews(0);
      },
      refreshBattleHUD(match, dt) {
        this.hudElapsed = (this.hudElapsed || 0) + dt;
        if (this.hudElapsed < 1 / 24) return;
        t.UI.hud(match, this.hudElapsed);
        this.stage.scoreboard(match);
        this.hudElapsed = 0;
      },
      simulate(e, i) {
        const a = this.match,
          [h, o] = a.f;
        let n = 1;
        for (const t of a.f)
          if (t.sp) {
            const e = t.sp.phase;
            n =
              "meteorDrop" === t.sp.kind
                ? Math.min(
                    n,
                    { wind: 0.8, rise: 0.6, aim: 0.42, dive: 0.85 }[e] || 1,
                  )
                : Math.min(n, "wind" === e ? 0.7 : 1);
          }
        if (
          (this.slowT > 0 &&
            ((this.slowT -= e), (n = Math.min(n, this.slowK || 0.35))),
          (this.timeScale += (n - this.timeScale) * Math.min(1, 12 * e)),
          this.hitstop > 0)
        )
          return void (this.hitstop -= e);
        this.acc += e * this.timeScale;
        let c = 0;
        for (; this.acc >= s.DT && c < 16; ) {
          let e, h;
          if (
            ((this.acc -= s.DT),
            c++,
            i
              ? ((e = this.brains[0].think(s.DT)),
                (h = this.brains[1].think(s.DT)))
              : "fight" === this.state
                ? ((e = this.playerInput()),
                  (h = this.tactician2
                    ? this.tactician2.think(s.DT)
                    : this.brain.think(s.DT)))
                : ((e = r), (h = r)),
            a.world.step(s.DT, e, h),
            "roundEnd" === this.state &&
              a.roundResult &&
              null !== a.roundResult.winner)
          ) {
            const e = a.f[a.roundResult.winner].b;
            if ("out" !== a.f[a.roundResult.winner].state) {
              ((e.vx *= 0.94), (e.vz *= 0.94), (e.w *= 0.94));
              const s = t.Phys.Arena.clampIn(e.x, e.z, t.Phys.Arena.R - 0.6);
              ((e.x = s[0]), (e.z = s[1]));
            }
          }
          if ("fight" === this.state || (i && !(this.attractEnd > 0))) {
            const t = a.check(s.DT);
            t && (i ? this.attractRoundOver() : this.roundOver(t));
          }
        }
        (c >= 16 && (this.acc = 0),
          this.handleEvents(i),
          "roundEnd" === this.state &&
            ((this.endT += e), this.endT > 2.8 && this.afterRound()),
          i &&
            this.attractEnd > 0 &&
            ((this.attractEnd -= e),
            this.attractEnd <= 0 &&
              (a.startRound(),
              this.brains.forEach((t) => t.reset()),
              this.bindViews())));
      },
      attractRoundOver() {
        (this.attractEnd <= 0 && (this.attractEnd = 2.5),
          (this.match.roundResult = null),
          (this.match.world.fighting = !1));
      },
      playerInput() {
        return this.tactician.think(s.DT);
      },
      roundOver(e) {
        this.signatureCard.close();
        this.stage.scoreboard(this.match);
        const s = this.match;
        ((this.state = "roundEnd"),
          (this.endT = 0),
          (this.slowT = 1.1),
          (this.slowK = 0.3),
          s.f.forEach((t, e) => {
            const s = this.matchStats[e];
            ((s.landed += t.stats.landed),
              (s.dealt += t.stats.dealt),
              (s.parries += t.stats.parries),
              (s.finishers += t.stats.finishers),
              (s.topImpact = Math.max(s.topImpact, t.stats.topImpact)));
          }));
        const i = null === e.winner ? s.f[0] : s.f[1 - e.winner];
        this.koFocus = i;
        const a = null === e.winner ? null : s.f[e.winner],
          h = {
            ringout: "RING OUT!",
            crush: "CRUSHED!",
            flip: "FLIPPED!",
            pinned: "PINNED!",
            decision: "TIME!",
            double: "DOUBLE K.O.",
            draw: "DRAW",
          }[e.reason],
          o = a
            ? "crush" === e.reason && e.part
              ? `${i.def.name} lost its ${t.UI.PART[e.part]}`
              : `${a.def.name} takes round ${e.round}`
            : "Nobody scores this round";
        if ((t.UI.announce(h, o, 2400, "ko", e.reason), a)) {
          const t = this.bayOf(a.side),
            e = this.bayOf(i.side);
          t?.react(1);
          e?.react(0.2);
        }
        (t.Audio.ko(),
          t.Haptics?.play("ko"),
          t.Audio.cheer(0.45),
          this.stage.cheer(1.5),
          a &&
            setTimeout(() => {
              "roundEnd" === this.state &&
                t.UI.call(a.side, a.def.pilot, "That round is mine!", 1200);
            }, 700));
      },
      afterRound() {
        const e = this.match;
        t.UI.rounds(e);
        if (this.sideBays) for (const b of this.sideBays) b.rest();
        else for (const t of e.f) this.bays[t.def.id].rest();
        e.over ? this.finishMatch() : this.startRound(!1);
      },
      updateBroadcastLoop(dt) {
        if (
          !this.spectator ||
          !this.continuousBroadcast ||
          this.nextBroadcastIn <= 0
        )
          return;
        const previous = Math.ceil(this.nextBroadcastIn);
        this.nextBroadcastIn = Math.max(0, this.nextBroadcastIn - dt);
        const seconds = Math.ceil(this.nextBroadcastIn);
        if (seconds !== previous)
          dispatchEvent(
            new CustomEvent("gear-broadcast", { detail: { seconds } }),
          );
        if (seconds === 0)
          queueMicrotask(() => {
            if (!this.continuousBroadcast || this.state !== "results") return;
            this.sel = t.MACHINE_ORDER.find((id) => id !== this.sel);
            this.startMatch();
          });
      },
      finishMatch() {
        this.nextBroadcastIn =
          this.spectator && this.continuousBroadcast ? 6 : 0;
        if (this.spectator) {
          const bouts = this.broadcastResults || (this.broadcastResults = []);
          bouts.push({
            winner: this.match.f[this.match.matchWinner].def.id,
            score: this.match.wins.slice(),
          });
          if (bouts.length > 16) bouts.shift();
        }
        const s = new Set(t.unlockedBy(t.Save.career())),
          i = this.match,
          a = 0 === i.matchWinner,
          h = t.Save.data.record,
          o = this.sel;
        this.newParts = [];
        if (!this.spectator && !this.twoPlayer) {
          ((h.by[o] = h.by[o] || { wins: 0, losses: 0 }),
            a
              ? (h.wins++,
                h.streak++,
                (h.best = Math.max(h.best, h.streak)),
                h.by[o].wins++)
              : (h.losses++, (h.streak = 0), h.by[o].losses++));
          const n = t.Save.data.career,
            r = this.matchStats[0];
          (n.matches++,
            (n.parries += r.parries),
            (n.finishers += r.finishers),
            a &&
              ("meteor" === o && n.winsMeteor++,
              "ox" === o && n.winsOx++,
              "mirage" === o && (n.winsMirage = (n.winsMirage || 0) + 1),
              "vortex" === o && (n.winsVortex = (n.winsVortex || 0) + 1),
              "rookie" !== this.diff && n.winsPro++,
              "champion" === this.diff && n.winsChampion++));
          for (const t of i.history)
            0 === t.winner &&
              ("ringout" === t.reason
                ? n.ringoutRounds++
                : "crush" === t.reason
                  ? n.crushRounds++
                  : "flip" === t.reason && n.flipRounds++);
          if (this.cupMode) {
            t.Cup?.recordResult(a);
            if (t.Cup?.won) n.cupsWon = (n.cupsWon || 0) + 1;
          }
          ((this.newParts = t
            .unlockedBy(t.Save.career())
            .filter((t) => !s.has(t))
            .map((e) => t.PARTS[e])),
            t.Save.write());
        }
        const nextBtn = e("cupNextBtn"),
          rematchBtn = e("rematchBtn");
        if (nextBtn) {
          nextBtn.hidden = !this.cupMode;
          if (this.cupMode) {
            nextBtn.textContent =
              t.Cup?.won || t.Cup?.lost
                ? "View Cup Standing"
                : `Next Bout (${(t.Cup?.index || 0) + 1}/3)`;
          }
        }
        if (rematchBtn) rematchBtn.hidden = Boolean(this.cupMode);
        ((this.state = "results"),
          (this.resultFocus = i.f[null === i.matchWinner ? 0 : i.matchWinner]),
          (e("hud").hidden = !0),
          this.setControls(!1),
          t.UI.clearMoments(),
          this.fx.showMarker(!1),
          t.UI.results(this, i, a),
          t.UI.show("results"),
          t.Audio.jingle(a),
          t.Audio.startMusic(0.3),
          this.cam.cut());
      },
      handleEvents(e) {
        const s = this.match,
          i = s.world,
          a = this.fx,
          h = new THREE.Vector3(),
          o = e ? 0 : 1;
        for (const e of i.events) {
          const i = null != e.who ? s.f[e.who] : null;
          switch (e.type) {
            case "lock":
              this.stage.ignite();
              h.set(e.x, 0.34, e.z);
              a.sparks(h, 9, 0xffd58a, 2.5);
              if (o) {
                t.Audio.clang(3, 260);
                this.stage.cheer(0.25);
              }
              break;
            case "lock_release":
              h.set(e.x, 0.21, e.z);
              a.smoke(h, 0x9a9389, 0.55);
              break;
            case "impact": {
              if (e.dmg >= 9) this.stage.ignite();
              h.set(e.x, 0.45, e.z);
              const i = s.f[e.attacker],
                defIdx = 1 - e.attacker,
                def = s.f[defIdx],
                defColors = [
                  def.def.palette.main,
                  def.def.palette.accent,
                  def.def.palette.glow,
                ],
                dir = { x: e.x - i.b.x, z: e.z - i.b.z },
                r = e.finisher ? 30 : Math.max(1.4 * e.dmg, e.strength);
              if (this.debris) {
                if (e.finisher && !e.glancing) {
                  this.debris.burst(h, 24, defColors, {
                    speed: 10.5,
                    scale: 1.25,
                    emberRatio: 0.45,
                    dir,
                  });
                } else if (e.dmg >= 7) {
                  this.debris.burst(h, Math.min(16, Math.round(e.dmg * 0.9)), defColors, {
                    speed: 7.2,
                    emberRatio: 0.3,
                    dir,
                  });
                }
                const damagedSet = this.halfDamaged?.[defIdx];
                if (damagedSet) {
                  for (const part of ["weapon", "cover", "wheels"]) {
                    if (
                      !damagedSet.has(part) &&
                      def.parts[part] / def.def.parts[part] <= 0.5
                    ) {
                      damagedSet.add(part);
                      this.debris.burst(h, 14, defColors, {
                        speed: 8.5,
                        scale: 1.15,
                        emberRatio: 0.2,
                        dir,
                      });
                    }
                  }
                }
              }
              if (
                (a.impact(
                  h,
                  r,
                  e.finisher
                    ? i.def.palette.glow
                    : e.guarded
                      ? 10479871
                      : 16765562,
                  {
                    finisher: e.finisher && !e.glancing,
                    guarded: e.guarded,
                    glancing: e.glancing,
                    direction: dir,
                  },
                ),
                !o)
              )
                break;
              if (
                (t.Audio.clang(r, i.def.mass > 1.3 ? 330 : 470),
                e.finisher && !e.glancing
                  ? (t.Audio.boom(),
                    t.Haptics?.play("finisher"),
                    (this.hitstop = 0.14),
                    (this.slowT = 0.7),
                    (this.slowK = 0.3),
                    this.stage.postfx?.pulse(1.0),
                    t.UI.whiteout(0.55),
                    setTimeout(() => t.UI.whiteout(0), 90),
                    this.cam.kick(1, n[t.Save.data.settings.shake]),
                    t.UI.announce("DIRECT HIT!", null, 900, "finisher"))
                  : e.dmg > 10
                    ? ((this.hitstop = Math.min(0.11, 0.035 + 0.003 * e.dmg)),
                      t.Haptics?.play("impact"),
                      this.stage.postfx?.pulse(Math.min(0.75, e.dmg / 26)),
                      this.cam.kick(
                        Math.min(1, e.dmg / 24),
                        n[t.Save.data.settings.shake],
                      ))
                    : (e.dmg >= 7 &&
                        this.stage.postfx?.pulse(Math.min(0.75, e.dmg / 26)),
                      e.strength > 3 &&
                        this.cam.kick(
                          Math.min(0.4, e.strength / 30),
                          n[t.Save.data.settings.shake],
                        )),
                e.dmg > 6 &&
                  (this.stage.cheer(e.dmg / 30), t.Audio.cheer(e.dmg / 120)),
                e.dmg >= 2 && this.popup(e, e.attacker),
                e.dmg > 10)
              ) {
                const t = this.bayOf(e.attacker),
                  s = this.bayOf(1 - e.attacker);
                (t?.react(1), s?.react(0.5));
              }
              1 === e.attacker && e.dmg > 6 && this.coachFlag("hit");
              break;
            }
            case "parry": {
              (h.set(e.x, 0.5, e.z),
                a.flash(h, 10481919, 5, 0.25),
                a.ring(h, 10481919, 5, 0.45),
                a.sparks(h, 40, 12580607, 9),
                this.debris?.burst(h, 10, [0x9ff0ff, 0xffffff], {
                  speed: 8.5,
                  emberRatio: 0.65,
                }));
              const s = this.viewOf(e.by);
              if ((s && (s.flash = 1), !o)) break;
              (t.Audio.parry(),
                t.Haptics?.play("parry"),
                (this.hitstop = 0.12),
                this.stage.postfx?.pulse(0.65),
                this.cam.kick(0.5, n[t.Save.data.settings.shake]),
                t.UI.announce("PARRY!", null, 700, "parry"),
                this.stage.cheer(0.7),
                t.Audio.cheer(0.15));
              break;
            }
            case "call":
              o &&
                (t.UI.call(
                  e.who,
                  i.def.pilot,
                  e.text,
                  "parry" === e.kind ? 1e3 : 750,
                ),
                "strike" === e.kind
                  ? t.Audio.strike()
                  : "dodge" === e.kind
                    ? t.Audio.dodge()
                    : "spin" === e.kind && t.Audio.spin());
              break;
            case "guard":
              o && 0 === e.who && t.Audio.guard();
              break;
            case "spin_start":
              o && t.Audio.spin();
              break;
            case "special":
              (o &&
                (this.signatureCard.play(i.def),
                t.Audio.special(e.kind),
                this.stage.cheer(1),
                this.stage.postfx?.pulse(0.45),
                t.Audio.cheer(0.3),
                t.UI.whiteout(0.25),
                setTimeout(() => t.UI.whiteout(0), 80),
                this.cam.kick(0.25, n[t.Save.data.settings.shake])),
                h.set(i.b.x, 0.1, i.b.z),
                a.ring(h, i.def.palette.glow, 6, 0.6));
              break;
            case "launch":
              (h.set(i.b.x, 0.2, i.b.z), a.ring(h, 16751162, 4, 0.5));
              for (let t = 0; t < 6; t++) a.smoke(h, 7830405, 1.4);
              o && t.Audio.launch();
              break;
            case "dive":
              o && t.Audio.dive();
              break;
            case "charge":
              h.set(i.b.x, 0.2, i.b.z);
              for (let t = 0; t < 5; t++) a.smoke(h, 7170662, 1.2);
              o && t.Audio.launch();
              break;
            case "whiff":
              (h.set(e.x, 0.2, e.z), a.ring(h, 16777215, 3, 0.4));
              for (let t = 0; t < 6; t++) a.smoke(h, 8751250, 1.3);
              (a.sparks(h, 20, 16760944, 6),
                o &&
                  (t.Audio.whiff(),
                  t.UI.call(e.who, i.def.pilot, "Missed!", 800)));
              break;
            case "wallslam":
              (h.set(i.b.x, 0.5, i.b.z),
                a.impact(h, 20, 16769136, {}),
                this.debris?.burst(h, 14, [i.def.palette.main, 0xffaa44], {
                  speed: 7.5,
                  emberRatio: 0.35,
                }),
                o &&
                  (t.Audio.boom(),
                  t.Haptics?.play("impact"),
                  this.stage.postfx?.pulse(0.6),
                  this.cam.kick(0.7, n[t.Save.data.settings.shake]),
                  t.UI.call(e.who, i.def.pilot, "Argh, the barrier!", 900)));
              break;
            case "wall":
              (h.set(e.x, 0.4, e.z),
                a.sparks(
                  h,
                  0 | Math.min(24, 2 * e.strength),
                  16769696,
                  0.4 * e.strength,
                ),
                o &&
                  (t.Audio.wall(e.strength),
                  e.strength > 8 &&
                    this.cam.kick(
                      Math.min(0.5, e.strength / 30),
                      n[t.Save.data.settings.shake],
                    )));
              break;
            case "down":
              o &&
                (t.UI.announce("DOWN!", `${i.def.name} is open`, 900, "down"),
                t.Audio.cheer(0.2),
                this.stage.cheer(0.8));
              break;
            case "guardbreak":
              o && t.UI.announce("GUARD BREAK", null, 700, "down");
              break;
            case "crushed":
              (this.viewOf(e.who).detach(e.part),
                h.set(i.b.x, 0.6, i.b.z),
                a.impact(h, 26, 16756816, {}),
                this.debris?.burst(
                  h,
                  30,
                  [i.def.palette.main, i.def.palette.accent, i.def.palette.glow],
                  { speed: 11.5, scale: 1.35, emberRatio: 0.45 },
                ),
                o && (this.stage.postfx?.pulse(1.15), t.Haptics?.play("ko")));
              for (let t = 0; t < 8; t++) a.smoke(h, 2763306, 1.8);
              break;
            case "ringout":
              o && t.Audio.whiff();
          }
        }
        i.events.length = 0;
      },
      viewOf(t) {
        return 0 === t ? this.pv : this.ev;
      },
      bayOf(t) {
        return (
          this.sideBays?.[t] ||
          (this.match ? this.bays[this.match.f[t].def.id] : null)
        );
      },
      updateBays(t) {
        if (this.sideBays) {
          for (const b of this.sideBays) b.update(t, this.now);
        } else if (this.match) {
          for (const e of this.match.f) this.bays[e.def.id].update(t, this.now);
        }
      },
      popup(e, s) {
        const i = this.tmpV.set(e.x, 1, e.z).project(this.stage.camera);
        if (i.z > 1) return;
        const a = (0.5 * i.x + 0.5) * innerWidth,
          h = (0.5 * -i.y + 0.5) * innerHeight;
        let o = "";
        (e.finisher
          ? (o = e.glancing ? "Clipped" : "Direct hit")
          : e.guarded
            ? (o = "Blocked")
            : "side" === e.zone
              ? (o = "Side hit")
              : "rear" === e.zone && (o = "Rear hit"),
          t.UI.popup(
            a,
            h,
            Math.round(e.dmg),
            o,
            0 === s ? "mine" : "theirs",
            e.dmg,
          ));
      },
      renderViews(t) {
        const e = this.match;
        if (!e) return;
        const [s, h] = e.f,
          o = this.now;
        (this.pv.update(t, s, this.fx, o), this.ev.update(t, h, this.fx, o));
        let n = !1,
          r = !1;
        for (const [idx, [t, e]] of [
          [0, [s, this.pv]],
          [1, [h, this.ev]],
        ]) {
          e.outer.updateMatrixWorld(!0);
          const s = this.sideTrails?.[idx] || this.trails[t.def.id],
            h = i[t.def.model],
            c = t.alive
              ? Math.min(
                  1,
                  Math.max(0, (t.b.speed - 6) / 8) +
                    (t.attacking ? 0.7 : 0) +
                    ("dodge" === t.state ? 0.8 : 0),
                )
              : 0;
          if (
            (s.forEach((t, s) => this.fx.feedTrail(t, e.worldPoint(h[s]), c)),
            t.sp && "meteorDrop" === t.sp.kind)
          ) {
            ("aim" !== t.sp.phase && "dive" !== t.sp.phase) ||
              !t.sp.T ||
              ((n = !0),
              this.fx.showMarker(
                !0,
                t.sp.T[0],
                t.sp.T[1],
                Math.max(0.5, t.b.y),
                o,
                "dive" === t.sp.phase,
              ));
            const e = "wind" !== t.sp.phase;
            (this.fx.feedTrail(
              this.comet,
              new THREE.Vector3(t.b.x, t.b.y + 0.5, t.b.z),
              e ? 1 : 0,
            ),
              Math.random() < 0.6 &&
                this.fx.sparks(
                  new THREE.Vector3(t.b.x, t.b.y + 0.4, t.b.z),
                  2,
                  t.def.palette.glow,
                  3,
                ));
          }
          if (t.sp && "oxRampage" === t.sp.kind && "end" !== t.sp.phase) {
            r = !0;
            const s = a.map((t) => e.worldPoint(t));
            (this.fx.lightning(
              !0,
              s,
              new THREE.Vector3(
                t.b.x + 2.2 * Math.sin(t.b.a),
                0.6,
                t.b.z + 2.2 * Math.cos(t.b.a),
              ),
            ),
              Math.random() < 0.5 &&
                this.fx.smoke(e.worldPoint([0, 0.2, -1.2]), 8025453, 0.9));
          }
          t.skid > 4 &&
            Math.random() < 0.35 &&
            this.fx.smoke(new THREE.Vector3(t.b.x, 0.15, t.b.z), 9210502, 0.7);
        }
        (n || this.fx.showMarker(!1),
          r || this.fx.lightning(!1, [], null),
          e.f.some((t) => t.sp && "meteorDrop" === t.sp.kind) ||
            this.fx.feedTrail(
              this.comet,
              this.comet.pts[0] || new THREE.Vector3(),
              0,
            ));
      },
      frameCam(e, s) {
        const i = this.match,
          [a, h] = i.f;
        if ("roundEnd" === this.state && this.endT > 0.5)
          return void this.cam.update(e, {
            shot: "ko",
            focus: this.koFocus,
            portrait: this.portrait,
            shakeScale: s,
          });
        const o =
          h.sp && "end" !== h.sp.phase
            ? h
            : a.sp && "end" !== a.sp.phase
              ? a
              : null;
        this.cam.update(e, {
          shot: "fight",
          P: a,
          E: h,
          special: o,
          mode: t.Save.data.settings.camera,
          portrait: this.portrait,
          shakeScale: s,
        });
      },
      edgeWarning() {
        const e = this.match.f[0],
          s = t.Phys.Arena,
          i = s.dangerDist(e.b.x, e.b.z) - 2;
        if (!e.alive || i > 4) return void t.UI.vignette(0, 1);
        const a = s.nearestMouth(e.b.x, e.b.z),
          h = new THREE.Vector3(a[0], 0, a[1]).project(this.stage.camera);
        (t.UI.vignette(Math.min(0.85, (4 - i) / 4), h.x),
          i < 3 && this.coachFlag("edge"));
      },
      coachIntro() {
        this.coachT = 0;
        if (!this.spectator)
          this.coachOnce(
            "tactics",
            "Your gear drives itself. Choose Attack or Counter to change its approach.",
            3600,
          );
      },
      coachOnce(e, s, i) {
        const a = t.Save.data.coach;
        return (
          !a[e] && ((a[e] = !0), t.Save.write(), t.UI.coach(s, i || 4200), !0)
        );
      },
      coachFlag(t) {
        ((this.pendingCoach = this.pendingCoach || {}),
          (this.pendingCoach[t] = !0));
      },
      coachTick(dt) {
        if (this.spectator) return;
        this.coachT += dt;
        if (this.coachT > 6 && this.tactician.signatureReady)
          this.coachOnce(
            "signal",
            "Signature ready. Release it when the rival commits.",
            2800,
          );
      },
    };
  t.App = c;
})((window.GC = window.GC || {}));

