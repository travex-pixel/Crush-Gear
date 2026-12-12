import "./globals.js";
import "./core/vclock.js";
import "./styles/main.css";

import "./core/const.js";
import "./core/parts.js";
import "./core/save.js";
import "./core/share.js";
import "./core/haptics.js";
import "./legacySim/physics.js";
import "./legacySim/fighter.js";
import "./legacySim/match.js";
import "./legacySim/brain.js";
import "./legacySim/tactician.js";
import "./audio/audio.js";
import "./render/fx.js";
import "./render/postfx.js";
import "./render/debris.js";
import "./render/models.js";
import "./render/stage.js";
import "./legacySim/bench.js";
import "./render/workshop.js";
import "./render/tiremarks.js";
import "./render/launchbay.js";
import "./render/camrig.js";
import "./render/recorder.js";
import "./ui/input.js";
import "./ui/hud.js";
import "./ui/garage.js";
import "./ui/signatureCard.js";
import "./app/cup.js";
import "./app/app.js";
import "./legacySim/replay.js";
import "./render/cinema.js";
import "./ui/overlayBridge.js";

const boot = () => {
  try {
    window.GC.App.init();
  } catch (err) {
    console.error(err);
    window.GC.UI?.error("Startup failed: " + err.message);
  }
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
