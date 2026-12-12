import {
  type Ink,
  black,
  white,
  chrome,
  silver,
  gold,
  fade,
  shape,
  mirror,
  repeat,
  circle,
  star,
  full,
} from './artInk.ts';
import { dragon, tiger } from './broadcastSpirit.ts';

// Floor decals deliberately leave a broad transparent margin around the emblem
// to carry through the arena's surface shading and painted guide stripes.
function tobita(c: Ink) {
  const blue = '#142e59',
    red = '#fb342c';
  circle(c, 454, null, blue, 10);
  circle(c, 425, null, white, 23);
  circle(c, 426, null, blue, 10);
  circle(c, 391, null, blue, 27);
  repeat(c, 12, (i) => {
    circle(c, 477, null, i % 3 ? blue : red, 19, 0.03, 0.46);
    shape(c, 'M-31 -408L-3 -393L-31 -377H-4L24 -393L-4 -408Z', white);
  });
  c.rotate(-0.07);
  mirror(c, () => {
    shape(c, 'M28 -280H286L246 -232H88L76 -217H227L193 -178H54L44 -164H170L131 -120H31Z', red);
  });
  shape(c, 'M-96 -322H143L107 -272H51L-21 -138H-93L-28 -272H-133Z', blue, white, 13);
  shape(c, 'M-368 -129H417L369 48H-414Z', blue, white, 17);
  shape(c, 'M-307 58H339L311 157H-338Z', red, white, 10);
  c.textAlign = 'center';
  c.fillStyle = white;
  c.font = 'italic 900 181px "Arial Black", "DejaVu Sans", sans-serif';
  c.fillText('TOBITA', 0, 25, 723);
  c.font = 'italic 900 96px "Arial Black", "DejaVu Sans", sans-serif';
  c.fillText('CLUB RING', 0, 142, 582);
  c.translate(0, 253);
  for (let i = -1; i <= 1; i++) {
    c.save();
    c.translate(i * 109, 0);
    c.scale(i ? 0.74 : 1, i ? 0.74 : 1);
    shape(
      c,
      'M0 -58L15 -19L57 -18L24 7L35 46L0 23L-34 46L-24 7L-56 -18L-15 -19Z',
      i ? blue : red,
      white,
      11,
    );
    c.restore();
  }
}
function manganji(c: Ink) {
  const metal = fade(c, gold, -458, 450);
  const fire = fade(c, ['#fffec8', '#ffad14', '#f53c0a', '#9a0b25'], -478, -235);
  repeat(c, 16, () => {
    shape(
      c,
      'M-96 -278Q-120 -356 -39 -389L-67 -345Q-3 -364 40 -490Q83 -413 20 -368L78 -395Q110 -310 9 -256Z',
      fire,
      '#781626',
      8,
    );
    shape(c, 'M-51 -322Q-20 -340 22 -426Q29 -363 -12 -335L30 -351L8 -308Z', '#fff584');
  });
  circle(c, 349, '#6a091b', metal, 24);
  circle(c, 323, null, '#ff9920', 6);
  c.save();
  c.beginPath();
  c.arc(0, 0, 320, 0, full);
  c.clip();
  for (let j = -5; j <= 5; j++)
    for (let i = -3; i <= 3; i++) {
      c.save();
      c.translate(i * 114 + 57 * (j % 2), j * 69);
      shape(c, 'M-57 -35Q-54 9 0 42Q54 9 57 -35M-41 -23Q-38 3 0 27Q38 3 41 -23', null, '#bd2d16', 6);
      c.restore();
    }
  c.restore();
  // Vector seal for 覇 keeps the character intact without depending on CJK fonts.
  c.save();
  c.transform(4.25, 0, -0.16, 4.25, -205, -220);
  const glyph = new Path2D(
    'M4 6H98L94 13H4ZM10 18H92V40H10ZM18 24V34H35V24ZM43 24V34H58V24ZM66 24V34H84V24ZM35 12H43V19H35ZM58 12H66V19H58ZM3 48H56L53 54H3ZM15 43H22V58H37V43H44V64H15ZM9 68H49V84H9ZM16 73V79H42V73ZM3 88H54L52 94H3ZM25 62H33V105H25ZM59 46H95V101L88 105L77 96H87V52H67V77Q67 96 51 105Q59 91 59 76ZM66 62H88V68H66ZM66 78H88V84H66Z',
  );
  shape(
    c,
    glyph,
    fade(c, ['#ffaf24', '#fffad6', '#ffd035', '#ff7708', '#fff3ad'], 5, 100),
    '#520427',
    3,
  );
  c.restore();
}
function illusion(c: Ink) {
  const cyan = '#21faff',
    pink = '#ff2cbb';
  repeat(c, 8, (i) => {
    const tone = i % 2 ? cyan : pink;
    shape(c, 'M-175 -444L0 -494L175 -444L147 -417L0 -456L-147 -417Z', tone, black, 10);
    shape(c, 'M-130 -401L0 -430L130 -401L110 -385L0 -412L-110 -385Z', white);
    shape(c, 'M-109 -360L110 -360L77 -291H-77Z', black, tone, 9);
    for (let n = 0; n < 7; n++) {
      c.save();
      c.translate(n * 22 - 69, -350);
      shape(c, 'M0 0H13L-17 46H-30Z', tone);
      c.restore();
    }
    shape(c, 'M-48 -276L0 -250L48 -276V-250L0 -221L-48 -250Z', tone, black, 8);
  });
  c.transform(1, 0, -0.22, 1, 0, 0);
  shape(c, 'M-177 -135H-81V135H-177Z', pink, black, 17);
  shape(c, 'M-47 -86L2 -135H162V-60H46V60H162V135H2L-47 86Z', cyan, black, 17);
  shape(c, 'M-158 -116H-105M-28 -44V-82L9 -117H142', null, chrome, 9);
}
function asia(c: Ink) {
  const warm = ['#9b2703', '#f84011', '#ffd545'],
    cold = ['#103391', '#1373d2', '#27eeff'];
  circle(c, 445, black, fade(c, gold, -420, 420), 14);
  c.rotate(Math.PI / 2);
  repeat(c, 2, (i) => {
    const hue = i ? cold : warm;
    shape(
      c,
      'M0 -429A429 429 0 0 1 0 429A214 214 0 1 0 0 0A214 214 0 1 1 0 -429Z',
      fade(c, hue, -429, 429),
      white,
      8,
    );
    for (let j = 0; j < 4; j++) {
      c.save();
      c.rotate(-j * 0.17);
      shape(c, 'M384 -105Q448 159 137 382Q295 311 380 171L309 240Q421 95 384 -105Z', hue[2]);
      c.restore();
    }
    circle(c, 476, null, hue[1], 26, 0.02, Math.PI - 0.04);
    circle(c, 476, null, hue[2], 5, 0.06, Math.PI - 0.12);
    c.save();
    c.translate(8, -204);
    c.rotate(-Math.PI / 2);
    c.scale(0.87, 0.87);
    if (i) tiger(c);
    else dragon(c);
    c.restore();
  });
}
function world(c: Ink) {
  const blue = '#083086';
  const metal = fade(c, gold, -270, 241);
  circle(c, 396, fade(c, ['#174ddb', '#020e37', '#1030a5'], -390, 390), metal, 20);
  circle(c, 365, null, white, 5);
  repeat(c, 12, () => circle(c, 422, null, blue, 14, 0.01, 0.49));
  c.save();
  c.scale(1, 0.88);
  circle(c, 315, null, '#3a64bc', 5);
  for (const width of [101, 215, 278]) {
    c.beginPath();
    c.ellipse(0, 0, width, 315, 0, 0, full);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0, 315, width, 0, 0, full);
    c.stroke();
  }
  c.restore();
  mirror(c, () => {
    for (let i = 0; i < 10; i++) {
      c.save();
      c.rotate(-1.13 + i * 0.24);
      shape(c, 'M426 -68Q450 -4 490 21Q489 -28 426 -68Z', fade(c, gold, -81, 22), black, 4);
      c.restore();
    }
    shape(c, 'M110 -159H250Q254 26 68 72Z', metal, black, 12);
    shape(c, 'M141 -122H212Q203 -38 119 4Z', blue);
  });
  shape(
    c,
    'M-159 -211H159Q148 27 37 81V148L105 177V216H-105V177L-37 148V81Q-148 27 -159 -211Z',
    metal,
    black,
    14,
  );
  shape(c, 'M-167 -219H167V-176H-167ZM-116 170H116V228H-116Z', fade(c, silver, -220, 220), black, 10);
  shape(c, 'M-117 -161Q-92 10 -13 45Q-75 -18 -82 -161Z', white);
  c.save();
  c.translate(0, -57);
  star(c, 83, silver);
  c.restore();
  c.save();
  c.rotate(-0.37);
  shape(
    c,
    'M-429 -78C-791 217 759 195 422 -78C651 85 -642 112 -429 -78Z',
    fade(c, silver, -79, 164),
    black,
    9,
  );
  c.restore();
  repeat(c, 2, () => {
    c.save();
    c.translate(0, -314);
    star(c, 66);
    c.restore();
  });
}

export function mural(c: Ink, key: string) {
  c.translate(512, 512);
  c.lineJoin = 'round';
  switch (key) {
    case 'mural-manganji-crest':
      return manganji(c);
    case 'mural-illusion-cup':
      return illusion(c);
    case 'mural-asia-cup':
      return asia(c);
    case 'mural-world-cup':
      return world(c);
    default:
      return tobita(c);
  }
}
