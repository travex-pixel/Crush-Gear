import {
  type Ink,
  black,
  white,
  chrome,
  gold,
  silver,
  fade,
  mirror,
  repeat,
  shape,
  star,
  circle,
  wings,
} from './artInk.ts';
import { circuitSpirits } from './circuitSpirits.ts';
const red = ['#ffa62d', '#fffbb0', '#fc5227', '#8c0d21', '#e53214', '#ffc338'];
const ice = ['#2464a3', '#f3fffe', '#76fcff', '#1779e8', '#26568e', '#9affe6'];
const storm = ['#7658ff', '#fff2ff', '#fa88ff', '#6413b7', '#250e7a', '#bdccff'];
const jade = ['#117d88', '#fff', '#65ffb3', '#18ae86', '#026658', '#dbffb5'];
const dusk = ['#0a294a', '#deecff', '#5c6da4', '#272155', '#11284d', '#7ab8f0'];

function saw(c: Ink, hue: string[]) {
  c.save();
  c.rotate(-0.3);
  circle(c, 189, black, hue[2], 9);
  repeat(c, 16, () => {
    shape(c, 'M-35 -174L-17 -209L57 -233L33 -165Z', fade(c, hue, -232, -168), black, 6);
    shape(c, 'M0 -204L57 -233L35 -211Z', white);
  });
  circle(c, 171, null, hue[2], 8);
  circle(c, 162, null, hue[5], 3);
  repeat(c, 8, () => shape(c, 'M-31 -157L25 -157L-11 -90L-78 -61Z', fade(c, hue, -154, -80)));
  c.restore();
}
function bagua(c: Ink) {
  circle(c, 212, '#471a19', black, 10);
  circle(c, 202, null, '#ffd567', 5);
  circle(c, 154, null, '#ff7f11', 5);
  repeat(c, 8, (i) => {
    for (let k = 0; k < 3; k++) {
      const y = -195 + 13 * k;
      c.fillStyle = white;
      if (i & (1 << k)) {
        c.fillRect(-42, y, 36, 7);
        c.fillRect(6, y, 36, 7);
      } else c.fillRect(-42, y, 84, 7);
    }
  });
}
export function dragon(c: Ink) {
  const metal = fade(c, gold, -179, 149);
  // Layered neck and dorsal fins.
  const neck = 'M205 131Q31 228 -142 131Q-213 73 -154 -35Q-149 65 -13 95L101 79Z';
  shape(c, neck, metal, black, 11);
  shape(c, 'M-148 -7Q-225 144 113 140Q-119 199 -159 83Q-181 44 -148 -7Z', '#a3390a');
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(i * 35 - 108, 122 - (5 - i) ** 2 * 2.5);
    c.rotate(0.14 * (5 - i));
    shape(c, 'M-23 3Q-12 22 20 29Q2 17 -4 -8Z', '#ffe36b', '#9c2a0f', 3);
    c.restore();
  }
  shape(
    c,
    'M-50 122L-177 85L-131 71L-245 6L-151 -6L-240 -79L-120 -73L-193 -154L-72 -126L-74 -196L34 -93L17 46Z',
    '#fa6413',
    black,
    10,
  );
  shape(c, 'M-93 56L-197 -54L-88 -31L-158 -123L-75 -92L-31 -19Z', '#ffe438');
  shape(
    c,
    'M-54 -52L-209 -201L-132 -168L-138 -199L21 -87ZM-73 -34L-240 -119L-149 -94L-180 -143L-20 -69Z',
    metal,
    black,
    9,
  );
  shape(
    c,
    'M1 -51L135 -95L85 -42L226 -25L195 24L120 38L63 14L81 77L179 64L136 126L27 143L-89 35Z',
    metal,
    black,
    10,
  );
  shape(c, 'M-1 6L95 34L30 17L43 73L142 82L82 108L22 92Z', black);
  shape(
    c,
    'M49 34L91 43L73 59ZM88 37L106 38L98 58ZM134 39L165 27L154 73ZM99 78L115 63L120 76ZM60 68L72 54L84 80Z',
    white,
    black,
    3,
  );
  shape(c, 'M4 -102L93 -88L45 -66L100 -6L-65 78L-57 25L-154 51L-90 -28L-147 -69Z', metal, black, 7);
  shape(c, 'M24 -48L68 -22L-83 -68L-32 -23L-53 4L-1 -21L44 1L76 -29ZM172 -7L205 -18L191 1Z', black);
  shape(c, 'M-17 -43L56 -24L4 -17Z', '#5ffff7', black, 5);
  shape(c, 'M-92 -76L42 -90L62 -75L75 -48L32 -69ZM87 -24L110 -46L93 -64L161 -51L119 -49Z', white);
  const whisker = 'M153 20Q94 -8 -36 70Q-175 149 -316 53Q-155 191 -17 74Q70 6 153 20Z';
  shape(c, whisker, white, '#a24717', 5);
}
export function tiger(c: Ink) {
  const fur = fade(c, ice, -150, 174);
  mirror(c, () => {
    shape(c, 'M64 -94L101 -195L164 -206L193 -141L170 -78L120 -51Z', fur, black, 11);
    shape(c, 'M101 -127L142 -185L170 -143L147 -89Z', black);
  });
  shape(
    c,
    'M0 -178L91 -156L176 -84L158 -43L209 15L166 12L198 68L115 55L114 98L46 175L-46 175L-114 98L-115 55L-198 68L-166 12L-209 15L-158 -43L-176 -84L-91 -156Z',
    fur,
    black,
    10,
  );
  shape(
    c,
    'M-85 -161L0 -125L85 -161L53 -126L17 -107L8 -67L95 -109L45 -50L0 -30L-45 -50L-95 -109L-8 -67L-17 -107L-53 -126Z',
    black,
  );
  shape(c, 'M-92 46L0 13L92 46L54 164L0 191L-54 164Z', black);
  shape(c, 'M-41 146Q14 91 41 146L0 162Z', '#bd213a');
  mirror(c, () => {
    shape(
      c,
      'M174 -67L46 -16L118 -79L49 -24L101 -14L187 -40L126 1L166 16L104 24L140 49L81 34L103 -1L34 5Z',
      black,
    );
    shape(c, 'M124 -63L34 -24L62 -7L88 -16Z', '#fff045', black, 12);
    shape(c, 'M64 -30L74 -15L83 -40Z', black);
    shape(c, 'M58 -116L136 -78L26 -22L45 -66L95 -94Z', white);
    shape(c, 'M26 -1L129 37L68 82L5 52Z', chrome, black, 7);
    shape(c, 'M48 64L88 55L60 137Z', chrome, black, 6);
    shape(c, 'M34 49L159 19L45 34ZM42 54L182 61L48 41Z', '#2b5b97');
  });
  shape(c, 'M-47 22L-13 13L0 16L13 13L47 22L0 52Z', black);
}
function bull(c: Ink) {
  const armor = fade(c, red, -176, 176),
    horns = fade(c, gold, -172, 8);
  mirror(c, () => {
    shape(c, 'M53 -32Q278 71 330 -193Q353 61 119 90Z', horns, black, 16);
    shape(c, 'M113 1Q270 17 330 -193Q318 4 116 43Z', white);
    shape(c, 'M92 67Q280 38 320 -70Q282 58 110 79Z', '#a9400c');
    shape(c, 'M56 37L209 114L115 128Z', armor, black, 10);
  });
  shape(c, 'M-143 -37L-61 -104L0 -90L61 -104L143 -37L108 87L50 161L-50 161L-108 87Z', armor, black, 15);
  mirror(c, () => {
    shape(c, 'M0 41L73 -98L165 -115L102 14L56 44Z', '#901e1c', black, 9);
    shape(c, 'M26 37L146 -28L81 77Z', black);
    shape(c, 'M45 35L114 4L89 44Z', '#ffda28', black, 5);
    shape(c, 'M57 -47L109 -90L90 -34L0 45Z', white);
  });
  shape(c, 'M-85 88L0 58L85 88L71 153L0 175L-71 153Z', fade(c, silver, 58, 171), black, 9);
  shape(c, 'M-54 95L-18 115L-24 131L-59 118ZM54 95L18 115L24 131L59 118Z', black);
  circleAt(c, 0, 162, 40, null, black, 25);
  circleAt(c, 0, 162, 40, null, white, 10);
}
function circleAt(
  c: Ink,
  x: number,
  y: number,
  r: number,
  fill: string | null,
  edge: string,
  width: number,
) {
  c.save();
  c.translate(x, y);
  circle(c, r, fill, edge, width);
  c.restore();
}
function dinosaur(c: Ink) {
  c.save();
  c.rotate(-0.23);
  const lava = fade(c, red, -206, 185);
  shape(
    c,
    'M-285 129L-177 -12L-240 9L-147 -124L-174 -169L-31 -151L45 -193L79 -148L199 -120L244 -42L187 -3L130 -12L32 26L125 88L205 73L158 141L31 148L-122 81Z',
    lava,
    black,
    15,
  );
  shape(c, 'M-140 -91L-47 -159L128 -98L167 -65L-4 -81L-62 -42L-37 0Z', '#f9ad16');
  shape(c, 'M-97 1L22 -51L194 -34L53 18L87 94L168 101L9 122L-61 42L-219 93Z', '#651325', black, 9);
  shape(c, 'M-119 -24L-70 -99L69 -70L-32 -43Z', black);
  shape(c, 'M-62 -81L25 -69L-29 -54Z', white);
  shape(c, 'M168 -100L196 -76L143 -79Z', black);
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(21 + i * 33, 2 - 2 * i);
    shape(c, 'M0 2L28 -6L9 34Z', white, black, 5);
    if (i < 4) shape(c, 'M0 107L17 73L23 107Z', white, black, 4);
    c.restore();
  }
  c.restore();
}
function falcon(c: Ink) {
  const plasma = fade(c, storm, -88, 193);
  shape(
    c,
    'M-342 -201L-110 -79L-265 -78L-93 7L-196 20L-88 74L-211 156L-60 109L15 196L117 45L254 12L140 -67L28 -105L-93 -116Z',
    plasma,
    black,
    12,
  );
  shape(c, 'M135 -59Q237 -104 250 51Q222 15 189 23L101 47Z', fade(c, gold, -58, 43), black, 9);
  shape(c, 'M-200 -107L46 -31L-22 -36L-94 8L58 5L2 150L86 38L150 23L116 -47L15 -92L74 -70Z', chrome);
  shape(c, 'M-54 -75L170 -39L94 0Z', black);
  shape(c, 'M16 -51L135 -32L89 -20Z', '#96ffff');
  shape(c, 'M71 -38L90 -20L100 -38Z', black);
  shape(c, 'M-231 -112L-136 -86L-180 -52L-261 -62L-187 -40L-245 -6Z', white);
}
function phantom(c: Ink) {
  const armor = fade(c, dusk, -164, 151);
  shape(
    c,
    'M-279 134L-173 24L-227 13L-119 -78L-51 -166L76 -147L136 -75L128 -31L164 33L103 110L199 154L75 130L0 185Z',
    armor,
    black,
    11,
  );
  shape(
    c,
    'M-283 61L-139 -49L-23 91L-98 38L-28 143ZM-158 -21L-312 -99L-164 -95L-257 -162L-110 -92Z',
    '#081d3e',
  );
  shape(c, 'M-139 -86L-55 -176L87 -167L146 -55L86 -77L-28 -22Z', fade(c, silver, -170, 20), black, 9);
  shape(c, 'M-112 -49L88 -91L141 -51L152 13L37 42Z', black);
  shape(c, 'M-21 -32L72 -7L27 7ZM125 -35L146 -8L106 -7Z', '#75ffff');
  shape(c, 'M-89 4L76 27L143 -8L143 39L66 110L14 57Z', armor, black, 9);
  shape(c, 'M-76 21L92 57L28 59ZM-169 0L-77 120L-172 45Z', white);
}
function wolf(c: Ink) {
  c.save();
  c.rotate(-0.51);
  c.translate(18, -18);
  c.scale(0.9, 0.9);
  shape(
    c,
    'M-283 -60L-107 -221L-49 -107L4 -160L78 -73L229 -63L192 -3L62 24L172 85L152 125L6 102L-43 191L-70 111L-169 197L-158 133L-276 170L-182 38L-254 52L-155 -70Z',
    fade(c, silver, -222, 185),
    black,
    10,
  );
  shape(c, 'M-173 -67L-114 -187L-102 -103ZM-95 41L25 -11L160 -5L62 24L109 79L13 57L-108 158Z', black);
  shape(c, 'M-67 -84L144 -6L-47 -42L4 -19L-69 64L-170 106L-69 -1L-151 21L-96 -37L-151 -42Z', white);
  shape(c, 'M-53 -83L96 -43L28 -24Z', black);
  shape(c, 'M-1 -59L58 -42L29 -41Z', '#2efbff');
  shape(c, 'M186 -72L241 -61L223 -33L188 -39Z', black);
  shape(c, 'M112 8L152 1L126 46ZM68 7L103 8L78 39ZM80 65L66 36L60 60Z', white);
  c.restore();
}
function graphic(c: Ink, stem: string) {
  switch (stem) {
    case 'spirit-shining-sword':
      c.save();
      c.scale(1.9, 1);
      wings(c);
      c.restore();
      shape(
        c,
        'M-27 162L-39 -136L0 -241L39 -136L27 162Z',
        fade(c, gold, -200, 162, -32, 38),
        black,
        12,
      );
      shape(c, 'M0 -228L0 110L-23 -132Z', white);
      shape(
        c,
        'M-172 35L-69 56L0 76L69 56L172 35L102 100L30 138L23 227L-23 227L-30 138L-102 100Z',
        fade(c, gold, 38, 229),
        black,
        9,
      );
      c.translate(0, 109);
      star(c, 95);
      break;
    case 'spirit-dragon-king':
      bagua(c);
      dragon(c);
      break;
    case 'spirit-hurricane-bull':
      bull(c);
      break;
    case 'spirit-fire-spinner':
      saw(c, red);
      dinosaur(c);
      break;
    case 'spirit-lightning-mirage':
      for (const x of [-131, -70, 0]) {
        c.save();
        c.globalAlpha = x ? 0.22 : 1;
        c.translate(x, 0);
        falcon(c);
        c.restore();
      }
      break;
    case 'spirit-tiger-paw':
      tiger(c);
      c.rotate(0.71);
      c.scale(0.89, 0.89);
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.translate(176 + i * 60, -44);
        shape(c, 'M0 -236Q-105 -94 -58 224Q-18 -72 0 -236Z', chrome, '#0385ff', 7);
        c.restore();
      }
      break;
    case 'spirit-kougessen':
      circle(c, 195, null, jade[2], 5);
      circle(c, 164, null, white, 3);
      repeat(c, 4, () => shape(c, 'M-31 -194L0 -108L31 -194L0 -166Z', jade[3], white, 4));
      shape(
        c,
        'M-87 -222Q-284 118 298 70Q-88 249 -225 58Q-292 -53 -87 -222Z',
        fade(c, jade, -161, 182),
        black,
        13,
      );
      shape(c, 'M-141 -143Q-343 148 248 88Q-291 180 -141 -143Z', white);
      shape(c, 'M-335 195L216 -134L61 7Z', jade[2], black, 6);
      star(c, 87, jade);
      break;
    case 'spirit-mach-apex':
      circle(c, 197, black, '#ff9731', 11);
      repeat(c, 32, (i) => shape(c, 'M-3 -191H8L3 -150Z', i % 4 ? white : '#ff4013'));
      shape(
        c,
        'M-442 93L-70 -8L-292 -62L-89 -62L40 -172L-5 -53L375 -181L169 -34L363 37L52 77L-81 203L-36 85Z',
        fade(c, red, -147, 119),
        black,
        11,
      );
      shape(c, 'M-325 61L323 -155L30 -2L248 31L17 33Z', white);
      star(c, 81);
      break;
    case 'spirit-misty-strike':
      phantom(c);
      c.translate(207, 38);
      c.scale(0.72, 0.72);
      saw(c, dusk);
      star(c, 134, ice);
      break;
    default:
      for (let i = 0; i < 3; i++) circle(c, 146 + i * 39, null, ice[i + 1], 6);
      wolf(c);
  }
}

function palette(stem: string) {
  return stem.endsWith('mirage')
    ? storm
    : stem.endsWith('strike')
      ? dusk
      : stem.endsWith('kougessen')
        ? jade
        : stem.endsWith('sword') || stem.endsWith('king')
          ? gold
          : stem.endsWith('spinner') || stem.endsWith('apex')
            ? red
            : ice;
}

export function spirit(c: Ink, stem: string) {
  const circuit = circuitSpirits[stem];
  const hue = circuit?.hue ?? palette(stem);
  c.translate(512, 256);
  c.lineJoin = 'bevel';
  const glow = c.createRadialGradient(0, 0, 10, 0, 0, 254);
  glow.addColorStop(0, hue[2]);
  glow.addColorStop(1, hue[2] + '00');
  c.fillStyle = glow;
  c.fillRect(-258, -256, 516, 512);
  // Speed slashes frame the art. Preserve foil transparency at both edges.
  for (let i = 0; i < 34; i++) {
    const x = Math.sin(i * 41) * 61,
      y = 173 * Math.cos(i * 1.9);
    const length = 223 + Math.abs(Math.sin(i * 6)) * 225;
    c.save();
    c.translate(x, y);
    c.rotate(-0.16);
    shape(c, `M${-length} 0L${x} -12L${length} 0L0 6Z`, hue[i % 6]);
    c.restore();
  }
  c.save();
  c.scale(1.72, 0.9);
  for (let i = 0; i < 4; i++) {
    c.rotate(1.43);
    shape(
      c,
      'M-225 16Q-147 -266 110 -196Q-68 -185 -184 -14L-139 -54L-204 74Z',
      fade(c, hue, -190, 74),
      black,
      4,
    );
  }
  c.restore();
  c.save();
  if (circuit) circuit.draw(c, circuit.hue);
  else graphic(c, stem);
  c.restore();
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate((-1) ** i * (202 + 78 * i), -115 + i * 143);
    star(c, 29 + i * 8, hue);
    c.restore();
  }
}
