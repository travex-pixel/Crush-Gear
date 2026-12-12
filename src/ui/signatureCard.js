(function (GC) {
  const proceduralCache = new Map();

  function makeArt(def) {
    if (proceduralCache.has(def.id)) return proceduralCache.get(def.id);
    const canvas = document.createElement("canvas");
    canvas.width = 420;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    const ui = def.palette.ui || "#2ce6c5";
    const glow = "#" + ((def.palette.glow ?? 0x1de9b6) >>> 0).toString(16).padStart(6, "0");

    // Dynamic anime speedlines background
    ctx.fillStyle = "rgba(8, 14, 24, 0.0)";
    ctx.clearRect(0, 0, 420, 240);

    for (let i = 0; i < 14; i++) {
      ctx.save();
      ctx.translate(210, 120);
      ctx.rotate(-0.22);
      ctx.fillStyle = i % 2 === 0 ? ui : "#ffffff";
      ctx.globalAlpha = i % 3 === 0 ? 0.35 : 0.14;
      ctx.fillRect(-240, -90 + i * 14, 480, i % 4 === 0 ? 4 : 2);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(205, 126);
    if (def.model === "mirage") {
      // Twin hydro-fang silhouette
      const g = ctx.createLinearGradient(-120, -40, 120, 40);
      g.addColorStop(0, "#d9f2ec");
      g.addColorStop(0.55, ui);
      g.addColorStop(1, "#0b5e58");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-115, 22);
      ctx.lineTo(-20, -56);
      ctx.lineTo(130, -8);
      ctx.lineTo(52, 12);
      ctx.lineTo(118, 46);
      ctx.lineTo(-92, 46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(-12, -24);
      ctx.lineTo(54, -4);
      ctx.lineTo(8, 10);
      ctx.closePath();
      ctx.fill();
    } else {
      // Buzzsaw / Shredder emblem
      ctx.strokeStyle = glow;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#e8edf5";
      ctx.beginPath();
      const teeth = 12;
      for (let i = 0; i < teeth; i++) {
        const a1 = (i / teeth) * Math.PI * 2;
        const a2 = ((i + 0.55) / teeth) * Math.PI * 2;
        const rx1 = Math.cos(a1) * 78;
        const ry1 = Math.sin(a1) * 78;
        const rx2 = Math.cos(a2) * 48;
        const ry2 = Math.sin(a2) * 48;
        if (i === 0) ctx.moveTo(rx1, ry1);
        else ctx.lineTo(rx1, ry1);
        ctx.lineTo(rx2, ry2);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ui;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const url = canvas.toDataURL("image/png");
    proceduralCache.set(def.id, url);
    return url;
  }

  class SignatureCard {
    constructor() {
      this.node = document.createElement("aside");
      this.node.className = "signature-card";
      this.node.hidden = true;
      this.node.setAttribute("aria-live", "polite");
      this.node.innerHTML =
        '<img alt=""><div><small></small><strong></strong></div>';
      this.art = this.node.querySelector("img");
      this.caption = this.node.querySelector("small");
      this.title = this.node.querySelector("strong");
      document.body.appendChild(this.node);
    }
    play(def) {
      this.close();
      this.node.dataset.gear = def.id;
      this.art.src =
        def.id === "meteor"
          ? window.gearArt["assets/garuda.webp"]
          : def.id === "ox"
            ? window.gearArt["assets/raijin.webp"]
            : makeArt(def);
      this.caption.textContent = def.name + "   /   Signature";
      this.title.textContent = def.finisher.name;
      this.node.hidden = false;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const entrance =
          def.id === "meteor" || def.id === "mirage"
            ? "translate(20%, -20%)"
            : "translateX(-25%)";
        this.node.animate(
          [
            { transform: entrance, opacity: 0.2 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 160, easing: "cubic-bezier(.12,.75,.13,1)" },
        );
      }
      this.timeout = setTimeout(() => this.close(), 1050);
    }
    close() {
      clearTimeout(this.timeout);
      this.node.getAnimations().forEach((animation) => animation.cancel());
      this.node.hidden = true;
    }
  }
  GC.SignatureCard = SignatureCard;
})(window.GC);
