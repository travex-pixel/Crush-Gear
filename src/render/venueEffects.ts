import * as T from 'three';
import { asset, BANNERS } from './assetManifest.ts';

const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

/**
 * Light the printed crest in the deck's own material. The effect remains
 * behind tyres, skid marks and shadows without another transparent surface.
 * World coordinates work on the flat classic ring and the banked oval.
 */
export class CrestIgnition {
  private pulse = { value: new T.Vector2() };

  constructor(material: T.MeshStandardMaterial) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.crestPulse = this.pulse;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vDeck;')
        .replace(
          '#include <project_vertex>',
          'vDeck=(modelMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vDeck; uniform vec2 crestPulse;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          if (crestPulse.x > .001 && dot(vDeck,vDeck) < 35.) {
            float radius = length(vDeck);
            float a = atan(vDeck.y, vDeck.x + .00001);
            float tongues = sin(a*16. + radius*2. - crestPulse.y)*.18
                          + sin(a*29. - radius*3. + crestPulse.y)*.25;
            float edge = 1.-smoothstep(.04, .46, abs(radius - 3.7 + tongues));
            float ember = 1.-smoothstep(2.8, 5.3, radius + tongues);
            float rune = smoothstep(.03,.36,diffuseColor.r - diffuseColor.b);
            totalEmissiveRadiance += crestPulse.x * (
                vec3(.42,.016,.003)*ember
              + vec3(1.12,.26,.012)*(edge*.65 + ember*rune));
          }`,
        );
    };
  }
  get intensity() {
    return this.pulse.value.x;
  }
  strike() {
    this.pulse.value.x = reducedMotion?.matches ? 0.55 : 1;
  }
  update(dt: number, locked: boolean) {
    const p = this.pulse.value;
    if (reducedMotion?.matches) {
      p.x = locked ? 0.55 : Math.max(0, p.x - dt);
      return;
    }
    p.y = (p.y + dt * 7) % (2 * Math.PI);
    p.x = locked ? 0.83 + Math.sin(2 * p.y) * 0.17 : Math.max(0, p.x - dt * 1.45);
  }
  reset() {
    this.pulse.value.set(0, 0);
  }
}

/** Shared 8:1 video wall. A basic material is self-lit and needs no lights
 * or glow pass. The source canvas stays owned by the manifest. */
export function stadiumLED(repeats = 1) {
  const canvas = asset(BANNERS.stadiumLed);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = repeats;
  map.anisotropy = 4;
  const material = new T.MeshBasicMaterial({ map, toneMapped: false });
  const refresh = () => (map.needsUpdate = true);
  canvas.addEventListener('assetready', refresh);
  map.addEventListener('dispose', () => canvas.removeEventListener('assetready', refresh));
  return {
    map,
    material,
    update(dt: number, energy: number) {
      if (!reducedMotion?.matches) map.offset.x = (map.offset.x + dt * (0.055 + energy * 0.145)) % 1;
      material.color.setScalar(0.65 + Math.min(1, energy) * 0.46);
    },
  };
}
