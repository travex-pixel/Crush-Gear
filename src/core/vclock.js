// Optional deterministic seed & virtual clock activated ONLY by ?seed= or ?vclock=1.
(function () {
  "use strict";
  const params = new URLSearchParams(location.search);

  if (params.has("seed")) {
    let state = (parseInt(params.get("seed"), 10) || 1) >>> 0;
    Math.random = function seededRandom() {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  if (params.get("vclock") === "1") {
    let vnow = 0;
    let nextId = 1;
    let queue = [];

    const origPerfNow = performance.now.bind(performance);
    performance.now = () => vnow;

    window.requestAnimationFrame = (cb) => {
      const id = nextId++;
      queue.push({ id, cb });
      return id;
    };

    window.cancelAnimationFrame = (id) => {
      queue = queue.filter((item) => item.id !== id);
    };

    function flushFrame() {
      const batch = queue;
      queue = [];
      for (const item of batch) {
        try {
          item.cb(vnow);
        } catch (err) {
          console.error(err);
        }
      }
    }

    window.__vclock = {
      active: true,
      origPerfNow,
      now: () => vnow,
      flush: flushFrame,
      step(totalMs = 16.6667, frameMs = 16.6667) {
        const steps = Math.max(1, Math.round(totalMs / frameMs));
        const dt = totalMs / steps;
        for (let i = 0; i < steps; i++) {
          vnow += dt;
          flushFrame();
        }
        return vnow;
      },
    };
  }
})();
