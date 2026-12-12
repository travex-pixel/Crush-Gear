!(function (t) {
  "use strict";
  // "Grid Current" — eight original bars in E minor, sequenced at 152 BPM.
  const roots = [
    82.4069, 65.4064, 97.9989, 73.4162, 82.4069, 65.4064, 73.4162, 61.7354,
  ];
  const hooks = [
    [7, 0, 10, 12, 0, 14, 12, 0],
    [7, 0, 5, 4, 2, 0, 4, 0],
    [7, 9, 0, 12, 0, 9, 7, 2],
    [5, 0, 2, 0, 5, 7, 9, 0],
    [12, 0, 14, 15, 0, 14, 10, 0],
    [9, 0, 7, 5, 4, 0, 2, 0],
    [7, 0, 9, 12, 14, 0, 12, 9],
    [8, 0, 7, 0, 3, 2, -1, 0],
  ];
  const sixteenth = 60 / 152 / 4;
  const e = {
    ctx: null,
    ok: !1,
    vol: { master: 0.8, music: 0.5, sfx: 0.9 },
    init() {
      if (this.ctx) this.resume();
      else
        try {
          const t = window.AudioContext || window.webkitAudioContext;
          if (!t) return;
          const e = (this.ctx = new t());
          ((this.master = e.createGain()),
            this.master.connect(e.destination),
            (this.comp = e.createDynamicsCompressor()),
            (this.comp.threshold.value = -14),
            (this.comp.ratio.value = 4),
            this.comp.connect(this.master),
            (this.music = e.createGain()),
            this.music.connect(this.comp),
            (this.sfx = e.createGain()),
            this.sfx.connect(this.comp),
            (this.noiseBuf = e.createBuffer(
              1,
              2 * e.sampleRate,
              e.sampleRate,
            )));
          const s = this.noiseBuf.getChannelData(0);
          for (let t = 0; t < s.length; t++) s[t] = 2 * Math.random() - 1;
          (this.applyVolume(),
            (this.ok = !0),
            (this.engines = [this.makeEngine(), this.makeEngine()]),
            (this.guitarSample = this.makeGuitarSample()),
            this.makeCrowd(),
            (this.standVoices = this.makeStandVoices()),
            this.makeSkid());
        } catch (t) {
          this.ok = !1;
        }
    },
    resume() {
      this.ctx &&
        "suspended" === this.ctx.state &&
        this.ctx.resume().catch(() => {});
    },
    setVolume(t) {
      (Object.assign(this.vol, t), this.applyVolume());
    },
    applyVolume() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.music.gain.cancelScheduledValues(t);
      (this.master.gain.setTargetAtTime(this.vol.master, t, 0.03),
        this.music.gain.setTargetAtTime(0.5 * this.vol.music, t, 0.03),
        this.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.03));
    },
    noise(t, e, s, i, n, a, c) {
      if (!this.ok) return;
      const o = this.ctx,
        r = a || o.currentTime,
        h = o.createBufferSource();
      ((h.buffer = this.noiseBuf), (h.loop = !0));
      const u = o.createBiquadFilter();
      ((u.type = n || "bandpass"),
        u.frequency.setValueAtTime(e, r),
        (u.Q.value = s || 1),
        c && u.frequency.exponentialRampToValueAtTime(c, r + t));
      const l = o.createGain();
      (l.gain.setValueAtTime(i, r),
        l.gain.exponentialRampToValueAtTime(8e-4, r + t),
        h.connect(u),
        u.connect(l),
        l.connect(this.sfx),
        h.start(r, Math.random()),
        h.stop(r + t + 0.05));
    },
    tone(t, e, s, i, n, a, c) {
      if (!this.ok) return;
      const o = this.ctx,
        r = a || o.currentTime,
        h = o.createOscillator(),
        u = o.createGain();
      ((h.type = i || "sine"),
        h.frequency.setValueAtTime(t, r),
        n && h.frequency.exponentialRampToValueAtTime(n, r + e),
        u.gain.setValueAtTime(1e-4, r),
        u.gain.exponentialRampToValueAtTime(s, r + 0.008),
        u.gain.exponentialRampToValueAtTime(8e-4, r + e),
        h.connect(u),
        u.connect(c || this.sfx),
        h.start(r),
        h.stop(r + e + 0.05));
    },
    clang(t, e) {
      if (!this.ok) return;
      const now = this.ctx.currentTime;
      if (t < 5 && now < (this.nextSmallHit || 0)) return;
      this.nextSmallHit = now + 0.095;
      const s = Math.min(1, t / 22),
        i = (e || 420) * (1.15 - 0.35 * s);
      for (const [t, e] of [
        [1, 0.5],
        [2.76, 0.3],
        [5.4, 0.18],
        [8.93, 0.1],
      ])
        this.tone(i * t, 0.25 + 0.6 * s, (0.06 + 0.22 * s) * e, "sine");
      (this.noise(0.08 + 0.12 * s, 2500, 0.8, 0.15 + 0.5 * s),
        this.tone(120, 0.18 + 0.25 * s, 0.25 + 0.6 * s, "sine", 38));
    },
    wall(t) {
      const e = Math.min(1, t / 14);
      (this.noise(0.18, 600, 0.9, 0.12 + 0.4 * e),
        this.tone(85, 0.2, 0.15 + 0.4 * e, "triangle", 45));
    },
    parry() {
      (this.tone(1320, 0.5, 0.25, "sine"),
        this.tone(1980, 0.4, 0.15, "sine"),
        this.tone(660, 0.6, 0.2, "triangle", 1400),
        this.noise(0.25, 5e3, 2, 0.2));
    },
    strike() {
      this.noise(0.18, 900, 1.2, 0.18, "bandpass", 0, 2600);
    },
    dodge() {
      this.noise(0.2, 3e3, 1.5, 0.16, "bandpass", 0, 800);
    },
    guard() {
      this.tone(240, 0.12, 0.08, "square", 360);
    },
    spin() {
      this.noise(0.6, 400, 4, 0.16, "bandpass", 0, 2400);
    },
    command(type) {
      if (!this.ok) return;
      const now = this.ctx.currentTime;
      const pattern = {
        attack: [587, 880],
        counter: [523, 392],
        evade: [740, 988],
        signature: [659, 988],
      }[type];
      if (!pattern || now < (this.nextCommand || 0)) return;
      this.nextCommand = now + 0.07;
      this.tone(pattern[0], 0.07, 0.09, "triangle");
      this.tone(pattern[1], 0.095, 0.08, "sine", null, now + 0.045);
    },
    special(kind) {
      if (!this.ok) return;
      const now = this.ctx.currentTime;
      this.duckScore(0.63, 0.67);
      if (kind === "oxRampage") {
        // Six clutch teeth catch in sequence before the slow diesel-like surge.
        for (let i = 0; i < 6; i++) {
          this.noise(0.055, 470 + i * 65, 2, 0.14, "bandpass", now + 0.11 * i);
          this.tone(72 + i * 4, 0.1, 0.15, "triangle", 48, now + 0.11 * i);
        }
        this.tone(46, 0.82, 0.12, "sawtooth", 178);
        this.noise(0.73, 220, 1, 0.14, "lowpass", now, 1280);
      } else {
        this.tone(190, 0.56, 0.105, "sawtooth", 960);
        this.tone(480, 0.56, 0.1, "triangle", 1850);
        this.noise(0.7, 620, 1.4, 0.17, "bandpass", now, 4900);
        [659, 880, 1318].forEach((hz, i) =>
          this.tone(hz, 0.16, 0.11, "sine", null, now + 0.13 * i),
        );
      }
    },
    launch() {
      this.noise(0.7, 500, 0.8, 0.35, "bandpass", 0, 3500);
    },
    dive() {
      (this.tone(1800, 0.32, 0.18, "sawtooth", 200),
        this.noise(0.3, 4e3, 0.7, 0.3, "bandpass", 0, 600));
    },
    boom() {
      this.duckScore(0.38, 0.42);
      (this.tone(70, 1.2, 0.8, "sine", 25),
        this.noise(0.9, 180, 0.6, 0.7, "lowpass"));
    },
    whiff() {
      (this.noise(0.4, 300, 0.7, 0.4, "lowpass"),
        this.tone(90, 0.4, 0.3, "triangle", 40));
    },
    ko() {
      (this.boom(), this.tone(220, 1.4, 0.2, "sawtooth", 55));
    },
    beep(t) {
      this.tone(
        t ? 1046 : 523,
        t ? 0.5 : 0.18,
        0.22,
        "square",
        null,
        0,
        this.sfx,
      );
    },
    click() {
      this.tone(880, 0.05, 0.08, "square");
    },
    jingle(t) {
      if (!this.ok) return;
      const e = this.ctx.currentTime;
      (t
        ? [523, 659, 784, 1046, 784, 1046, 1318]
        : [440, 415, 392, 330]
      ).forEach((t, s) => {
        (this.tone(t, 0.32, 0.16, "square", null, e + 0.13 * s, this.music),
          this.tone(
            t / 2,
            0.32,
            0.12,
            "triangle",
            null,
            e + 0.13 * s,
            this.music,
          ));
      });
    },
    makeEngine() {
      const t = this.ctx,
        e = t.createOscillator(),
        s = t.createOscillator(),
        i = t.createBiquadFilter(),
        n = t.createGain();
      ((e.type = "sawtooth"),
        (s.type = "square"),
        (e.frequency.value = 60),
        (s.frequency.value = 61),
        (i.type = "lowpass"),
        (i.frequency.value = 500),
        (i.Q.value = 3),
        (n.gain.value = 0));
      const a = t.createOscillator(),
        c = t.createGain();
      return (
        (a.type = "sine"),
        (a.frequency.value = 600),
        (c.gain.value = 0),
        e.connect(i),
        s.connect(i),
        i.connect(n),
        n.connect(this.sfx),
        a.connect(c),
        c.connect(this.sfx),
        e.start(),
        s.start(),
        a.start(),
        { o1: e, o2: s, f: i, g: n, whine: a, wg: c }
      );
    },
    makeSkid() {
      const t = this.ctx,
        e = t.createBufferSource();
      ((e.buffer = this.noiseBuf), (e.loop = !0));
      const s = t.createBiquadFilter();
      ((s.type = "bandpass"), (s.frequency.value = 1800), (s.Q.value = 3));
      const i = t.createGain();
      ((i.gain.value = 0),
        e.connect(s),
        s.connect(i),
        i.connect(this.sfx),
        e.start(),
        (this.skid = { g: i, f: s }));
    },
    makeCrowd() {
      const t = this.ctx,
        e = t.createBufferSource();
      ((e.buffer = this.noiseBuf), (e.loop = !0));
      const s = t.createBiquadFilter();
      ((s.type = "bandpass"), (s.frequency.value = 900), (s.Q.value = 0.5));
      const i = t.createBiquadFilter();
      ((i.type = "lowpass"), (i.frequency.value = 2400));
      const n = t.createGain();
      ((n.gain.value = 0),
        e.connect(s),
        s.connect(i),
        i.connect(n),
        n.connect(this.sfx),
        e.start(),
        (this.crowd = { g: n, f: s }),
        (this.crowdLevel = 0.05));
    },
    duckScore(amount, length) {
      if (!this.ok) return;
      const now = this.ctx.currentTime,
        full = 0.5 * this.vol.music;
      this.music.gain.cancelScheduledValues(now);
      this.music.gain.setTargetAtTime(full * amount, now, 0.035);
      this.music.gain.setTargetAtTime(full, now + length, 0.16);
    },
    makeStandVoices() {
      // A short stereo crowd swell. Individual vowel harmonics drift in pitch
      // and arrive from different sections of the stands.
      const sr = 16000,
        duration = 1.75,
        total = Math.floor(sr * duration);
      const buffer = this.ctx.createBuffer(2, total, sr);
      const left = buffer.getChannelData(0),
        right = buffer.getChannelData(1);
      for (let voice = 0; voice < 16; voice++) {
        const fundamental = 108 + ((voice * 47) % 146),
          delay = ((voice * 31) % 165) / 1000;
        const stop = 1.1 + ((voice * 19) % 52) / 100,
          pan = 0.14 + (0.72 * ((voice * 13) % 17)) / 16;
        const partials = [];
        for (let n = 1; n <= 10; n++) {
          const hz = fundamental * n;
          const vowel =
            0.55 * Math.exp(-(((hz - 620) / 210) ** 2)) +
            0.35 * Math.exp(-(((hz - 1150) / 320) ** 2));
          partials.push((0.1 + vowel) / Math.sqrt(n));
        }
        // A small lookup table bounds construction cost on mobile.
        const cycle = new Float32Array(256);
        for (let j = 0; j < 256; j++)
          for (let n = 0; n < partials.length; n++) {
            cycle[j] +=
              Math.sin(((n + 1) * j * 2 * Math.PI) / 256) * partials[n];
          }
        let phase = voice * 9;
        for (
          let i = Math.round(delay * sr);
          i < Math.min(total, Math.round((delay + stop) * sr));
          i++
        ) {
          const age = i / sr - delay;
          const env = Math.min(1, age * 5) * Math.max(0, 1 - age / stop);
          phase +=
            ((256 * fundamental) / sr) *
            (1 + 0.035 * Math.sin(age * 5 + voice) + (0.09 * age) / stop);
          const v = 0.064 * env * cycle[Math.floor(phase) & 255];
          left[i] += v * (1 - pan);
          right[i] += v * pan;
        }
      }
      return buffer;
    },
    cheer(amount) {
      if (!this.ok) return;
      this.crowdLevel = Math.min(0.43, this.crowdLevel + amount);
      const now = this.ctx.currentTime;
      if (amount < 0.12 || now < (this.nextRoar || 0)) return;
      this.nextRoar = now + (amount > 0.4 ? 0.95 : 1.65);
      const voice = this.ctx.createBufferSource(),
        gain = this.ctx.createGain();
      voice.buffer = this.standVoices;
      voice.playbackRate.value = 0.93 + Math.random() * 0.12;
      gain.gain.value = Math.min(0.65, 0.17 + amount * 0.7);
      voice.connect(gain);
      gain.connect(this.sfx);
      voice.start(now);
    },
    frame(t, e, s) {
      if (!this.ok) return;
      const i = this.ctx.currentTime;
      for (let t = 0; t < 2; t++) {
        const n = this.engines[t],
          a = e && e[t];
        if (!a || !s) {
          (n.g.gain.setTargetAtTime(0, i, 0.08),
            n.wg.gain.setTargetAtTime(0, i, 0.08));
          continue;
        }
        const load = Math.min(1, Math.max(0, a.motorLoad || 0));
        const c = a.b.speed,
          o = Math.abs(a.throttle || 0),
          r = a.def.mass > 1.3,
          h = (r ? 42 : 62) + c * (r ? 6 : 9) + 14 * o - (r ? 13 : 19) * load;
        (n.o1.frequency.setTargetAtTime(h, i, 0.05),
          n.o2.frequency.setTargetAtTime(1.01 * h + 1, i, 0.05),
          n.f.frequency.setTargetAtTime(
            300 + 70 * c + 400 * o + load * 680,
            i,
            0.05,
          ),
          n.g.gain.setTargetAtTime(
            (0.026 + 0.04 * o + 0.003 * c + load * 0.035) *
              (0 === t ? 1 : 0.7) *
              (a.alive ? 1 : 0.2),
            i,
            0.06,
          ));
        const u = Math.abs(a.b.w);
        (n.whine.frequency.setTargetAtTime(
          (r ? 310 : 470) + 60 * u + load * 210,
          i,
          0.05,
        ),
          n.wg.gain.setTargetAtTime(
            Math.min(0.09, 0.004 * Math.max(0, u - 6) + 0.018 * load),
            i,
            0.05,
          ));
      }
      const n = e ? Math.max(e[0].skid || 0, e[1].skid || 0) : 0;
      (this.skid.g.gain.setTargetAtTime(
        s ? Math.min(0.12, 0.012 * n) : 0,
        i,
        0.05,
      ),
        (this.crowdLevel += (0.06 - this.crowdLevel) * Math.min(1, 0.6 * t)),
        this.crowd.g.gain.setTargetAtTime(this.crowdLevel, i, 0.2),
        this.crowd.f.frequency.setTargetAtTime(
          700 + 1400 * this.crowdLevel,
          i,
          0.3,
        ),
        this.seq(t));
    },
    musicOn: !1,
    nextStep: 0,
    step: 0,
    intensity: 0,
    startMusic(intensity) {
      if (!this.ok) return;
      this.intensity = intensity || 1;
      if (this.musicOn) return;
      this.musicOn = true;
      this.step = 0;
      this.nextStep = this.ctx.currentTime + 0.08;
      this.musicTimer = setInterval(() => this.seq(), 80);
    },
    stopMusic() {
      this.musicOn = false;
      clearInterval(this.musicTimer);
    },
    quiet() {
      if (!this.ok) return;
      const now = this.ctx.currentTime;
      for (const engine of this.engines) {
        engine.g.gain.setTargetAtTime(0, now, 0.045);
        engine.wg.gain.setTargetAtTime(0, now, 0.045);
      }
      this.skid.g.gain.setTargetAtTime(0, now, 0.06);
    },
    makeGuitarSample() {
      // A plucked, damped delay line with soft clipping and a one-pole cabinet.
      const rate = this.ctx.sampleRate;
      const sample = this.ctx.createBuffer(1, Math.ceil(rate * 1.5), rate);
      const data = sample.getChannelData(0);
      const string = new Float32Array(Math.round(rate / 110));
      let seed = 47,
        cabinet = 0;
      for (let i = 0; i < string.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        string[i] = seed / 2147483648 - 1;
      }
      for (let i = 0; i < data.length; i++) {
        const a = i % string.length,
          b = (a + 1) % string.length;
        const pick = string[a];
        string[a] = 0.494 * (pick + string[b]);
        cabinet += 0.28 * (Math.tanh(3.8 * pick) - cabinet);
        data[i] = cabinet;
      }
      return sample;
    },
    guitar(hz, time, length, level) {
      const voice = this.ctx.createBufferSource(),
        gain = this.ctx.createGain();
      voice.buffer = this.guitarSample;
      voice.playbackRate.value = hz / 110;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + 0.004);
      gain.gain.setValueAtTime(level * 0.78, time + length * 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0002, time + length);
      voice.connect(gain);
      gain.connect(this.music);
      voice.start(time);
      voice.stop(time + length + 0.015);
    },
    seq() {
      if (!this.musicOn || this.ctx.state !== "running" || document.hidden)
        return;
      const now = this.ctx.currentTime;
      // Drop elapsed beats on refocus; never schedule a backlog against 'now'.
      if (now > this.nextStep) {
        const missed = Math.ceil((now - this.nextStep) / sixteenth);
        this.step += missed;
        this.nextStep += missed * sixteenth;
      }
      while (this.nextStep < now + 0.22) {
        const when = this.nextStep,
          beat = this.step % 16,
          bar = Math.floor(this.step / 16) % 8;
        const driving = this.intensity > 0.5,
          root = roots[bar];
        if (
          beat === 0 ||
          beat === 8 ||
          (driving && (beat === 10 || (beat === 15 && bar % 2)))
        )
          this.kick(when);
        if (driving && (beat === 4 || beat === 12)) this.snare(when);
        if (beat % 2 === 0) this.hat(when, beat % 4 === 2 ? 0.054 : 0.025);
        if (
          beat === 0 ||
          beat === 6 ||
          beat === 8 ||
          (driving && (beat === 3 || beat === 11 || beat === 14))
        ) {
          const lift = beat === 14 && bar % 2 === 1 ? 1.5 : 1;
          this.guitar(
            root * lift,
            when,
            sixteenth * (beat === 0 ? 2.5 : 1.3),
            driving ? 0.24 : 0.15,
          );
          if (driving)
            this.guitar(
              root * lift * 1.5,
              when + 0.008,
              sixteenth * 1.23,
              0.12,
            );
          this.tone(
            root * 0.5,
            sixteenth * (beat % 4 ? 1.1 : 2.7),
            0.13,
            "triangle",
            null,
            when,
            this.music,
          );
        }
        const note = hooks[bar][beat >> 1];
        if (beat % 2 === 0 && note && (driving || beat === 0 || beat === 8)) {
          const hz = 329.6276 * 2 ** (note / 12);
          this.tone(
            hz,
            sixteenth * (beat % 4 ? 1.5 : 2.8),
            driving ? 0.07 : 0.034,
            "triangle",
            null,
            when,
            this.music,
          );
          this.tone(
            hz * 0.5,
            sixteenth * 1.8,
            0.021,
            "sawtooth",
            null,
            when + 0.012,
            this.music,
          );
        }
        this.step++;
        this.nextStep += sixteenth;
      }
    },
    kick(t) {
      const e = this.ctx,
        s = e.createOscillator(),
        i = e.createGain();
      (s.frequency.setValueAtTime(140, t),
        s.frequency.exponentialRampToValueAtTime(42, t + 0.12),
        i.gain.setValueAtTime(0.4, t),
        i.gain.exponentialRampToValueAtTime(0.001, t + 0.18),
        s.connect(i),
        i.connect(this.music),
        s.start(t),
        s.stop(t + 0.2));
    },
    snare(t) {
      const e = this.ctx,
        s = e.createBufferSource();
      s.buffer = this.noiseBuf;
      const i = e.createBiquadFilter();
      ((i.type = "highpass"), (i.frequency.value = 1500));
      const n = e.createGain();
      (n.gain.setValueAtTime(0.18, t),
        n.gain.exponentialRampToValueAtTime(0.001, t + 0.15),
        s.connect(i),
        i.connect(n),
        n.connect(this.music),
        s.start(t, Math.random()),
        s.stop(t + 0.16));
    },
    hat(t, e) {
      const s = this.ctx,
        i = s.createBufferSource();
      i.buffer = this.noiseBuf;
      const n = s.createBiquadFilter();
      ((n.type = "highpass"), (n.frequency.value = 7e3));
      const a = s.createGain();
      (a.gain.setValueAtTime(e, t),
        a.gain.exponentialRampToValueAtTime(0.001, t + 0.05),
        i.connect(n),
        n.connect(a),
        a.connect(this.music),
        i.start(t, Math.random()),
        i.stop(t + 0.06));
    },
  };
  t.Audio = e;
})((window.GC = window.GC || {}));

