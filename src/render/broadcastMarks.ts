import {
  type Ink,
  full,
  white,
  black,
  chrome,
  silver,
  gold,
  repeat,
  fade,
  shape,
  circle,
  rays,
  wings,
  star,
} from './artInk.ts';

function turbine(c: Ink) {
  const rim = fade(c, silver, -230, 240);
  circle(c, 239, rim, black, 11);
  circle(c, 222, '#15243c', black, 6);
  repeat(c, 10, () => {
    shape(c, 'M-56 -213L-25 -216L-11 -209L17 -211L29 -218L58 -211L53 -194L-51 -194Z', rim, black, 4);
    shape(c, 'M-15 -218H15L8 -213H-8Z', '#142039');
    shape(c, 'M-9 -226H10L14 -221L8 -216H-9L-14 -221Z', rim, black, 2);
    shape(c, 'M-5 -222H5L8 -219H-5Z', '#0a1e30');
    circle(c, 227, null, '#f8feff', 2, -Math.PI / 2 - 0.23, 0.46);
  });
  circle(c, 191, '#071730', '#4ea7c5', 4);
  const cyan = ['#1067a4', '#52def7', '#eaffff', '#63d1d7', '#0771a5', '#42eafa'];
  repeat(c, 3, () => {
    shape(
      c,
      'M-16 30C-192 -28 -17 -220 86 -218C-3 -184 -28 -87 14 -38L177 -113Q92 -27 44 52Z',
      fade(c, cyan, -218, 89, 65, -76),
      black,
      11,
    );
    shape(c, 'M-16 16Q-116 -87 53 -208Q-133 -91 -16 16ZM34 -46L168 -108L37 -15Z', chrome);
    shape(c, 'M27 -185Q-57 -111 1 -30L-25 -9Q-89 -78 27 -185Z', '#0482ad');
    shape(c, 'M-65 -31Q-97 -115 16 -191Q-74 -115 -51 -53L-26 -9Z', '#1bbeea');
    shape(c, 'M-52 -111L-45 -101L-25 -130L-28 -151Z', '#0078a8');
    shape(c, 'M-42 -53L-21 -22L-35 -83L-47 -91Z', '#0a6a94');
    shape(c, 'M-168 -31Q-130 -132 -46 -150Q-145 -105 -168 -31Z', '#67e8f9');
    shape(c, 'M-175 -80L-132 -125L-155 -123L-120 -167L-159 -132L-178 -132Z', '#a3ffff');
  });
  circle(c, 67, rim, black, 10);
  repeat(c, 6, () => shape(c, 'M-8 -64L-10 -52L10 -52L8 -64Z', black));
  circle(c, 49, '#14476d', black, 6);
  circle(c, 42, fade(c, ['#f9ffff', '#10c9ef', '#07366d'], -44, 40), chrome, 3);
  circle(c, 30, rim, black, 5);
  circle(c, 19, '#354362', '#d8eeff', 4);
}
function dash(c: Ink) {
  c.scale(0.94, 0.94);
  shape(
    c,
    'M-251 61L-119 -52L-165 -81L32 -147L217 -28L126 42L-65 148L-97 98L-247 154L-142 44Z',
    '#670f21',
    black,
    15,
  );
  const flares = ['#ff8934', '#fff', '#ffd400', '#ff9d02', '#ff4812', '#a62f14'];
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(i * 150 - 80, 0);
    shape(
      c,
      'M-110 -174L54 -136L178 0L54 136L-110 174L1 24L-36 -1L-5 -39Z',
      fade(c, flares, -169, 181),
      black,
      16,
    );
    shape(c, 'M-110 -174L54 -136L178 0H138L3 -112L-44 -120Z', white);
    shape(c, 'M-79 148L120 0L37 104ZM-25 -113L115 0L42 -86Z', '#b33d1d');
    shape(c, 'M-14 -76L96 0L-14 76L43 0Z', '#fff2bd');
    c.restore();
  }
  shape(c, 'M-78 3L-266 -25L-162 10L-229 42Z', '#ffcf2a', black, 6);
}
function medal(c: Ink) {
  const brass = fade(c, gold, -130, 117);
  shape(c, rays(28, 255, 182, 89, 7), '#fcda5e', black, 6);
  shape(c, rays(32, 229, 165, 105, 19), white);
  wings(c);
  circle(c, 134, brass, black, 8);
  circle(c, 119, '#773b11', white, 4);
  repeat(c, 24, () => shape(c, 'M-11 -122L-4 -146H9L11 -122Z', brass, black, 3));
  repeat(c, 20, () => circle(c, 110, null, '#ffcb26', 12, -0.12, 0.24));
  circle(c, 95, brass, white, 4);
  c.save();
  c.rotate(Math.PI / 4);
  star(c, 147);
  c.restore();
  star(c, 235);
  repeat(c, 4, () => {
    shape(c, 'M0 -206L-10 -118L-26 -35L-112 -10L-20 -21Z', white);
    shape(c, 'M-152 -124L-136 -89L-196 -106L-148 -97L-134 -81Z', '#ffdf22', white, 2);
  });
  star(c, 69);
}
function explosive(c: Ink) {
  const red = '#ba2324';
  // An irregular double shoulder on each ray makes the burst read at HUD scale.
  const impact = new Path2D();
  for (let i = 0; i < 16; i++) {
    const a = (i * full) / 16;
    for (const [offset, r] of [
      [0, i % 2 ? 213 : 235],
      [0.096, 132],
      [0.16, 159],
      [0.198, 115],
      [0.302, 132],
    ]) {
      impact.lineTo(r * Math.cos(a + offset), r * Math.sin(a + offset));
    }
  }
  impact.closePath();
  repeat(c, 16, () => {
    shape(
      c,
      'M-24 -119L-67 -220L-39 -191L-18 -177L-18 -155L14 -91Z',
      fade(c, ['#fd8323', '#181625', '#ff6600'], -199, -118),
      black,
      5,
    );
    shape(c, 'M-76 -193L-70 -178L-77 -184Z', '#ffba31');
  });
  for (const [size, fill, edge, width] of [
    [1, red, '#611d1b', 11],
    [0.89, '#fb4727', red, 6],
    [0.787, black, '#5c1c13', 6],
    [0.735, '#ffad11', black, 4],
    [0.614, '#ffea64', '#fea127', 5],
    [0.53, white, '#ffcc21', 4],
    [0.458, '#ff5526', black, 8],
    [0.379, red, '#911816', 6],
  ] as const) {
    c.save();
    c.scale(size, size);
    shape(c, impact, fill, edge, width);
    c.restore();
  }
  shape(c, rays(16, 96, 61, 19, 7), '#e52c20');
}
export function badge(c: Ink, stem: string) {
  c.translate(256, 256);
  c.lineJoin = 'bevel';
  if (stem === 'badge-vt-spin') turbine(c);
  else if (stem === 'badge-vt-dash') dash(c);
  else if (stem === 'badge-perfect-launch') medal(c);
  else explosive(c);
}
// Two identical cells. Every dash on the perimeter and every LED in the grille
// has a period that divides the cell width, so UV scrolling crosses a clean seam.
export function led(c: Ink) {
  const blue = '#31bffd',
    red = '#ff405c',
    amber = '#ffc433';
  c.fillStyle = '#081536';
  c.fillRect(0, 0, 2048, 256);
  c.save();
  for (const y of [19, 217]) {
    for (let n = 0; n <= 32; n++) {
      c.save();
      c.translate(n * 32 + 8, y);
      shape(c, 'M0 0h26l-16 19h-26Z', [amber, blue, blue, red][n % 4]);
      c.restore();
    }
  }
  c.transform(1, 0, -0.16, 1, 20, 0);
  c.fillStyle = '#0f2851';
  c.fillRect(6, 52, 1012, 146);
  c.strokeStyle = blue;
  c.lineWidth = 3;
  c.strokeRect(20, 54, 984, 148);
  for (let a = 0; a < 3; a++) {
    c.fillStyle = [blue, amber, red][a];
    c.fillRect(40 + a * 39, 65, 30, 125);
  }
  c.fillStyle = amber;
  c.fillRect(175, 54, 657, 10);
  c.fillRect(175, 193, 657, 9);
  c.font = 'italic 900 78px "Arial Black", "DejaVu Sans", sans-serif';
  c.textBaseline = 'middle';
  for (const [word, x, w, color] of [
    ['GFA', 201, 146, amber],
    ['//', 360, 49, blue],
    ['TURBO', 427, 189, white],
    ['//', 627, 52, red],
    ['ARENA', 694, 137, blue],
  ] as const) {
    c.fillStyle = color;
    c.fillText(word, x, 133, w);
  }
  for (let n = 0; n < 4; n++) {
    c.fillStyle = [amber, blue, red, blue][n];
    c.fillRect(866, 69 + n * 15, 119 - n * 15, 9);
  }
  for (let n = 0; n < 10; n++) {
    const h = 18 + ((21 * n + 15) % 47);
    c.fillStyle = [amber, blue, blue, red][n % 4];
    c.fillRect(863 + n * 12, 190 - h, 8, h);
  }
  c.restore();
  c.drawImage(c.canvas, 0, 0, 1024, 256, 1024, 0, 1024, 256);
  c.fillStyle = '#04102491';
  c.beginPath();
  for (let x = 0; x <= 2048; x += 4) c.rect(x, 0, 1, 256);
  for (let y = 0; y <= 256; y += 4) c.rect(0, y, 2048, 1);
  c.fill();
}
