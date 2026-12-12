// Mobile/touch haptics helper gated on Save.data.settings.haptics.
(function (GC) {
  "use strict";

  const PATTERNS = {
    impact: [18],
    parry: [12, 24, 18],
    finisher: [35, 25, 45],
    ko: [60],
  };

  GC.Haptics = {
    play(kind) {
      if (typeof navigator === "undefined" || !navigator.vibrate) return;
      if (GC.Save?.data?.settings?.haptics === "off") return;
      const pattern = PATTERNS[kind];
      if (!pattern) return;
      try {
        navigator.vibrate(pattern);
      } catch {}
    },
  };
})((window.GC = window.GC || {}));
