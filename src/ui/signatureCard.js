(function (GC) {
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
        def.id === "meteor" ? window.gearArt["assets/garuda.webp"] : window.gearArt["assets/raijin.webp"];
      this.caption.textContent = def.name + "   /   Signature";
      this.title.textContent = def.finisher.name;
      this.node.hidden = false;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const entrance =
          def.id === "meteor" ? "translate(20%, -20%)" : "translateX(-25%)";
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

