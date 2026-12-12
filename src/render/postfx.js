import * as THREE from "three";
import { ZenithRig } from "../vfx/zenith.ts";
import {
  BloomEffect,
  ChromaticAberrationEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  SMAAEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";

(function (GC) {
  "use strict";

  class PostFX {
    constructor(renderer, scene, camera, options = {}) {
      this.renderer = renderer;
      this.enabled = options.enabled !== false;
      this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.pulseStrength = 0;
      this.baseBloom = 0.68;
      this.zenith = new ZenithRig(scene);

      if (!this.enabled) {
        this.composer = null;
        return;
      }

      this.composer = new EffectComposer(renderer, {
        frameBufferType: THREE.HalfFloatType,
        multisampling: 0,
      });

      this.renderPass = new RenderPass(scene, camera);
      this.composer.addPass(this.renderPass);

      this.bloom = new BloomEffect({
        mipmapBlur: true,
        luminanceThreshold: 1.38,
        luminanceSmoothing: 0.24,
        intensity: this.baseBloom,
        radius: 0.52,
      });

      this.chromatic = new ChromaticAberrationEffect({
        offset: new THREE.Vector2(0, 0),
        radialModulation: true,
        modulationOffset: 0.25,
      });

      this.smaa = new SMAAEffect();
      this.toneMapping = new ToneMappingEffect({
        mode: ToneMappingMode.ACES_FILMIC,
      });

      this.bloomPass = new EffectPass(
        camera,
        this.bloom,
        this.chromatic,
        this.toneMapping,
      );
      this.smaaPass = new EffectPass(camera, this.smaa);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(this.smaaPass);
    }

    pulse(strength = 0.6) {
      if (!this.enabled || this.reducedMotion) return;
      this.pulseStrength = Math.min(1.2, Math.max(this.pulseStrength, strength));
    }

    update(dt) {
      if (!this.enabled || !this.composer) return;
      if (this.pulseStrength > 0.001) {
        this.pulseStrength *= Math.exp(-12 * dt);
        const shift = this.pulseStrength * 0.0038;
        this.chromatic.offset.set(shift, shift * 0.55);
      } else if (this.pulseStrength !== 0) {
        this.pulseStrength = 0;
        this.chromatic.offset.set(0, 0);
      }
    }

    setSize(w, h) {
      if (!this.enabled || !this.composer) return;
      this.composer.setSize(w, h, false);
    }

    render(scene, camera) {
      const flare = this.zenith.update(
        camera,
        GC.Cinema?.zenith,
        !this.reducedMotion && GC.App?.state === "roundEnd",
      );
      if (!this.enabled || !this.composer) {
        this.renderer.render(scene, camera);
        return;
      }
      this.bloom.intensity = this.baseBloom + this.pulseStrength * 0.55 + flare * 0.35;
      this.renderPass.mainScene = scene;
      this.renderPass.mainCamera = camera;
      this.bloomPass.mainCamera = camera;
      this.smaaPass.mainCamera = camera;
      this.composer.render();
    }

    dispose() {
      this.zenith.dispose();
      this.composer?.dispose();
    }
  }

  GC.PostFX = PostFX;
})((window.GC = window.GC || {}));
