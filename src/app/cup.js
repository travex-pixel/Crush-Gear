// 3-round Gear Masters Cup Championship tournament controller.
(function (GC) {
  "use strict";
  const byId = (id) => document.getElementById(id);

  GC.Cup = {
    active: false,
    playerId: "meteor",
    index: 0,
    won: false,
    lost: false,
    bouts: [],

    setup(playerId) {
      this.playerId = GC.MACHINES[playerId] ? playerId : GC.MACHINE_ORDER[0];
      const rivals = GC.MACHINE_ORDER.filter((id) => id !== this.playerId);
      const arenas = ["tokyo", "caldera", "foundry"];
      const diffs = ["rookie", "pro", "champion"];
      const labels = ["Quarterfinal", "Semifinal", "Grand Final"];
      const stock = GC.stockBuild ? GC.stockBuild() : {};
      const midUpgrade = { ...stock };
      const aceUpgrade = { ...stock };
      for (const slot of ["wheels", "front", "guards", "module"]) {
        const list = GC.PARTS_BY_SLOT?.[slot] || [];
        if (list[1]) midUpgrade[slot] = list[1].id;
        if (list[2] || list[1]) aceUpgrade[slot] = (list[2] || list[1]).id;
      }
      const builds = [stock, midUpgrade, aceUpgrade];
      this.bouts = [0, 1, 2].map((i) => ({
        roundNum: i + 1,
        stageName: labels[i],
        arenaId: arenas[i],
        diff: diffs[i],
        rivalId: rivals[i % rivals.length],
        loadout: builds[i],
        result: null,
      }));
      this.index = 0;
      this.active = true;
      this.won = false;
      this.lost = false;
      this.render();
    },

    currentBout() {
      if (!this.active || this.index >= this.bouts.length) return null;
      return this.bouts[this.index];
    },

    recordResult(playerWon) {
      if (!this.active || this.index >= this.bouts.length) return;
      this.bouts[this.index].result = playerWon ? "win" : "loss";
      if (playerWon) {
        if (this.index + 1 >= this.bouts.length) {
          this.won = true;
        } else {
          this.index++;
        }
      } else {
        this.lost = true;
      }
      this.render();
    },

    abandon() {
      this.active = false;
      this.bouts = [];
      this.won = false;
      this.lost = false;
    },

    render() {
      const ladder = byId("cupLadder"),
        trophy = byId("cupTrophy"),
        machines = byId("cupMachines"),
        startBtn = byId("cupFightBtn");
      if (!ladder) return;
      if (machines) {
        machines.innerHTML = "";
        for (const id of GC.MACHINE_ORDER) {
          const def = GC.MACHINES[id];
          const btn = document.createElement("button");
          btn.textContent = def.name;
          btn.dataset.id = id;
          btn.style.setProperty("--tc", def.palette.ui);
          btn.setAttribute("aria-pressed", String(id === this.playerId));
          btn.disabled = this.bouts.some((b) => b.result !== null);
          btn.onclick = () => {
            GC.Audio?.click();
            this.setup(id);
          };
          machines.appendChild(btn);
        }
      }
      ladder.innerHTML = this.bouts
        .map((b, i) => {
          const def = GC.MACHINES[b.rivalId];
          const arena = GC.ARENAS[b.arenaId];
          const cls =
            b.result === "win"
              ? "won"
              : b.result === "loss"
                ? "lost"
                : i === this.index && !this.won && !this.lost
                  ? "active"
                  : "";
          const badge =
            b.result === "win"
              ? "Cleared"
              : b.result === "loss"
                ? "Eliminated"
                : i === this.index
                  ? "Next Bout"
                  : "Locked";
          return `<div class="cup-bout ${cls}"><small>${b.stageName} · ${GC.DIFFICULTY[b.diff].label}</small><b>vs ${def.name}</b><span>${arena.name}</span><em>${badge}</em></div>`;
        })
        .join("");
      if (trophy) {
        trophy.hidden = !this.won && !this.lost;
        if (this.won) {
          trophy.innerHTML = `CHAMPIONSHIP CLEARED! <strong>${GC.MACHINES[this.playerId].name}</strong> claims the Gear Masters Cup trophy!`;
        } else if (this.lost) {
          trophy.textContent =
            "Eliminated from the Gear Masters Cup. Reset bracket to challenge again!";
        }
      }
      if (startBtn) {
        startBtn.textContent =
          this.won || this.lost
            ? "New Tournament"
            : `Enter ${this.currentBout()?.stageName || "Bout"}`;
      }
    },
  };
})((window.GC = window.GC || {}));
