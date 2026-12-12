import { asset, SPIRITS } from "../render/assetManifest.ts";

(function (GC) {
  // Cup variants inherit the base machine's model, even after a parts swap.
  const spirits = {
    meteor: SPIRITS.shining_sword,
    ox: SPIRITS.hurricane_bull,
    mirage: SPIRITS.lightning_mirage,
    vortex: SPIRITS.fire_spinner,
  };

  class SignatureCard {
    constructor() {
      this.node = document.createElement("aside");
      this.node.className = "signature-card";
      this.node.hidden = true;
      this.node.setAttribute("aria-live", "polite");
      this.node.innerHTML =
        '<canvas width="640" height="320" aria-hidden="true"></canvas><div><small></small><strong></strong></div>';
      this.art = this.node.querySelector("canvas");
      this.art.style.cssText = "width:39%;height:100%;object-fit:cover;clip-path:polygon(0 0,100% 0,83% 100%,0 100%)";
      this.caption = this.node.querySelector("small");
      this.title = this.node.querySelector("strong");
      this.title.style.fontSize = "clamp(17px, min(5.3vw, 5.5vh), 36px)";
      this.paint = () => {
        const ctx = this.art.getContext("2d");
        ctx.clearRect(0, 0, 640, 320);
        ctx.drawImage(this.source, 0, 0, 640, 320);
      };
      document.body.appendChild(this.node);
    }
    play(def) {
      this.close();
      this.node.dataset.gear = def.id;
      this.source = asset(spirits[def.model] || spirits[def.id] || SPIRITS.shining_sword);
      this.source.addEventListener("assetready", this.paint);
      this.paint();
      this.caption.textContent = def.name + "   /   Signature";
      this.title.textContent = def.finisher.name;
      this.node.hidden = false;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.node.animate(
          [
            { transform: "translateX(-35%)", opacity: 0, offset: 0 },
            { transform: "none", opacity: 1, offset: 0.15 },
            { transform: "translateX(2%)", opacity: 1, offset: 0.86 },
            { transform: "translateX(15%)", opacity: 0, offset: 1 },
          ],
          { duration: 640, fill: "forwards" },
        );
      }
      this.timeout = setTimeout(() => this.close(), 640);
    }
    close() {
      clearTimeout(this.timeout);
      this.source?.removeEventListener("assetready", this.paint);
      this.node.getAnimations().forEach((animation) => animation.cancel());
      this.node.hidden = true;
    }
  }
  GC.SignatureCard = SignatureCard;
})(window.GC);
