import * as T from 'three';

let lightBox: T.DataTexture | undefined;
export function studioLighting() {
  if (lightBox) return lightBox;
  // Strip softboxes form long moving highlights on the chrome weapons and hubs.
  // sRGB pixels, converted to radiance by Three's environment prefilter.
  const w = 128,
    h = 64,
    texels = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = j < 28 ? [72, 73, 74] : j < 33 ? [25, 35, 50] : [80, 96, 115];
      const key = i > 11 && i < 44 && j > 41 && j < 48,
        edge = i > 68 && i < 85 && j > 36 && j < 55;
      const strip = i > 101 && i < 124 && j > 44 && j < 47;
      const col = key ? [255, 239, 211] : edge ? [187, 220, 255] : strip ? [252, 250, 232] : c;
      texels.set([col[0], col[1], col[2], 255], (i + j * w) * 4);
    }
  lightBox = new T.DataTexture(texels, w, h, T.RGBAFormat);
  lightBox.colorSpace = T.SRGBColorSpace;
  lightBox.mapping = T.EquirectangularReflectionMapping;
  lightBox.magFilter = T.LinearFilter;
  lightBox.minFilter = T.LinearFilter;
  lightBox.needsUpdate = true;
  return lightBox;
}
