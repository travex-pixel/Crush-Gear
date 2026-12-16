import { Mesh, PlaneGeometry, ShaderMaterial, SpotLight, Vector2, Vector3 } from 'three';
import type { PerspectiveCamera, Scene } from 'three';

export interface ZenithCue {
  x: number;
  y: number;
  z: number;
  /** Normalized wall time of the KO shot, independent of slow motion. */
  u: number;
}

/**
 * One real spotlight and one optical pass. The lens bloom samples only the
 * halogen bank, avoiding full-frame blurs of the arena, white armour or HUD.
 * The light stays registered at zero intensity to keep the shader count stable.
 */
export class ZenithRig {
  private prepared = false;
  private readonly spot = new SpotLight(0xffedcc, 0, 19, 0.53, 0.65, 2);
  private readonly focus = new Vector3();
  private readonly uniforms = {
    gain: { value: 0 },
    aspect: { value: 1 },
    mark: { value: new Vector2() },
  };
  private readonly halo = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      vertexShader: `
        varying vec2 screen;
        void main(){
          screen = position.xy;
          gl_Position = vec4(screen,0.,1.);
        }`,
      fragmentShader: `
        uniform float gain, aspect;
        uniform vec2 mark;
        varying vec2 screen;
        void main() {
          vec2 p = (screen - vec2(0.,.57)) * vec2(aspect,1.);
          // Recessed reflector cups and a common backplate are opaque at
          // peak power. Outside the bank the same pass is purely additive.
          vec2 r = vec2(p.x, p.y + .19*p.x*p.x);
          vec2 lens = r / .066;
          float border = max(abs(lens.x)-4.5,abs(lens.y)-1.5);
          float frame = 1.-smoothstep(.15,.23,border);
          float rim = smoothstep(.04,.17,border)*(1.-smoothstep(.17,.26,border));
          float slot = smoothstep(4.48, 4.5, abs(lens.x)) + smoothstep(1.48, 1.5, abs(lens.y));
          float center = length(fract(lens+.5)-.5);
          float bulb = (1. - min(slot,1.)) * (1.-smoothstep(.1,.33,center));
          float cup = (1. - min(slot,1.)) * (1.-smoothstep(.29,.5,center));
          float hanger = (1.-smoothstep(.05,.13,abs(abs(lens.x)-3.65))) * step(1.5,lens.y);
          float bloom = exp(-6.2 * length(r * vec2(.59,1.)));
          float ray = exp(-abs(r.y)*58. - abs(r.x)*1.96);
          float t = clamp(-p.y / max(.18,.57-mark.y),0.,1.);
          float shaft = (1.-smoothstep(.02,.35+t*.14,abs(p.x-t*mark.x*aspect)))
                      * t * (1.-t);
          vec3 radiance = vec3(1.,.9,.74) * (bulb*3.4 + cup*.42 + bloom*.58 + shaft*.49)
                        + vec3(.48,.78,1.) * ray*.4;
          radiance += vec3(.65,.81,1.) * (rim*.38 + hanger*.15);
          gl_FragColor = vec4(radiance * gain, max(frame,hanger) * gain);
        }`,
    }),
  );

  constructor(scene: Scene) {
    this.halo.frustumCulled = false;
    this.halo.visible = false;
    this.halo.renderOrder = 999;
    this.spot.name = this.halo.name = 'ZENITH_FLOODLIGHT_KO';
    scene.add(this.spot, this.spot.target, this.halo);
  }

  reset() {
    this.halo.visible = false;
    this.spot.intensity = 0;
    this.uniforms.gain.value = 0;
  }

  update(camera: PerspectiveCamera, cue: ZenithCue | null, enabled: boolean) {
    if (!cue || !enabled || cue.u >= 1) {
      this.reset();
      // Register this permanent screen quad with the first arena render.
      // Zero vertices until the first knockout, like the spirit passes.
      this.halo.visible = !this.prepared;
      if (!this.prepared) this.halo.geometry.setDrawRange(0, 0);
      this.prepared = true;
      return 0;
    }
    const gain = Math.min(1, 0.12 + 9 * cue.u) * Math.min(1, (1 - cue.u) * 3.2);
    const { x, y, z } = cue;
    this.spot.position.set(x, y + 7.5, z);
    this.spot.target.position.set(x, y, z);
    this.spot.intensity = 320 * gain;
    camera.updateMatrixWorld();
    this.focus.set(x, y + 0.42, z).project(camera);
    this.uniforms.mark.value.set(this.focus.x, this.focus.y);
    this.uniforms.aspect.value = camera.aspect;
    this.uniforms.gain.value = gain;
    this.prepared = true;
    this.halo.geometry.setDrawRange(0, 6);
    this.halo.visible = true;
    return gain;
  }

  dispose() {
    this.spot.removeFromParent();
    this.spot.target.removeFromParent();
    this.spot.dispose();
    this.halo.removeFromParent();
    this.halo.geometry.dispose();
    this.halo.material.dispose();
  }
}
