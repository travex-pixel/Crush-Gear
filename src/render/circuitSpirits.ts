// Original cut-in illustrations. Keep the eye / action in the middle third:
// the outer feathers, arcs and ribbons can bleed out of a narrow slash panel.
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
  circle,
  star,
} from './artInk.ts';

type Spirit = { hue: string[]; draw: (c: Ink, hue: string[]) => void };
export const circuitSpirits: Readonly<Record<string, Spirit | undefined>> = {
  'spirit-yuuya': {
    hue: ['#164ed3', '#eafcff', '#5ccfff', '#1734aa', '#0c185e', '#fab828'],
    draw: dive,
  },
  'spirit-suzaku': {
    hue: ['#bc0346', '#fffbe1', '#ffcb2a', '#f92d1e', '#860233', '#fc4146'],
    draw: flameBird,
  },
  'spirit-tentacle': {
    hue: ['#8a6699', '#ffffff', '#73ffdc', '#138892', '#432457', '#c783e0'],
    draw: kraken,
  },
  'spirit-stag': {
    hue: ['#ea2480', '#fff6ff', '#55e9be', '#7a1045', '#400e47', '#f643aa'],
    draw: antlers,
  },
  'spirit-griffon': {
    hue: ['#853df3', '#f8eeff', '#4fffdc', '#6131ca', '#31145c', '#c683f7'],
    draw: griffon,
  },
  'spirit-zebra': {
    hue: ['#e4eaff', '#ffffff', '#ff99fa', '#a834ce', '#151543', '#cfdafa'],
    draw: zebra,
  },
  'spirit-tiger': {
    hue: ['#bd6d16', '#fff5ef', '#ff9ced', '#cf226d', '#681543', '#ffb62d'],
    draw: vortexTiger,
  },
  'spirit-aero': {
    hue: ['#a143ed', '#eafcff', '#49dcff', '#5612a1', '#3c1b6e', '#fb36c8'],
    draw: arcRotor,
  },
  'spirit-shoukou': {
    hue: ['#c78c55', '#fffbd9', '#ffd994', '#a40453', '#680c36', '#f02d68'],
    draw: charger,
  },
  'spirit-breakburn': {
    hue: ['#cb2700', '#fffee8', '#fff252', '#ee5505', '#961521', '#ff9f13'],
    draw: viper,
  },
  'spirit-kaiser': {
    hue: ['#b4011a', '#fffee1', '#ffc209', '#ff1836', '#72092a', '#ed4c12'],
    draw: inferno,
  },
  'spirit-blitz': {
    hue: ['#eeffff', '#f8fff7', '#f8ef02', '#299eef', '#133078', '#73ebff'],
    draw: meteor,
  },
};

function dive(c: Ink, h: string[]) {
  c.rotate(-0.24);
  mirror(c, () => {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(0, i * 23);
      c.rotate(i * 0.12);
      const plume = 'M16 -3Q110 -122 358 -175L231 -90L273 -97Q184 -20 16 6Z';
      shape(c, plume, fade(c, silver, -172, 10), black, 11);
      shape(c, 'M43 -15L318 -155L190 -72Z', white);
      shape(c, 'M41 -10L159 -50L138 -32L249 -87Q159 -15 41 -10', h[3]);
      c.restore();
    }
    shape(c, 'M15 65Q89 -96 257 -101L203 -70L235 -70L109 -2L112 19Z', fade(c, h, -130, 40), black, 14);
    shape(c, 'M34 36L183 -70L72 31Z', h[5]);
  });
  shape(
    c,
    'M-122 -135L-36 -97L0 -195L36 -97L122 -135L84 -20L111 -48L46 88L0 139L-46 88L-111 -48L-84 -20Z',
    fade(c, silver, -142, 147),
    black,
    17,
  );
  mirror(c, () => {
    shape(c, 'M1 27L20 -80L109 -118L64 -38Z', white);
    shape(c, 'M43 83L119 -39L68 78Z', h[3], black, 6);
    shape(c, 'M5 42L129 -62L65 53Z', black);
    shape(c, 'M21 35L101 -27L61 37Z', h[2]);
    shape(c, 'M42 16L64 2L52 34Z', black);
  });
  shape(c, 'M0 19L51 68L0 222L-51 68Z', fade(c, gold, 25, 222), black, 12);
  shape(c, 'M0 33L0 201L-34 73Z', white);
  shape(c, 'M0 -132L25 -65L0 -2L-25 -65Z', h[0], black, 8);
  shape(c, 'M0 -122V-26L-17 -65Z', h[2]);
}

function flameBird(c: Ink, h: string[]) {
  mirror(c, () => {
    shape(
      c,
      'M8 15C167 58 148 -231 366 -200Q293 -182 269 -117Q349 -171 389 -109Q328 -128 294 -50L341 -80Q319 5 212 35Q273 64 315 5Q280 146 135 109Q174 180 253 137Q167 238 34 109Z',
      fade(c, h, -194, 155),
      black,
      16,
    );
    shape(
      c,
      'M14 81Q134 -11 210 -116L189 -49L304 -155L217 -25L281 -54L148 55L249 42L143 73L176 119L65 94Z',
      h[2],
      h[4],
      8,
    );
    shape(c, 'M87 62L174 -52L157 -5L205 -21Z', white);
  });
  shape(
    c,
    'M0 205Q-142 29 -101 -90L-51 -33Q-68 -164 37 -221L21 -133L97 -174L54 -56L133 -88Q80 82 0 205Z',
    fade(c, h, -170, 181),
    black,
    15,
  );
  mirror(c, () => {
    shape(c, 'M3 80L20 8L148 -69L90 28L48 65Z', h[4], black, 8);
    shape(c, 'M25 44L116 -30L62 41Z', h[2]);
    shape(c, 'M47 23L70 9L55 32Z', black);
    shape(c, 'M8 5L135 -105L118 -49Z', white);
    shape(c, 'M27 111L148 22L88 102L114 100L18 174Z', h[0], black, 7);
  });
  shape(c, 'M-39 94L0 43L39 94L0 192Z', fade(c, gold, 41, 190), black, 10);
  shape(c, 'M-32 94L0 55L0 171Z', white);
  shape(c, 'M-31 -62L16 -174L-4 -72L40 -99L-4 -12Z', h[2]);
}

function kraken(c: Ink, h: string[]) {
  // Sweep the arms around the dome in two depth layers.
  const siphon =
    'M48 55C206 -14 121 -177 275 -166C375 -159 369 -41 291 -52C335 -93 273 -136 248 -68C222 7 287 117 73 147Z';
  mirror(c, () => {
    shape(c, siphon, fade(c, h, -166, 116), black, 16);
    shape(c, 'M151 67C255 -26 156 -173 317 -137Q226 -151 221 -66Q221 46 151 67', white);
    shape(c, 'M93 28Q174 81 287 4Q336 -31 388 6Q329 3 300 119Q236 214 66 109Z', h[0], black, 14);
    shape(c, 'M148 96Q256 97 353 9Q265 128 148 96Z', h[2]);
  });
  shape(
    c,
    'M-151 -81Q-125 -201 0 -219Q125 -201 151 -81L131 36L64 119L-64 119L-131 36Z',
    fade(c, h, -175, 127),
    black,
    17,
  );
  mirror(c, () => {
    shape(c, 'M37 -184Q131 -154 123 -78L86 -115Z', white);
    c.save();
    c.translate(25, 68);
    c.scale(0.88, -0.72);
    shape(c, siphon, fade(c, [h[5], h[0], h[4]], -166, 95), black, 15);
    shape(c, 'M74 24Q138 -13 155 -84Q125 -3 205 -107Q168 29 74 24', h[2]);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(226 + i * 3, -20 + i * 33);
      circle(c, 12 - i, h[2], black, 6);
      c.restore();
    }
    c.restore();
    shape(
      c,
      'M5 35Q121 54 134 125Q161 201 73 224Q112 159 42 138L5 112Z',
      fade(c, h, 21, 217),
      black,
      12,
    );
    shape(c, 'M7 26Q42 -72 181 -88L104 28L54 42Z', h[4], black, 10);
    shape(c, 'M26 13Q75 -45 154 -67L86 17Z', h[2]);
    shape(c, 'M61 -12L94 -39L78 14Z', black);
    shape(c, 'M16 -55L73 -118L113 -99L72 -95Z', h[3]);
    shape(c, 'M35 59Q163 104 103 187Q131 116 35 59Z', white);
  });
  shape(c, 'M-31 66L0 34L31 66L0 161Z', chrome, black, 10);
}

function antlers(c: Ink, h: string[]) {
  const bronze = fade(c, silver, -220, 15);
  mirror(c, () => {
    shape(
      c,
      'M24 33L117 -86L105 -185L168 -109L196 -221L220 -123L308 -194L231 -71L143 -19L319 -57L206 15Z',
      bronze,
      black,
      15,
    );
    shape(c, 'M78 0L141 -71L124 -139L161 -91L199 -180L192 -71Z', h[2], black, 8);
    shape(c, 'M148 -24L222 -84L264 -138L223 -68Z', white);
    shape(c, 'M38 88L206 74L286 -13L232 109L125 142Z', h[3], black, 12);
    shape(c, 'M95 109L223 91L193 118Z', h[2]);
  });
  shape(
    c,
    'M-164 -37L-61 -83L0 -58L61 -83L164 -37L142 79L63 141L0 169L-63 141L-142 79Z',
    fade(c, [h[5], h[0], h[3], h[4], h[5]], -109, 170),
    black,
    14,
  );
  mirror(c, () => {
    shape(c, 'M13 81L39 39L182 -28L127 72Z', black);
    shape(c, 'M47 58L148 1L113 58Z', h[2]);
    shape(c, 'M25 29L52 -43L136 -24Z', white);
    shape(c, 'M42 121L141 76L114 177L4 224L61 154Z', bronze, black, 11);
  });
  shape(c, 'M0 -176L67 -92L0 101L-67 -92Z', fade(c, h, -176, 68), black, 13);
  shape(c, 'M0 -154L0 72L-46 -95Z', h[0]);
  shape(c, 'M0 -114L22 -81L0 -24L-22 -81Z', white, black, 7);
}

function griffon(c: Ink, h: string[]) {
  shape(
    c,
    'M-103 -101L211 -205L152 -135L289 -169L215 -81L346 -54L195 19L317 74L138 109L171 192L12 146L-32 200L-149 84Z',
    fade(c, h, -198, 197),
    black,
    16,
  );
  shape(c, 'M-54 -19L260 -145L156 -62L301 -52L101 -9L202 51L79 45L104 129L-20 58Z', h[3], black, 8);
  shape(c, 'M-20 -69Q100 -215 231 -221L134 -121L158 -137L89 -50Z', h[5], black, 14);
  shape(c, 'M22 -84L177 -190L86 -83Z', h[4]);
  shape(
    c,
    'M-150 -91Q-118 -192 99 -161L51 -127L129 -99L77 -54L157 -63L80 -8L107 22L35 44L65 111L-132 42Z',
    fade(c, silver, -165, 31),
    black,
    14,
  );
  shape(c, 'M-162 -24L31 -99L-41 -18L27 -27L-16 9L54 48L-109 23Z', black);
  shape(c, 'M-130 -35L-15 -67L-65 -20Z', h[2]);
  shape(c, 'M-84 -51L-63 -58L-70 -28Z', black);
  shape(c, 'M-204 31L-42 17L-127 148L-228 171L-163 110Z', h[4], black, 15);
  shape(c, 'M-199 151L-68 91L-123 167L-229 186Z', fade(c, gold, 84, 176), black, 10);
  shape(c, 'M-172 12L-101 16L-161 128Z', white, black, 9);
  shape(
    c,
    'M-267 120Q-300 13 -173 -51L-107 0L-25 4L-132 53Q-254 43 -267 120Z',
    fade(c, gold, -52, 110),
    black,
    13,
  );
  shape(c, 'M-252 41L-175 -33L-150 -9Z', white);
  shape(c, 'M-193 -3L-157 -16L-169 4Z', black);
  shape(c, 'M-235 -132L-132 -105L57 -144L-127 -43Z', white, black, 10);
  shape(c, 'M-174 -87L-57 -99L-128 -61Z', h[2]);
}

function zebra(c: Ink, h: string[]) {
  shape(
    c,
    'M-89 -106Q85 -244 335 -90L202 -86L357 20L203 4L314 128L100 61L177 174L-35 115Z',
    fade(c, h, -165, 147),
    black,
    17,
  );
  shape(c, 'M65 -132L264 -102L142 -91L283 -11L74 -67L176 59L11 8Z', white);
  shape(
    c,
    'M-111 -110L-87 -220L-38 -150L74 -213L43 -139Q106 -91 204 71L127 39L199 192L66 139L55 188L-72 48L-165 152L-254 149L-282 95L-167 -83Z',
    fade(c, [white, chrome, h[5], white, h[2]], -210, 186),
    black,
    17,
  );
  shape(c, 'M-75 -104L-27 -138L-113 16L75 -58L-93 66L-45 17L-183 101Z', black);
  shape(
    c,
    'M3 -121L82 -78L-52 -15ZM72 -6L173 53L100 30L7 2ZM-51 56L123 85L27 93L139 143L-11 102Z',
    black,
  );
  shape(c, 'M-184 -59L-46 -89L-120 -1L-183 22L-158 -30Z', black);
  shape(c, 'M-154 -40L-79 -66L-129 -21Z', h[2]);
  shape(c, 'M-273 86L-201 56L-161 106L-176 139L-247 139Z', h[4]);
  shape(c, 'M-247 92L-198 83L-229 107Z', h[2]);
  shape(
    c,
    'M-250 -60L-149 -152L-44 -148L-103 -115L-24 -130L-233 -52L-179 -92Z',
    fade(c, h, -145, -44),
    black,
    9,
  );
  shape(c, 'M-259 122L-171 105L-238 131Z', white);
}

function vortexTiger(c: Ink, h: string[]) {
  c.rotate(0.12);
  repeat(c, 3, () => {
    shape(
      c,
      'M-263 38Q-162 -303 195 -100Q81 -198 -47 -104Q-93 -93 -228 84L-183 -39Z',
      fade(c, h, -204, 83),
      black,
      12,
    );
    shape(c, 'M-220 3Q-74 -205 143 -115Q-52 -197 -220 3Z', white);
  });
  mirror(c, () => {
    shape(c, 'M12 -87Q113 -189 203 -189Q203 -81 149 -15Z', h[5], black, 14);
    shape(c, 'M91 -99L175 -156L131 -39Z', h[2], black, 8);
  });
  shape(
    c,
    'M-172 -13Q-144 -148 0 -147Q144 -148 172 -13L209 53L162 50L189 94L83 123L0 202L-83 123L-189 94L-162 50L-209 53Z',
    fade(c, [white, h[5], h[0], h[5], white], -152, 187),
    black,
    17,
  );
  shape(c, 'M-59 -138L0 -147L59 -138L29 -115L0 -31L-29 -115Z', black);
  shape(c, 'M-79 52L0 69L79 52L42 149L0 169L-42 149Z', black);
  mirror(c, () => {
    shape(
      c,
      'M34 -59L91 -125L120 -97ZM59 -25L153 -74L133 -27ZM101 59L169 6L184 34ZM113 89L159 54L166 80Z',
      black,
    );
    shape(c, 'M6 31L48 -16L143 -16L80 47Z', black);
    shape(c, 'M38 22L65 -2L111 -3L74 31Z', h[2]);
    shape(c, 'M58 7L79 0L70 23Z', black);
    shape(c, 'M22 94L88 71L46 182Z', white, black, 10);
    shape(c, 'M0 58L20 35L157 33L93 86L29 104L0 83Z', chrome, black, 7);
    shape(c, 'M67 57L254 22L72 65ZM61 76L242 95L79 82Z', h[4]);
  });
  shape(c, 'M-42 48L0 42L42 48L0 78Z', h[3], black, 9);
}

function arcRotor(c: Ink, h: string[]) {
  const metal = fade(c, silver, -210, 185);
  c.rotate(0.13);
  mirror(c, () => {
    shape(c, 'M27 -13L203 -158L200 -114L381 -186L274 -91L332 -97L130 49L19 58Z', metal, black, 14);
    shape(c, 'M74 17L294 -127L226 -65L266 -68L122 29Z', h[5], black, 7);
  });
  circle(c, 140, h[4], black, 16);
  repeat(c, 5, () => {
    shape(c, 'M-32 -31Q-141 -189 134 -207L75 -164L112 -167Q22 -110 40 -34Z', metal, black, 13);
    shape(c, 'M-11 -31Q-104 -142 101 -197Q-67 -129 -11 -31', white);
    shape(c, 'M21 -42L-24 -87L-8 -128L53 -154L15 -118L45 -128Z', h[3]);
  });
  repeat(
    c,
    5,
    () => {
      shape(c, 'M0 0L-14 -151L23 -120L83 -219L31 -85L9 -97L42 -21Z', h[2], h[4], 8);
      shape(c, 'M-3 -43L-7 -131L22 -111L57 -168L24 -96L5 -110Z', white);
    },
    0.59,
  );
  circle(c, 77, metal, black, 14);
  circle(c, 59, h[5], black, 10);
  shape(c, 'M-82 26L33 -108L19 -25L89 -41L-31 105L-13 17Z', white, h[4], 10);
}

function charger(c: Ink, h: string[]) {
  const copper = fade(c, ['#f6f7d4', '#ffdc97', '#a14324', '#57201a', '#d79956', '#ffe1ac'], -150, 167);
  mirror(c, () => {
    shape(c, 'M34 55L166 69L265 -45L345 -21L296 72L185 142L46 128Z', copper, black, 16);
    shape(c, 'M190 88L267 -16L315 -8L278 23L248 21L217 92Z', white);
    shape(c, 'M93 49L131 -123L269 -145L226 -81L290 -89L201 35Z', fade(c, h, -153, 35), black, 12);
  });
  shape(c, 'M-161 -100L-70 -170L70 -170L161 -100L119 44L0 197L-119 44Z', copper, black, 16);
  mirror(c, () => {
    shape(c, 'M9 109L69 -62L221 -79L149 5L180 -9L106 75Z', black);
    shape(c, 'M67 13L108 -34L176 -58L108 11Z', h[5], white, 7);
    shape(c, 'M37 -67L129 -208L105 -89L62 -39Z', copper, black, 10);
    shape(c, 'M39 146L86 71L199 18L145 115L182 92L131 175L64 193Z', copper, black, 10);
    shape(c, 'M61 163L94 92L160 58L101 130Z', h[1]);
  });
  shape(c, 'M-78 143L-39 -31L0 -220L39 -31L78 143L0 226Z', fade(c, silver, -211, 223), black, 16);
  shape(c, 'M0 -202L0 202L-58 131Z', white);
  shape(c, 'M0 6L47 114L0 157L-47 114Z', h[3], black, 11);
  shape(c, 'M0 25L27 109L0 125Z', h[5]);
}

function viper(c: Ink, h: string[]) {
  c.rotate(-0.18);
  mirror(c, () => {
    shape(
      c,
      'M15 96Q346 -87 185 -143Q288 -168 285 -68Q295 -125 368 -130Q301 -92 313 -31L362 -59Q318 90 98 117Z',
      fade(c, h, -150, 92),
      black,
      12,
    );
    shape(c, 'M117 89Q302 14 284 -58Q315 31 117 89Z', white);
  });
  shape(
    c,
    'M-42 186C-74 71 -309 10 -204 -151Q0 -267 204 -151C309 10 74 71 42 186Z',
    fade(c, h, -215, 169),
    black,
    16,
  );
  mirror(c, () => {
    shape(c, 'M55 -61L199 -138L159 -57L218 -85L85 35L159 16L43 121Z', black);
    shape(c, 'M80 -53L163 -94L107 -43Z', h[2]);
  });
  shape(c, 'M-77 -27L0 24L77 -27L63 116L0 169L-63 116Z', h[4], black, 13);
  shape(c, 'M-66 4L0 24L66 4L42 68L0 92L-42 68Z', black);
  shape(
    c,
    'M-68 -36L-124 -112L-51 -150L51 -150L124 -112L68 -36L41 41L-41 41Z',
    fade(c, [white, h[2], h[5], h[0]], -153, 37),
    black,
    13,
  );
  mirror(c, () => {
    shape(c, 'M10 -65L157 -126L105 -44L21 -22Z', black);
    shape(c, 'M24 -56L126 -100L89 -54Z', h[2]);
    shape(c, 'M54 -69L77 -81L66 -53Z', black);
    shape(c, 'M11 17L41 -18L25 18Z', black);
    shape(c, 'M42 46L101 7Q119 99 33 125Q64 93 42 46Z', white, black, 11);
  });
  shape(c, 'M-13 91L8 95L-4 153L64 209L-20 182L-97 218L-33 148Z', h[0], black, 9);
}

function inferno(c: Ink, h: string[]) {
  c.rotate(0.26);
  // Three exhaust plumes wrapped around a glowing turbine core.
  repeat(c, 3, () => {
    shape(
      c,
      'M4 62C-231 62 -275 -110 -117 -220Q-174 -100 -83 -83Q-108 -156 -11 -188Q-47 -104 45 -69Z',
      fade(c, h, -205, 52),
      black,
      16,
    );
    shape(c, 'M8 12Q-176 41 -159 -122Q-153 -57 -68 -42L-80 -77L12 -32Z', h[2], h[4], 7);
    shape(c, 'M-19 -4Q-90 16 -121 -64L-68 -28L-78 -46Z', white);
  });
  circle(c, 98, fade(c, gold, -95, 94), black, 16);
  circle(c, 76, h[4], black, 9);
  repeat(c, 6, () => {
    shape(c, 'M16 -72L59 -137L58 -74L42 -58Z', white, black, 8);
  });
  shape(
    c,
    'M-169 46L-72 -89L-36 -21L0 -154L36 -21L72 -89L169 46L72 21L0 105L-72 21Z',
    fade(c, gold, -146, 95),
    black,
    15,
  );
  shape(c, 'M-126 22L-71 -61L-37 -1L0 -117L0 46L-47 12L-73 -19Z', white);
  shape(c, 'M0 -42L50 6L0 79L-50 6Z', '#00ac6b', black, 11);
  shape(c, 'M0 -32L0 56L-37 6Z', '#80ffb9');
  star(c, 28);
}

function meteor(c: Ink, h: string[]) {
  const metal = fade(c, silver, -145, 166);
  shape(
    c,
    'M-176 -33L-22 -145L316 -223L150 -111L311 -145L190 -54L382 -41L144 27L292 48L-86 135Z',
    fade(c, [h[2], white, h[3], h[4]], -186, 104),
    black,
    15,
  );
  shape(c, 'M-12 -3L204 -140L82 -36L272 -67L29 67L100 3Z', white);
  shape(
    c,
    'M-236 12Q-173 -151 -5 -131L149 -161L33 -58L156 -75L71 -8L182 -5L49 47L107 58L-44 139L-157 98Z',
    metal,
    black,
    16,
  );
  shape(c, 'M-202 22L-74 -62L8 -90L-35 -36L82 -55L-32 20L99 8L-104 93Z', white);
  shape(c, 'M-191 25L-141 -37L-56 -1L-22 -13L-73 35L-144 49Z', black);
  shape(c, 'M-154 -12L-79 9L-134 34Z', h[2]);
  shape(c, 'M-140 2L-123 3L-128 25Z', black);
  shape(c, 'M-210 4L-274 -107L-133 -60L-15 -132L-114 -15Z', h[2], black, 11);
  shape(
    c,
    'M-212 15L-318 194L-96 108L-165 82Z',
    fade(c, [white, h[2], '#eb9300', white], 4, 196),
    black,
    15,
  );
  shape(c, 'M-212 37L-302 173L-185 91Z', white);
  shape(c, 'M-271 163L-151 90L-130 107Z', h[4]);
  shape(c, 'M-53 97L140 32L49 79L291 72L-84 175L20 107Z', h[2], black, 9);
}
