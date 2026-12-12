// Pointer commands use native buttons. Gamepads share the same command API.
(function (GC) {
  const pad = new Map([
    [0, "attack"],
    [1, "counter"],
    [2, "evade"],
    [3, "signature"],
    [8, "cam"],
    [9, "start"],
  ]);
  GC.Input = {
    index: null,
    held: new Set(),
    init({ onAction }) {
      this.onAction = onAction;
      window.addEventListener("keydown", (event) => {
        if (
          event.repeat ||
          event.metaKey ||
          event.altKey ||
          event.ctrlKey ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)
        )
          return;
        if (
          event.code === "Space" &&
          event.target.closest?.("button") &&
          GC.App.state !== "release"
        ) return;
        onAction("key", event.code);
        if (
          (event.code === "Space" ||
            event.code === "ArrowLeft" ||
            event.code === "ArrowRight") &&
          GC.App.inBattle()
        )
          event.preventDefault();
      });
      window.addEventListener("gamepadconnected", (event) => {
        this.index = event.gamepad.index;
      });
      window.addEventListener("gamepaddisconnected", (event) => {
        if (this.index === event.gamepad.index) {
          this.index = null;
          this.clear();
        }
      });
      window.addEventListener("blur", () => this.clear());
    },
    poll() {
      if (this.index === null) return;
      const device = navigator.getGamepads?.()[this.index];
      if (!device) return;
      for (const [index, action] of pad) {
        const down = device.buttons[index]?.pressed;
        if (down && !this.held.has(index)) {
          this.held.add(index);
          this.onAction("padbtn", action);
        } else if (!down) this.held.delete(index);
      }
    },
    clear() {
      this.held.clear();
      if (this.index === null) return;
      const device = navigator.getGamepads?.()[this.index];
      if (device)
        for (const index of pad.keys())
          if (device.buttons[index]?.pressed) this.held.add(index);
    },
  };
})(window.GC);

