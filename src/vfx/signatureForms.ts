// Static, locally authored cel geometry. Build once, then stream only the
// per-frame transforms through the same two passes as the sword and dragon.
import { Facets, spiritForms } from './spiritShapes.ts';
const TAU = Math.PI * 2;
type Point = [number, number, number];
type Palette = readonly [number, number, number];
const frost: Palette = [0xe9ffff, 0x56dfff, 0x187dff];
const fire: Palette = [0xfff6a1, 0xff9a0b, 0xfc2400];
const storm: Palette = [0xfffffe, 0x91aaff, 0x812fff];

function wheel(colours: Palette, teeth: number) {
  const form = new Facets();
  const p = (a: number, r: number, h = 0): Point => [Math.sin(a) * r, h, Math.cos(a) * r];
  for (let i = 0; i < 48; i++) {
    const a = (TAU * i) / 48,
      b = a + TAU / 48;
    form.panel(p(a, 0.88), p(a, 1), p(b, 1), p(b, 0.88), colours[i % 12 === 0 ? 0 : 1]);
  }
  for (let i = 0; i < teeth; i++) {
    const a = (TAU * i) / teeth,
      b = (TAU * (i + 1)) / teeth;
    form.tri(p(a, 0.98), p(b, 0.98), p(b, 1.35, 0.26), colours[2]);
    form.tri(p(a, 0.88), p(b, 0.88), p(b, 1.2, 0.24), colours[0]);
  }
  return form;
}
function spiral(colours: Palette) {
  const form = new Facets();
  function p(t: number, j: number, inner: number): Point {
    const a = t * TAU * 1.6 + (TAU * j) / 3;
    const r = 0.29 + t * 0.94;
    return [Math.cos(a) * r, t * 2.7 + inner * Math.sin(t * Math.PI), Math.sin(a) * r];
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 40; i++) {
      const a = i / 40,
        b = (i + 1) / 40;
      form.panel(p(a, j, 0), p(a, j, 0.27), p(b, j, 0.27), p(b, j, 0), colours[2]);
      form.panel(p(a, j, 0), p(a, j, 0.058), p(b, j, 0.058), p(b, j, 0), colours[0]);
    }
  return form;
}
function rake() {
  const form = new Facets();
  const p = (t: number, j: number, h: number): Point => [
    (j * 0.42 + 0.7) * (0.55 + t),
    Math.sin(t * Math.PI) * 1.16 + h * Math.sin(t * Math.PI),
    2.46 * t,
  ];
  for (let j = -1; j <= 1; j++)
    for (let i = 0; i < 12; i++) {
      const a = i / 12,
        b = (i + 1) / 12;
      form.panel(p(a, j, 0), p(a, j, 0.22), p(b, j, 0.22), p(b, j, 0), fire[1]);
      form.panel(p(a, j, 0), p(a, j, 0.066), p(b, j, 0.066), p(b, j, 0), fire[0]);
    }
  return form;
}
function prism(shape: Facets, rose: boolean) {
  const form = new Facets();
  form.xyz = shape.xyz;
  const rgb = shape.rgb;
  for (let i = 0; i < rgb.length; i += 3) {
    const r = rgb[i],
      g = rgb[i + 1],
      b = rgb[i + 2];
    if (rose) form.rgb.push(r, g * 0.66 + b * 0.28, r * 0.56 + b * 0.44);
    else form.rgb.push(0.6 * g + 0.4 * b, 0.8 * g + 0.2 * r, r);
  }
  return form;
}
export const variants = {
  black: {
    sword: prism(spiritForms.sword, true),
    firebird: prism(spiritForms.firebird, false),
    flight: prism(spiritForms.flight, false),
    aura: prism(spiritForms.flight, true),
    feather: prism(spiritForms.feather, true),
  },
  eagle: {
    sword: prism(spiritForms.sword, false),
    firebird: prism(spiritForms.firebird, false),
    flight: prism(spiritForms.flight, false),
    aura: spiritForms.aura,
    feather: prism(spiritForms.feather, false),
  },
};
export const sigils = {
  saw: wheel(fire, 16),
  pulse: wheel(frost, 0),
  shock: wheel(fire, 0),
  bolt: wheel(storm, 5),
  funnel: spiral(frost),
  drill: spiral(storm),
  flame: spiral(fire),
  claw: rake(),
};
