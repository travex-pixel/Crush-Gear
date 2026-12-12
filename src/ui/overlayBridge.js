// Bridge the broadcast overlay to the existing match, storage, and camera lifecycles.
(function (GC) {
  "use strict";

  const app = GC.App;
  const cinema = GC.Cinema;
  const byId = (id) => document.getElementById(id);
  const buttons = Array.from(document.querySelectorAll("[data-command]"));
  const cameras = [byId("battleLens"), byId("settingsLens")];
  const shortcuts = {
    Digit1: "attack",
    Digit2: "counter",
    Digit3: "evade",
    Digit4: "signature",
  };

  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function drawTactics() {
    const commander = app.tactician;
    if (!commander || app.spectator || app.state !== "fight") return;
    setText(
      byId("commandStance"),
      commander.stance === "counter" ? "Counter stance" : "Attack stance",
    );
    setText(byId("commandAction"), commander.action);
    const charge = Math.floor(
      Math.max(0, Math.min(100, app.match.f[0].special)),
    );
    setText(
      byId("signatureLevel"),
      commander.signatureReady ? "Ready" : charge + "%",
    );
    for (const button of buttons) {
      const command = button.dataset.command;
      if (command === "attack" || command === "counter") {
        button.setAttribute(
          "aria-pressed",
          String(commander.stance === command),
        );
      } else {
        const ready =
          command === "evade" ? commander.evadeReady : commander.signatureReady;
        button.setAttribute("aria-disabled", String(!ready));
        button.classList.toggle("is-ready", command === "signature" && ready);
        if (command === "signature")
          button.style.setProperty("--charge", charge + "%");
      }
    }
  }

  function paintControls() {
    const fighting = app.state === "fight";
    byId("battleDeck").hidden =
      !fighting || app.spectator || cinema.hudHidden || cinema.replaying;
    byId("lensControls").hidden =
      !["fight", "roundIntro", "roundEnd", "release"].includes(app.state) ||
      cinema.replaying;
    byId("watchHighlight").hidden = !cinema.hasReplay;
    byId("hideHud").setAttribute("aria-pressed", String(cinema.hudHidden));
    cameras.forEach((select) => {
      select.value = cinema.mode;
    });
    if (!byId("battleDeck").hidden) drawTactics();
  }

  const plates = Array.from(document.querySelectorAll("#hud .plate"));
  const balanceFills = plates.map((plate) =>
    plate.querySelector(".balance-strip b"),
  );
  function paintBalance(fighters) {
    fighters.forEach((fighter, side) => {
      const ratio = Math.max(
        0,
        Math.min(1, fighter.stability / fighter.def.stability.max),
      );
      balanceFills[side].style.transform = `scaleX(${ratio.toFixed(2)})`;
      plates[side].classList.toggle("unstable", ratio < 0.35);
    });
  }
  // Position broadcast controls below either HUD plate when a gear's status wraps.
  const hud = byId("hud");
  new ResizeObserver(() => {
    if (hud.hidden) return;
    document.documentElement.style.setProperty(
      "--plate-bottom",
      `${Math.ceil(hud.getBoundingClientRect().bottom)}px`,
    );
  }).observe(hud);
  let nextHUDRefresh = 0;
  const originalHUD = GC.UI.hud;
  GC.UI.hud = function (...args) {
    originalHUD.apply(this, args);
    const now = performance.now();
    if (now >= nextHUDRefresh) {
      nextHUDRefresh = now + 150;
      paintControls();
      paintBalance(args[0].f);
    }
  };

  const originalShow = GC.UI.show;
  GC.UI.show = function (screen) {
    originalShow.call(this, screen);
    byId("nextBroadcast").hidden =
      screen !== "results" || !app.spectator || !app.continuousBroadcast;
    if (screen === "results") {
      byId("resultDetails").scrollTop = 0;
      byId("results").scrollTop = 0;
    }
    if (screen === "select") {
      byId("autoplayRow").hidden = !app.spectator;
      byId("broadcastLoop").checked = Boolean(app.continuousBroadcast);
      byId("entryHeading").textContent = app.spectator
        ? "Spectator line-up"
        : "Choose your machine";
      byId("fightBtn").textContent = app.spectator
        ? "Start broadcast"
        : "Launch battle";
      byId("arenaSession").value = app.session;
    }
    if (screen === "garage") {
      byId("inspectAngle").value = "three-quarter";
      cinema.inspect("three-quarter");
    }
    queueMicrotask(paintControls);
  };

  function issue(command) {
    if (!app.issueCommand(command)) return;
    const button = buttons.find((item) => item.dataset.command === command);
    button.classList.remove("ack");
    requestAnimationFrame(() => button.classList.add("ack"));
    drawTactics();
  }

  byId("enterBattle").onclick = () => app.openEntry(false);
  byId("watchBattle").onclick = () => {
    cinema.setMode("director");
    app.openEntry(true);
  };
  const openGarage = () => {
    app.spectator = false;
    GC.Audio.click();
    app.go("garage");
  };
  byId("titleGarage").onclick = openGarage;
  byId("featuredGarage").onclick = () => {
    app.sel = "meteor";
    openGarage();
  };
  byId("arenaSession").onchange = (event) => {
    app.session = event.target.value;
    app.stage?.setSession?.(app.session);
    GC.Audio.click();
  };
  byId("broadcastLoop").onchange = (event) => {
    app.continuousBroadcast = event.target.checked;
  };
  byId("stopAutoplay").onclick = () => {
    app.stopBroadcastLoop();
    byId("broadcastLoop").checked = false;
    byId("nextBroadcast").hidden = true;
  };
  window.addEventListener("gear-broadcast", (event) => {
    const seconds = event.detail.seconds;
    byId("nextBroadcast").hidden = !(
      seconds > 0 &&
      app.state === "results" &&
      app.continuousBroadcast
    );
    setText(
      byId("broadcastCountdown"),
      seconds > 0 ? `Next match in ${seconds}s` : "",
    );
  });
  buttons.forEach((button) => {
    button.onclick = () => issue(button.dataset.command);
  });
  window.addEventListener("keydown", (event) => {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)
    )
      return;
    if (
      shortcuts[event.code] &&
      app.state === "fight" &&
      !app.spectator &&
      !cinema.replaying
    ) {
      event.preventDefault();
      issue(shortcuts[event.code]);
    }
    if (event.code === "KeyH" && app.inBattle() && !cinema.replaying)
      cinema.toggleHud();
  });

  cameras.forEach((select) => {
    for (const { id, label } of cinema.modes) select.add(new Option(label, id));
    select.value = cinema.mode;
    select.onchange = () => {
      cinema.setMode(select.value);
      select.blur();
      GC.Audio.click();
    };
  });
  byId("hideHud").onclick = () => cinema.toggleHud();
  byId("watchHighlight").onclick = () => cinema.playLast();
  window.addEventListener("gear-camera", paintControls);
  window.addEventListener("gear-replay", () => queueMicrotask(paintControls));
  new MutationObserver(paintControls).observe(byId("pauseBtn"), {
    attributes: true,
    attributeFilter: ["hidden"],
  });

  const surface = byId("inspectSurface");
  const pointers = new Map();
  let previousGap = 0;
  surface.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    surface.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    previousGap = 0;
  });
  surface.addEventListener("pointermove", (event) => {
    const old = pointers.get(event.pointerId);
    if (!old) return;
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap > 4 && previousGap > 4) cinema.zoomGarage(previousGap / gap);
      previousGap = gap;
    } else {
      cinema.orbitGarage(
        (old[0] - event.clientX) * 0.009,
        (event.clientY - old[1]) * 0.007,
      );
    }
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    surface.addEventListener(type, (event) => {
      pointers.delete(event.pointerId);
      previousGap = 0;
    });
  }
  surface.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      cinema.zoomGarage(
        Math.exp(Math.max(-200, Math.min(200, event.deltaY)) * 0.002),
      );
    },
    { passive: false },
  );
  byId("testSignature").onclick = () => app.previewSignature();
  window.addEventListener("gear-bench", (event) => {
    const button = byId("testSignature");
    button.disabled = event.detail.active;
    setText(
      button,
      event.detail.active ? event.detail.phase : "Test signature",
    );
  });
  byId("zoomIn").onclick = () => cinema.zoomGarage(0.85);
  byId("zoomOut").onclick = () => cinema.zoomGarage(1.18);
  byId("inspectAngle").onchange = (event) => cinema.inspect(event.target.value);
})(window.GC);

