// Run the normal signature state machine on a scale model of its trajectory.
(function (GC) {
  class BenchRun {
    constructor(def, rivalDef, heading) {
      this.world = new GC.World(def, rivalDef);
      this.world.resetRound();
      this.world.fighting = true;
      const [self, rival] = this.world.f;
      this.x = self.b.x;
      this.z = self.b.z;
      this.heading = heading;
      this.startAngle = self.b.a;
      this.actor = Object.create(self);
      this.actor.b = Object.create(self.b);
      this.input = {
        mx: 0,
        mz: 0,
        mag: 0,
        strike: false,
        guard: false,
        special: false,
      };
      this.accumulator = 0;
      this.elapsed = 0;
      self.startSpecial(rival, this.input, this.world);
      GC.Audio.special(def.finisher.kind);
      this.notify("wind");
    }
    notify(phase) {
      this.phase = phase;
      dispatchEvent(
        new CustomEvent("gear-bench", {
          detail: { active: !!phase, phase: phase || "" },
        }),
      );
    }
    step(dt) {
      this.accumulator += dt;
      const [self] = this.world.f;
      while (this.accumulator >= GC.CONST.DT) {
        this.accumulator -= GC.CONST.DT;
        this.elapsed += GC.CONST.DT;
        this.world.step(GC.CONST.DT, this.input, this.input);
        for (const event of this.world.events) {
          if (event.type === "launch" || event.type === "charge")
            GC.Audio.launch();
          if (event.type === "dive") GC.Audio.dive();
        }
        this.world.events.length = 0;
      }
      const b = this.actor.b,
        source = self.b;
      b.x = Math.tanh((source.x - this.x) * 0.15) * 0.45;
      b.z = Math.tanh((source.z - this.z) * 0.15) * 0.45;
      b.y = Math.max(0, source.y) * 0.16;
      b.a = this.heading + (source.a - this.startAngle) * 0.35;
      const phase = self.sp?.phase || "";
      if (phase !== this.phase) this.notify(phase);
      return !!phase && this.elapsed < 4;
    }
  }
  GC.BenchRun = BenchRun;
})(window.GC);

