// Signed distances in chassis space. The hairline tears across the nose,
// forks along the spine and reaches the rear at critical damage. Width is
// filtered in screen pixels, so the dark seam survives broadcast framing.
export const armourGLSL = /* glsl */ `
uniform vec2 kitCrack;
float chip(float t) {
  return abs(fract(t * 5.4 + .17) - .5) * .17
       - abs(fract(t * 13.3) - .5) * .072;
}
vec3 armourCrack(vec3 light, vec3 p, float damage) {
  if (damage < .45) return light;
  float x = p.x * kitCrack.x;
  float z = p.z - kitCrack.y + .16 + .28 * (p.y - .65);
  float progress = smoothstep(.45,.70,damage);
  float deep = smoothstep(.56,.92,damage);
  float split = smoothstep(.84,1.,damage);
  float mainCut = z - .16 - x * .55 + chip(x);
  float fork = x + (z - .14) * .27 - chip(z);
  float rear = z + .52 + .68 * x - chip(x + .4);
  float a = max(abs(mainCut), (abs(x - .22 + progress * .22) - progress * .86) * .48);
  float b = max(abs(fork) * 1.28, max(z - .12, .25 - z - deep * 1.28) * .55);
  float c = max(abs(rear), (abs(x - .18) + .1 - split * 1.04) * .54);
  float d = min(a,min(b,c));
  float px = clamp(max(fwidth(x),fwidth(z)),.002,.04);
  float width = (.014 + .012 * deep + .009 * split + .35 * px) * progress;
  float depth = smoothstep(.28,.45,p.y) * progress;
  float seam = 1. - smoothstep(width, width + .72 * px, d);
  float rim = 1. - smoothstep(width + .007, width + .008 + px, d);
  float core = 1. - smoothstep(width * .29, width * .36 + .52 * px, d);
  float burn = 1. - smoothstep(width, width * 3.5 + .018, d);
  light *= 1. - depth * burn * .62;
  vec3 bareEdge = mix(vec3(.43,.5,.56), vec3(.95,.12,.009), deep);
  light = mix(light,bareEdge,depth * rim);
  light = mix(light,vec3(.009,.003,.012),depth * seam);
  return light + vec3(1.,.09 + .2 * split,.012) * core * depth * (.36 + .83 * deep + .36 * split);
}
`;
