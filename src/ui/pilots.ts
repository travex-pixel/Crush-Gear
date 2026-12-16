// Original vector cels and dialogue. Tobita lineup and Takeshi based on the
// supplied launch_and_pilots sheet (0:40, 0:43) and fight HUDs. Other clubs'
// faces and costumes are interpretations. No video frames or disc artwork.
export type Mood = 'focus' | 'shout' | 'hurt' | 'win';
type Beat = 'intro' | 'hit' | 'counter' | 'win' | 'loss';
// Yuuya and the guest racers have independent designs. The guest names,
// costumes and dialogue are original circuit fiction.
const lines = {
  yuuya: [
    'Trust your gear.',
    'Keep flying!',
    'There’s the gap!',
    'A beautiful run.',
    'Teach me that one.',
  ],
  akane: ['Watch both blades!', 'Too close!', 'Coming around!', 'What a spin!', 'Out of rhythm.'],
  nagi: ['Try to get past me.', 'Bent the chassis!', 'Caught you.', 'No way through.', 'Left a gap.'],
  koh: ['Straight through!', 'Shake it off!', 'Make way!', 'No brakes!', 'I rushed in.'],
  rei: ['I’m taking flight.', 'Lost altitude!', 'From above!', 'Perfect landing.', 'Wrong angle.'],
  mio: ['Stay on my tail!', 'Keep your line!', 'Side swipe!', 'Stripes win!', 'I drifted wide.'],
  rin: ['Eyes on the prize.', 'A scratch!', 'Spring the trap!', 'That’s my ring.', 'Got me there.'],
  aoi: ['Catch the wind!', 'Whoa, turbulence!', 'Updraft!', 'Clear skies!', 'Need more lift.'],
  goro: ['Ready for impact?', 'Solid hit!', 'Stand aside!', 'Held the line.', 'Lost my footing.'],
  ban: ['Let it burn!', 'It’s heating up!', 'Back at you!', 'Red hot!', 'Burnt out.'],
  haru: ['Follow the flash!', 'Still rolling!', 'Quick as light!', 'What a rush!', 'A second short.'],
  kouya: [
    'Try to keep up!',
    'We can still fly!',
    'Saw that coming!',
    'We did it together!',
    'One more run!',
  ],
  jirou: ['Here comes the Bull!', 'Still standing!', 'Off you go!', 'How was that?', 'I overdid it…'],
  jin: [
    'All systems go!',
    'Check the wheels!',
    'Right on cue!',
    'Perfect timing!',
    'Time for a tune-up.',
  ],
  kuroudo: ['Watch my line.', 'A narrow miss.', 'Too slow.', 'Just as planned.', 'I saw it too late.'],
  takeshi: [
    'The center is mine.',
    'So you have claws.',
    'Too predictable.',
    'This ring is mine.',
    'I left an opening.',
  ],
  dan: [
    'Show me your hand.',
    'Lesson learned.',
    'I know your line.',
    'Read every move.',
    'You changed tack.',
  ],
  wang: ['Catch me first!', 'I felt that!', 'Tiger pounce!', 'Got my claws in!', 'Slipped away!'],
  satoru: [
    'See you on the bank!',
    'Lost my grip!',
    'Taking the inside!',
    'Clean pass!',
    'Ran too wide.',
  ],
  carlos: ['Face your shadow.', 'Still here.', 'My turn.', 'Lights out.', 'So close…'],
  brad: ['Keep those eyes open.', 'Spotted me!', 'Behind you!', 'Did you see it?', 'You found me.'],
  alex: ['Try moving me.', 'Hold steady!', 'Up you go!', 'Held my ground.', 'I gave you room.'],
};
type Pilot = keyof typeof lines;
const pilots: Record<string, Pilot> = {
  yuuya: 'yuuya',
  suzaku: 'akane',
  tentacle: 'nagi',
  stag: 'koh',
  griffon: 'rei',
  zebra: 'mio',
  tiger: 'rin',
  aero: 'aoi',
  shoukou: 'goro',
  breakburn: 'ban',
  blitz: 'haru',
  kaiser: 'satoru',
  eagle: 'kouya',
  phoenix: 'kouya',
  bull: 'jirou',
  bullet: 'jirou',
  spartan: 'jin',
  phalanx: 'jin',
  mirage: 'kuroudo',
  phantom: 'kuroudo',
  gaiki: 'takeshi',
  gougetsu: 'dan',
  tigeraid: 'wang',
  mach: 'satoru',
  black: 'carlos',
  jiraiya: 'brad',
  fenrer: 'alex',
};
const beatIndex = { intro: 0, hit: 1, counter: 2, win: 3, loss: 4 };
export function pilotLine(gearId: string, beat: Beat) {
  return lines[pilots[gearId] ?? 'kouya'][beatIndex[beat]];
}

const ink = '130f22';
// Tapered highlights, uninked shadow planes and an inked outer silhouette.
const fill = (color: string, d: string) => `<path fill="#${color}" stroke="none" d="${d}"/>`;
const outline = (color: string, d: string, width = 1.65) =>
  `<path fill="#${color}" stroke-width="${width}" d="${d}"/>`;
const line = (color: string, d: string, width = 1) =>
  `<path fill="none" stroke="#${color}" stroke-width="${width}" d="${d}"/>`;
const hair: Record<Pilot, string> = {
  yuuya:
    outline(
      '682337',
      'M32 73L10 78 17 64 8 65 20 49 6 52 19 36 9 33 25 25 20 15 46 15 37 4 67 10 86 6 80 13 110 11 99 23 112 23 103 32 110 50 93 39 97 49 81 36 73 49 74 36 51 51 57 38 38 54 37 68 32 61Z',
    ) +
    fill(
      '351d33',
      'M17 70L35 42 28 59 51 29 42 45 58 35 38 55 35 64 31 58ZM61 34L77 27 72 34 78 30 61 43 68 34ZM82 32L90 36 98 30 105 44 93 36 95 43Z',
    ) +
    fill(
      'b55439',
      'M14 45L30 29 24 38 46 18 43 25 64 16 94 14 69 19 76 21 52 25 55 21 41 29 44 25ZM93 26L106 25 95 30Z',
    ) +
    fill('ffbb6e', 'M54 20L72 16 63 20ZM31 33L37 26 37 30ZM77 16L86 16 79 18Z'),
  akane:
    outline(
      'a4143f',
      'M24 59C14 44 21 18 40 15Q68 -3 95 20L106 36 100 34 108 61 91 39 84 49 77 32 54 51 60 37 42 48 42 78 35 60Z',
    ) +
    fill(
      '5b143c',
      'M23 50L36 25 31 42 54 22 41 44 51 41 40 49 41 72 34 54 29 57ZM64 24L58 45 74 30 64 35ZM83 26L97 33 104 52 92 36 84 43Z',
    ) +
    fill('fe5961', 'M34 30Q61 0 91 21L75 17 78 22 58 16 61 19 45 24 51 19ZM92 22L101 32 95 30Z') +
    outline('ffe864', 'M25 39L42 24 35 36 49 31 31 47 35 37Z', 1.15) +
    fill('fff', 'M49 22L55 19 51 22ZM71 16L78 17 75 19Z'),
  nagi:
    outline(
      '214253',
      'M25 58Q4 48 19 28Q11 33 4 25Q22 29 31 19Q59 -3 94 19Q110 25 110 41L104 38Q109 52 104 59L96 43 88 33Q82 47 60 50L68 39Q42 57 49 82Q30 70 32 53Z',
    ) +
    fill(
      '132444',
      'M21 52Q17 41 32 29L27 39 48 23 41 37Q55 27 64 29Q40 45 45 75L35 50ZM74 40L87 28 83 37 64 48ZM93 23L103 32 101 32 105 53Z',
    ) +
    fill(
      '2596a5',
      'M18 43Q47 5 81 17L63 18 70 23 53 20 46 26 48 22 35 30 38 24ZM80 23L94 24 101 30ZM55 42L74 29 65 39Z',
    ) +
    fill('a8fff3', 'M31 31L41 24 38 29ZM46 21L52 18 49 21ZM63 18L69 17 68 19Z'),
  koh:
    outline(
      '462038',
      'M29 58L16 61 19 47 5 32 22 36 15 9 41 24 40 12 54 19 65 10 76 19 89 7 89 23 111 5 102 34 114 33 102 48 92 40 84 48 78 40 67 52 57 38 43 48 38 68Z',
    ) +
    fill(
      '972451',
      'M21 18L46 31 42 19 58 31 68 22 72 39 84 22 82 33 106 15 94 36 90 31 81 39 74 36 66 46 55 34 44 41 43 36 31 48 35 35Z',
    ) +
    fill('ff5d70', 'M20 15L40 29 29 25ZM47 22L62 33 56 32ZM91 30L106 15 98 27 100 21Z') +
    outline('50dfc0', 'M20 38L32 43 27 45 32 48 22 46Z'),
  rei:
    outline(
      '312048',
      'M23 57L14 45 26 47 6 32 25 35 7 7 44 20 37 4 70 16 66 8 101 21 113 35 101 31 105 42 91 34 94 48 83 36 74 50 70 36 42 43 37 63 31 54Z',
    ) +
    fill(
      '7044ac',
      'M12 12L48 22 44 12 63 23 53 25 75 30 51 31 29 21 41 30 31 27 39 38ZM70 12L94 21 76 20 96 28 80 26Z',
    ) +
    fill('caaeff', 'M29 19L44 22 39 24ZM48 19L57 22 52 23ZM85 22L96 25 92 26Z') +
    line('74ffe2', 'M24 40L35 45 28 46 35 50', 2.5),
  mio:
    outline(
      '3a2446',
      'M27 37C3 43 1 12 20 9Q33 6 37 21C68 -3 107 15 104 48L96 40 88 44 88 36 81 42 69 35 70 42 49 46 50 37 43 43 42 82 34 58 23 60Z',
    ) +
    fill(
      'bc4685',
      'M11 31Q1 12 24 12Q9 17 17 32ZM27 42Q32 8 72 15L53 19 44 31 45 23 35 39ZM69 18L79 15 100 33 85 28 75 21 76 32Z',
    ) +
    fill('ffacd5', 'M10 23Q13 8 28 16L19 15ZM36 29L47 18 43 26ZM48 21L55 18 51 22ZM76 21L86 22 84 25Z') +
    outline('fff5e7', 'M27 30L39 24 37 32 28 36Z') +
    line('f787cc', 'M31 39L37 74', 2.3),
  rin:
    outline(
      '842f2b',
      'M28 70L10 75 19 57 10 49 20 45 6 24 29 35 23 4 51 20 61 7 67 18 92 5 90 21 111 12 104 34 114 46 81 36 39 52 37 68 32 58Z',
    ) +
    fill(
      'f78428',
      'M12 27L33 38 29 11 46 26 48 20 54 28 61 14 65 26 86 11 76 32 89 23 89 28 107 17 101 36 32 47Z',
    ) +
    fill('ffdd71', 'M31 15L43 26 35 22ZM60 18L63 28 58 26ZM82 16L77 25 73 23ZM95 28L105 20 99 29Z') +
    outline('301d35', 'M19 44Q49 26 100 30L103 43Q63 35 23 56Z') +
    fill('ffd45b', 'M32 40L41 39 37 46ZM44 38L54 35 50 43ZM73 33L85 33 79 38Z'),
  aoi:
    outline(
      'dddcee',
      'M29 63L9 68 27 49 1 53 22 39 4 26 34 25 15 9 54 16 50 6 74 14 83 6 87 18 115 15 103 33 110 40 100 39 102 47 91 35 84 47 77 35 68 49 69 38 48 49 54 40 38 55 36 67Z',
    ) +
    fill(
      '8269b6',
      'M13 61L37 40 21 45 42 29 34 29 52 23 46 31 63 29 34 54 37 47ZM62 34L79 26 70 43 72 34 57 44ZM85 20L111 17 98 25 84 28Z',
    ) +
    fill('fff', 'M15 29L44 27 34 32ZM48 18L66 18 59 21ZM78 15L80 11 82 19ZM87 20L101 18 90 21Z') +
    outline('e733ad', 'M25 52L36 43 32 51 38 48 28 58Z', 1.05),
  goro:
    outline(
      '311c2b',
      'M25 58L16 45 16 27 9 16 36 18 41 9 53 14 89 9 108 19 114 34 98 37 94 45 79 38 65 42 50 37 40 46 38 63 32 55Z',
    ) +
    fill(
      '793835',
      'M20 40L24 30 16 21 49 25 44 16 69 21 90 13 105 22 82 20 96 25 69 24 82 29 38 32 29 39Z',
    ) +
    fill('c9874c', 'M29 25L50 27 42 29ZM48 19L60 21 56 24ZM86 17L93 16 99 20Z') +
    outline('f4ae3a', 'M17 39L55 33 70 36 100 31 102 41 81 41 70 46 58 42 20 51Z') +
    fill('8a3531', 'M24 41L42 37 36 44 23 47ZM54 36L68 39 76 37 70 42Z'),
  ban:
    outline(
      '9d1832',
      'M29 64L19 73 17 60 4 56 15 50 7 41 19 40 6 18 27 27 23 5 46 18 45 5 68 20 76 1 82 17 106 8 101 27 116 24 102 40 105 50 90 37 85 48 78 37 65 50 63 39 54 48 51 38 39 52 36 65Z',
    ) +
    fill(
      'f4581c',
      'M14 26L36 36 29 13 58 33 52 14 70 28 76 9 81 25 101 14 91 31 105 31 85 37 77 31 67 43 65 34 56 39 51 31 37 44 35 39 25 51Z',
    ) +
    fill('ffc94f', 'M30 15L46 29 37 26ZM56 18L68 27 62 26ZM78 27L96 19 83 30ZM35 34L40 32 44 34Z') +
    line('691732', 'M16 45L23 46 19 54 39 43'),
  haru:
    outline(
      'ffc549',
      'M31 68L16 77 22 63 9 67 16 52 4 46 22 38 11 21 31 26 31 12 45 16 65 3 73 14 87 10 89 21 111 16 104 34 110 50 91 40 88 50 78 42 66 55 64 43 42 55 36 66 30 58Z',
    ) +
    fill(
      'c67039',
      'M17 65L29 49 18 51 35 36 55 32 47 46 70 36 58 45 41 53 35 62 30 55ZM69 49L70 35 80 35ZM87 44L84 35 106 44 91 40Z',
    ) +
    fill('fffdac', 'M23 39L32 32 30 38ZM38 23L49 20 45 24ZM52 15L64 6 66 13ZM91 30L107 19 101 30Z') +
    outline('243053', 'M18 32L45 22 96 17 101 25 22 43Z') +
    outline('47cfee', 'M40 23L68 17 77 24 69 35 49 37ZM82 17L101 16 102 27 91 32 83 29Z', 3.1) +
    fill('eaffff', 'M46 24L58 22 48 30ZM51 34L66 21 71 24 60 34ZM86 19L97 18 87 26Z'),

  kouya:
    outline(
      '79313a',
      'M33 74L15 83 19 71 6 73 21 59 7 60 20 47 9 45Q22 40 25 28 46 0 76 10 98 9 104 34L116 42 102 40 114 56 92 42 89 54 79 39 73 56 69 42 47 59 51 48 38 57 36 70 30 61Z',
    ) +
    fill(
      '481c2b',
      'M16 73L28 58 17 61 33 42 29 54 53 35 42 50 59 39 55 46 71 32 71 43 68 39 53 52 57 44 36 56 36 66 30 58ZM78 34L88 45 87 37 104 49 91 41 89 50Z',
    ) +
    fill('ba5941', 'M20 42Q57 13 96 23L84 23 92 28 72 24 78 28 53 28 57 25 35 37 38 32Z') +
    fill('ffb770', 'M38 31L47 25 43 30ZM48 27L55 23 53 26ZM83 21L91 23 85 24Z') +
    line('3d1c2c', 'M29 39Q53 14 86 19M77 37Q73 26 61 27M83 32L90 39'),
  jirou:
    outline(
      '6e263e',
      'M32 73L13 80 17 70 5 72 18 55 9 55 18 42 6 37 15 35 3 23 17 23 14 15 27 18 22 9 37 12 37 6 53 10 64 3 77 9 108 6 98 14 116 13 103 23 113 23 99 37 95 48 87 32 83 41 78 28 75 53Q68 31 57 33L40 48 38 65 32 60Z',
    ) +
    fill(
      '35152f',
      'M13 70L24 47 16 51 26 34 30 45 41 35 39 42 60 27 69 33 59 31 39 47 37 61 31 56 29 68ZM78 24L85 33 87 26 96 33 105 28 96 44 87 29 84 36Z',
    ) +
    fill(
      'bc4f52',
      'M12 25L25 28 21 22 35 25 32 17 47 21 45 16 53 20 64 14 62 20 76 13 73 19 97 12 88 19 58 22 45 28 44 25 29 33Z',
    ) +
    fill('ff9b65', 'M21 28L27 28 30 32ZM36 23L42 24 45 27ZM55 18L60 16 57 20Z'),
  jin:
    outline(
      '24233b',
      'M31 72L20 81 23 70 12 69 22 55 13 57 22 32Q53 1 98 21L105 49 95 40 89 49 87 36 77 49 77 38 59 53 62 42 38 58 36 68 31 62Z',
    ) +
    fill('53506f', 'M26 47L45 34 40 43 62 33 49 45 49 41 37 50 39 45Z') +
    outline('ce153d', 'M4 54Q22 17 46 10Q82 -2 103 20L107 30Q68 29 32 51L18 59 17 53Z') +
    fill('831039', 'M9 51Q40 15 92 20L104 28Q59 27 19 56L19 50Z') +
    fill('ff4f45', 'M27 28Q57 0 90 13Q60 11 43 24L45 20Z') +
    line('891539', 'M26 43Q46 7 74 10M80 9Q65 11 62 35', 1.25) +
    fill('ffc876', 'M55 10Q66 5 79 9L66 10Z'),
  kuroudo:
    outline(
      'ffda65',
      'M39 84L22 74 24 86 15 72 10 81 12 58 3 67 17 41 9 45Q28 11 55 10Q69 3 76 12Q111 5 114 61L107 52 110 71 99 58 95 37 87 49 88 35 78 55Q75 32 82 24Q68 28 53 54L58 37 40 60 32 75 31 60Z',
    ) +
    fill(
      'c38a39',
      'M13 70L26 46 23 56 40 29 33 46 56 24 39 51 32 64 31 55 26 73 24 65 21 69 17 63ZM74 24L63 38 58 51 58 35 45 49 58 30 57 35ZM79 50Q77 32 86 23L81 38 92 26 96 39 94 34 90 44 90 33ZM97 34L111 54 106 46 108 65 100 56Z',
    ) +
    fill(
      'fff7bf',
      'M19 42Q40 11 67 12L50 21 55 16 32 36 35 28ZM60 18L71 11 72 17 66 24 67 18 52 29ZM86 14Q104 16 108 34L100 24 102 31Z',
    ) +
    line('8c552b', 'M51 18Q34 26 24 57M18 65L20 48M75 14Q77 24 62 35M87 15Q101 21 103 44'),
  takeshi:
    outline(
      '171824',
      'M32 75L22 74 24 64 8 59 22 55 4 34 23 43 7 19 38 30 27 8 58 20 50 3 76 19 75 4 89 20 114 9 101 31 116 26 101 42 110 59 95 41 78 43 61 31 45 40 40 64 33 57Z',
    ) +
    fill(
      '39384f',
      'M17 27L43 35 38 18 62 27 60 12 76 26 82 17 84 31 74 34 61 27 42 38 35 45ZM88 32L104 22 97 34 105 32 98 39Z',
    ) +
    fill('8285a5', 'M32 34L44 36 41 29 55 33 43 36ZM63 20L76 29 68 26ZM94 27L101 24 96 30Z') +
    fill('0e0e18', 'M18 44L34 49 43 39 38 60 33 53Z') +
    line('150f20', 'M45 34Q55 46 39 81M94 38Q91 46 106 69M27 39L7 26M69 18L48 8M86 26L107 18', 1.4),
  dan:
    outline(
      '362134',
      'M35 69L25 56 14 44 19 43 4 19 25 27 14 8 42 16 38 4 63 14 73 4 76 13 95 6 92 13 110 12 98 27 96 42 83 27 68 32 56 28 41 45Z',
    ) +
    fill(
      '704058',
      'M16 24L39 36 29 17 50 28 45 12 61 24 69 22 65 18 85 14 78 23 94 16 87 23 55 25 38 40Z',
    ) +
    fill('bb655c', 'M26 22L41 31 39 26 48 29 40 35ZM49 16L55 22 53 23ZM81 19L92 15 83 21Z'),
  wang:
    outline(
      '142441',
      'M37 66L29 61 15 69 19 59 6 63 17 48 7 50 13 33 7 30 29 22 20 18 46 15 41 5 63 12 70 3 77 15Q107 8 112 47L104 44 110 62 99 57 87 36 85 51 77 32 74 55 68 42 49 54 57 41 41 53Z',
    ) +
    fill(
      '315178',
      'M16 45L27 31 22 30 45 23 37 32 57 20 55 26 69 18 52 32 52 29 25 47 31 38ZM84 21L96 24 106 39 92 30 96 38Z',
    ) +
    fill('739cd0', 'M36 27L42 25 37 30ZM49 25L59 19 54 26ZM91 25L100 29 98 31Z'),
  satoru:
    outline(
      '172740',
      'M33 69L24 62 18 48 1 39 17 39 3 24 28 28 14 9 49 16 57 5 71 13Q95 6 103 32L99 47 94 33 81 33 75 51Q70 30 54 35L43 44Z',
    ) +
    fill('426686', 'M20 18Q45 26 85 17L63 24 74 24 45 34 51 28 35 32 44 27ZM18 31L33 33 37 40Z') +
    fill('8fd6e8', 'M17 37L33 43 32 46 21 42ZM20 44L34 49 33 52Z'),
  carlos:
    outline(
      '282137',
      'M33 72L13 92 18 69 7 81 13 55 5 60 20 33 9 39Q39 3 66 11L76 4 76 13Q109 8 111 43L100 36 105 58 90 42 83 59 80 41 63 63 65 48 37 71 39 58Z',
    ) +
    fill(
      '53447a',
      'M16 54L38 24 33 35 44 27 37 39 61 17 56 27 70 17 44 43 49 33ZM21 59L56 37 49 48 73 28 60 45 63 43 38 63 43 52Z',
    ) +
    fill('c4ccee', 'M87 18Q105 22 107 39L98 32 102 52 89 37 85 52 84 31 72 45Z'),
  brad:
    outline(
      '93363e',
      'M35 67L13 82 16 64 2 68 21 36 11 31 34 23 24 14 56 16 68 6 83 17 103 12 98 24 115 32 98 52 90 39 83 52 76 36 68 45 67 34 55 45 53 37 36 58Z',
    ) +
    fill(
      'ed6a3c',
      'M21 53L35 34 26 33 45 26 42 20 58 21 68 11 71 19 82 21 55 25 41 39 44 31ZM93 20L88 30 108 31 95 35 80 27Z',
    ) +
    fill('ffbf5c', 'M35 31L54 23 45 30ZM56 22L67 15 64 21Z'),
  alex:
    outline(
      'd6e5f3',
      'M36 66L26 58 13 63 20 48 7 50 21 35 8 26 27 26 16 14 41 15 40 4 61 13 74 4 85 12 106 9 101 21 115 22 99 40 82 34 72 20 63 45 64 30 48 51 48 40Z',
    ) +
    fill(
      '7885ae',
      'M15 46L33 31 27 40 40 35 48 25 42 42 37 61 30 49 27 55 29 45ZM55 26L52 40 67 20 64 34 70 17 57 28ZM82 20L92 28 107 25 96 35Z',
    ) +
    fill('fff', 'M26 19L45 20 37 24ZM55 18L71 10 68 15ZM84 15L98 13 91 18Z'),
};

// The key light comes from the opposing player. The far side is mirrored
// as a whole by the versus/HUD containers.
const wardrobes: Record<Pilot, [string, string, string]> = {
  yuuya: ['194bba', '172765', 'ffb132'],
  akane: ['be1743', '5e173d', 'f7c939'],
  nagi: ['564770', '272842', '6efad5'],
  koh: ['832244', '411935', '61fcd0'],
  rei: ['723eb3', '351b63', '9bffed'],
  mio: ['efffff', 'a0a0bc', 'ee4db9'],
  rin: ['fc9630', '9c4827', '332745'],
  aoi: ['532f90', '251236', 'ff62da'],
  goro: ['b8662d', '693633', 'fcd878'],
  ban: ['f65b1d', '82243d', 'ffdf41'],
  haru: ['eefbff', '7198c7', 'ffea09'],
  kouya: ['fffef0', '79bacf', 'd71f38'],
  jirou: ['343453', '13182e', 'f68224'],
  jin: ['eeb02c', '984833', 'fff1ae'],
  kuroudo: ['64358d', '302754', 'fbebff'],
  takeshi: ['c11e3c', '5f1333', 'fca02a'],
  dan: ['152439', '0e172b', '5fe3a2'],
  wang: ['f29925', 'a53923', 'ffe16e'],
  satoru: ['eb3143', '7a1734', 'f6fafa'],
  carlos: ['242034', '101326', '799df4'],
  brad: ['433074', '211e4f', 'd3a1ff'],
  alex: ['edf5ff', '7482a4', '307ce3'],
};
const faces: Record<Pilot, [string, string, string, string]> = {
  yuuya: ['ffcd99', 'd9794a', '964239', '398ade'],
  akane: ['ffc9a6', 'e68a75', 'a4324a', 'db6432'],
  nagi: ['ffe0c4', 'f59577', 'af5154', '2db6ac'],
  koh: ['d48c69', 'a7504c', '663144', '47897f'],
  rei: ['f1b790', 'c06462', '77294c', '7441ad'],
  mio: ['fddbc1', 'ed9780', 'b24849', '7358b4'],
  rin: ['e69865', 'c25a49', '842e3b', 'f89118'],
  aoi: ['ffdbbd', 'ea9683', '923c59', '518fdf'],
  goro: ['bd7454', '924036', '542440', '515061'],
  ban: ['f4b07c', 'c96140', '8b3030', '9c3924'],
  haru: ['ffd495', 'e6915c', '8d4e3b', '227faa'],
  kouya: ['ffd0a0', 'de855d', 'a44742', '4687c5'],
  jirou: ['eaa66d', 'b75642', '853338', 'a84222'],
  jin: ['ffd8b3', 'ed9575', 'ae4650', '5e7b9b'],
  kuroudo: ['ffe2c8', 'f19d81', 'bd5365', '409c8d'],
  takeshi: ['ffc38a', 'dd8057', '9b3e3a', 'd57625'],
  dan: ['f4b484', 'c36e5b', '94334a', '4fa998'],
  wang: ['fed399', 'df8a61', 'a54537', '8d6a42'],
  satoru: ['ecad82', 'bd6551', '782f34', '499caa'],
  carlos: ['c68361', '904339', '642536', '3876dc'],
  brad: ['ffd6a7', 'ea9467', 'ae3e50', '9365a4'],
  alex: ['f4be9a', 'c07b69', '7c4552', '618dd1'],
};
function jacket(p: Pilot) {
  const [cloth, shade, trim] = wardrobes[p],
    [skin, shadow, deep] = faces[p];
  const neck =
    outline(shadow, 'M37 76L74 81 81 113 55 118 33 97Z') +
    fill(deep, 'M38 79L77 95 78 106 45 92Z') +
    fill(skin, 'M74 98L79 109 73 107 67 101Z');
  if (p === 'kuroudo')
    return [
      outline(shade, 'M2 123L7 107 27 94 45 86 76 88 108 106 117 123Z'),
      neck,
      outline(
        trim,
        'M3 122Q2 105 19 100L35 113 38 122ZM34 87L56 91 73 106 77 91 92 103 100 121 57 122Z',
      ),
      outline(cloth, 'M20 100L35 89Q46 110 62 123L34 123ZM87 99L104 102 120 122 99 122Z'),
      fill(shade, 'M30 108L35 104 50 119 35 119ZM99 110L108 117 104 118Z'),
      fill('a195ba', 'M26 115L22 122 21 110 10 109 20 104ZM50 96L79 109 57 116ZM85 104L96 114 86 112Z'),
      outline('fffcf2', 'M35 90L37 79 74 107 58 112Z'),
      outline('9a233d', 'M67 108L77 107 84 115 77 117 80 122 70 122 73 115 65 113Z'),
      fill('ff986d', 'M70 109L76 109 73 111Z'),
    ].join('');
  if (p === 'jirou')
    return [
      outline(shade, 'M-3 125L1 106 26 92 32 84 81 85 87 94 113 106 124 124Z'),
      neck,
      outline(trim, 'M35 93Q56 111 77 103L88 123 54 123Z'),
      fill('b6382a', 'M42 99L76 111 81 117 75 117 78 123 59 123Z'),
      outline(
        cloth,
        'M-3 122L4 105 25 94 26 84 38 79 52 109 57 123ZM76 101L82 87 103 101 113 105 125 122 86 122Z',
      ),
      line('fece77', 'M32 85L50 122M81 100L92 123', 1.7),
      fill('5b5978', 'M9 104L26 98 25 103 5 111ZM29 91L35 104 33 104ZM89 97L107 106 105 109Z'),
      fill(shade, 'M8 123L16 111 18 119 33 108 29 115 40 122ZM99 107L115 122 103 122Z'),
      line(ink, 'M26 95L35 103M92 104L98 121'),
    ].join('');
  if (p === 'jin')
    return [
      outline(shade, 'M0 124L8 106 34 94 85 94 108 104 118 123Z'),
      neck,
      outline(cloth, 'M8 122L22 95 19 83 49 83 77 98 84 94 96 102 92 113 105 122Z'),
      fill('ffda70', 'M24 89L47 90 69 104 43 97 60 106 31 98Z'),
      fill(shade, 'M20 99L49 110 84 108 90 104 83 115 28 119Z'),
      outline('526157', 'M22 99L39 105 41 125 28 125ZM90 107L99 101 105 122 93 122Z'),
      outline(trim, 'M28 108L39 111 39 119 29 117ZM92 110L101 107 102 116 93 118Z', 1.2),
      line('794848', 'M31 112L37 114M95 113L99 112', 2),
    ].join('');
  if (p === 'wang')
    return [
      outline(shade, 'M1 123L8 104 38 90 79 89 108 104 120 123Z'),
      neck,
      outline(cloth, 'M3 123L9 107 33 95 55 88 83 93 101 103 116 123Z'),
      fill(shade, 'M89 104L110 114 114 123 68 123 41 114 68 116Z'),
      outline('24324e', 'M34 81L80 82 90 101 83 108 57 110 34 100Z'),
      fill(
        '151328',
        'M10 108L33 102 18 110 45 108 20 116 30 118 5 123ZM89 102L98 103 93 110 107 107 101 116 92 121Z',
      ),
      line('ffdb70', 'M35 96Q66 112 91 101M74 106L79 122', 1.6),
      outline(trim, 'M67 113L82 112 86 114 81 116 73 117Z', 1),
      line('ffc756', 'M13 110L9 122M107 117L111 122', 2),
    ].join('');
  if (p === 'satoru')
    return [
      outline(shade, 'M0 124L6 103 28 86 76 84 106 99 121 123Z'),
      neck,
      outline(cloth, 'M0 123L5 108 25 93 50 97 73 112 86 92 108 105 118 123Z'),
      fill(shade, 'M10 113L23 99 39 100 65 119 55 118 38 109ZM89 103L106 114 119 123 84 123Z'),
      outline('fffef4', 'M26 92L27 79 37 80Q49 98 82 101L87 113 67 112 41 104Z'),
      line('94ccec', 'M30 87Q54 103 82 107', 2.5),
      fill(ink, 'M74 105L80 105 83 121 76 121Z'),
      fill(
        'fff',
        'M9 113L18 107 21 115 12 121ZM21 115L30 109 33 117 25 123ZM15 122L23 117 24 123ZM28 118L46 113 55 119 34 122ZM95 110L109 113 117 121 101 118Z',
      ),
      line('ffd36b', 'M40 106L54 113M58 115L65 118', 2.5),
    ].join('');
  if (p === 'carlos')
    return [
      outline(shade, 'M-1 123L5 107 23 95 34 74 91 72 113 88 117 121Z'),
      neck,
      outline(cloth, 'M-1 122L4 106 18 100 10 80 51 91 71 111 99 85 111 84 103 103 119 123Z'),
      fill(shade, 'M12 83L47 96 67 116 33 107 17 94ZM75 115L101 90 93 106 85 115Z'),
      fill(trim, 'M15 85L41 92 61 109 35 97 40 101 20 90ZM94 96L108 86 100 99 98 97 88 107Z'),
      outline('3e5087', 'M7 112L36 109 60 122 31 118 39 123 22 123Z'),
      fill('8fdfff', 'M16 88L38 96 29 95ZM98 95L106 89 99 95ZM11 113L30 111 39 115Z'),
    ].join('');
  const peaked =
    p === 'kouya' ||
    p === 'takeshi' ||
    p === 'alex' ||
    p === 'yuuya' ||
    p === 'rei' ||
    p === 'aoi' ||
    p === 'ban';
  return [
    outline(shade, 'M12 122L26 96 64 81 104 81 94 100 108 109 118 122Z'),
    fill(trim, 'M82 104L95 85 100 84 92 98Z'),
    neck,
    outline(p === 'kouya' ? 'ffd042' : '1c2538', 'M40 88L74 111 78 98 91 122 51 122Z'),
    outline(cloth, 'M2 122L11 105 34 94 56 101 78 122ZM83 122L90 94 109 106 120 122Z'),
    fill(
      shade,
      'M5 122L20 110 16 118 37 112 31 106 55 115 49 103 73 122ZM91 122L95 104 98 115 108 111 101 118 116 122Z',
    ),
    fill('fff', 'M16 104L27 100 22 105 11 109ZM99 101L110 107 111 111Z'),
    peaked
      ? outline(cloth, 'M13 82L43 85 73 119 49 107 36 107Z') +
        outline(trim, 'M13 82L44 81 68 112 43 93 23 89Z') +
        fill(shade, 'M23 91L42 96 58 109 37 100Z') +
        fill('fff3b8', 'M26 85L41 84 45 88Z')
      : outline(shade, 'M25 94L25 76 42 79 72 110 78 121 53 102Z') +
        fill(
          trim,
          'M27 81L45 87 58 102 40 90 28 89ZM12 107L28 100 33 102 10 112ZM96 107L99 111 110 108 104 104Z',
        ),
    p === 'alex' ? line('415885', 'M18 101L28 112 23 116M32 107L43 120M105 111L101 117', 2.5) : '',
    p === 'brad'
      ? outline('ffcb60', 'M40 101L45 107 53 107 47 113 49 121 41 117 35 120 36 113 30 108 37 108Z', 1.2)
      : '',
  ].join('');
}

function eyes(p: Pilot, m: Mood) {
  const [, shadow, deep, iris] = faces[p];
  const broad = p === 'jirou' || p === 'alex' || p === 'goro' || p === 'koh';
  const young =
    p === 'kouya' || p === 'jin' || p === 'wang' || p === 'haru' || p === 'mio' || p === 'akane';
  const hurt = m === 'hurt',
    win = m === 'win',
    shout = m === 'shout';
  const brows = fill(
    p === 'kuroudo' ? '976238' : ink,
    broad
      ? 'M42 46L70 53 76 58 67 57 44 52ZM85 56L96 43 100 47 92 55Z'
      : win
        ? 'M42 48Q56 39 76 55L67 51Q55 46 42 51ZM85 54Q91 43 98 42L99 46 94 46Z'
        : 'M44 43Q55 46 71 54L76 58 68 56 46 47ZM85 56L98 41 99 45 90 55Z',
  );
  if (hurt)
    return (
      brows +
      fill(ink, 'M43 55L70 60 74 63 51 67 67 62 46 59ZM88 60L99 54 98 58 92 61 98 65 88 63Z') +
      line(deep, 'M54 68L61 67M66 63L70 65M92 64L97 67', 0.8) +
      outline('c5efff', 'M32 51Q39 60 33 59Q29 58 32 51Z', 0.7)
    );
  if (
    win &&
    (p === 'jin' || p === 'jirou' || p === 'wang' || p === 'brad' || p === 'haru' || p === 'rin')
  )
    return brows + fill(ink, 'M45 64Q57 42 74 64Q56 50 45 64ZM87 61Q96 46 100 60Q95 54 87 61Z');
  const h =
    (young ? 1 : p === 'takeshi' || broad ? 0.6 : p === 'kuroudo' ? 0.69 : 0.79) +
    (shout ? 0.13 : 0) -
    (win ? 0.1 : 0);
  const back = 'M46 53Q58 50 73 60L69 68 57 69Q49 66 46 53ZM87 59L98 51Q100 63 93 66L88 65Z';
  return (
    brows +
    `<g transform="translate(0 ${60 * (1 - h)}) scale(1 ${h})">` +
    fill('fffefa', back) +
    fill('aea5c2', 'M47 53Q57 50 72 60Q58 55 49 59ZM88 59L98 51 99 56Z') +
    outline(iris, 'M55 54L71 59Q70 69 64 69 54 69 55 54ZM90 57L98 52Q99 65 94 66L91 64Z', 1.2) +
    fill('11132d', 'M58 55L70 59Q69 66 65 65 59 64 58 55ZM92 56L98 53 97 61 94 63Z') +
    fill('ffedbe', 'M59 65Q62 67 65 66Q62 70 59 65ZM93 63L96 62 94 65Z') +
    fill(
      'fff',
      'M64 59a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0M94 57a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    ) +
    fill(ink, 'M43 51Q57 48 75 61Q56 53 48 55L53 65ZM86 60L100 48 98 60 97 54Z') +
    line(ink, 'M54 68L65 69M87 62L89 65M97 62L95 65', 1.1) +
    line(shadow, 'M53 71L61 72M94 68L98 66', 0.8) +
    '</g>'
  );
}
const specs =
  outline('354368', 'M30 55L47 55 47 59 31 58Z') +
  line('2b223e', 'M77 61Q82 56 86 59', 2) +
  line(
    '211b30',
    'M77 60A16 16 0 1 1 45 60A16 16 0 1 1 77 60ZM104 58A10 14 0 1 1 84 58A10 14 0 1 1 104 58Z',
    1.85,
  ) +
  fill('fff', 'M48 58Q50 47 61 46L54 50ZM86 57Q86 49 95 46L90 51ZM73 66L71 70 65 74Z');
const mouth: Record<Mood, string> = {
  focus: line(ink, 'M68 82L74 80 85 80', 1.3),
  win: outline('fff', 'M62 79Q76 84 90 75L82 84Q70 90 62 79Z', 1.3),
  hurt:
    outline('fff', 'M61 83L66 80 85 76 89 82 85 81 62 86Z', 1.35) +
    line('713238', 'M66 81L66 83M82 78L84 80', 0.9),
  shout:
    outline('701535', 'M61 81L67 77 89 75 86 87 73 91Z', 1.4) +
    fill('fff', 'M63 81L68 78 88 76 86 79 68 83Z') +
    fill('ff7874', 'M71 87Q78 82 86 84L85 86 73 90Z') +
    fill('ffb198', 'M75 86L82 85 79 87Z'),
};
function head(p: Pilot, m: Mood) {
  const [skin, shadow, deep] = faces[p];
  const broad = p === 'jirou' || p === 'alex' || p === 'goro' || p === 'koh';
  const jaw = broad
    ? 'M34 44L73 19 97 28 103 64 102 84 94 97 73 100 39 81'
    : p === 'jin' || p === 'brad' || p === 'mio' || p === 'haru'
      ? 'M34 44L64 24 96 28 102 52 99 67Q105 85 81 96 61 97 41 79'
      : p === 'kuroudo' || p === 'carlos' || p === 'nagi' || p === 'rei'
        ? 'M35 45L64 24 96 28 100 53 97 69 93 82 79 99 42 80'
        : p === 'satoru' || p === 'takeshi'
          ? 'M34 44L64 24 96 28 101 53 98 66 97 80 85 97 72 97 40 80'
          : 'M34 44L64 24 96 28 100 53 98 68 92 84 79 98 65 94 40 80';
  const scale = p === 'jin' ? 0.94 : broad ? 1.012 : 1;
  const tilt =
    { focus: -2, shout: 4, win: -6, hurt: -8 }[m] +
    (p === 'kuroudo' || p === 'dan' ? -3 : p === 'carlos' || p === 'brad' ? 2 : 0);
  const leader =
    p === 'kuroudo' ||
    p === 'dan' ||
    p === 'takeshi' ||
    p === 'carlos' ||
    p === 'yuuya' ||
    p === 'nagi' ||
    p === 'rei';
  const lips =
    m === 'win' && leader
      ? line(ink, 'M62 78Q72 86 89 77', 1.6) + fill('fff1de', 'M69 79L79 78 82 80 71 80Z')
      : m === 'focus' && (p === 'wang' || p === 'brad' || p === 'haru' || p === 'rin')
        ? line(ink, 'M65 77Q76 83 88 78', 1.3)
        : m === 'shout' && broad
          ? '<g transform="translate(-18 -11) scale(1.25 1.14)">' + mouth[m] + '</g>'
          : mouth[m];
  const cheeks =
    p === 'wang' || p === 'rin'
      ? fill('b94431', 'M42 67L54 74 43 72ZM43 74L54 78 46 78ZM90 71L97 65 96 70Z')
      : p === 'brad'
        ? fill('be5940', 'M50 68L53 71 49 70ZM55 71L58 73 55 73ZM48 72L52 74 49 74ZM91 69L94 68 93 72Z')
        : p === 'satoru'
          ? line('b54d43', 'M49 69L63 73 M47 71L60 75', 1.7)
          : p === 'alex'
            ? outline('dde5ee', 'M26 76L33 76 31 83 28 83Z', 1.2)
            : '';
  return (
    `<g transform="translate(${broad ? -5 : 0} ${96 * (1 - scale)}) scale(${scale}) rotate(${tilt} 62 83)">` +
    outline(skin, jaw + 'Q27 80 24 65Q22 55 34 58Z') +
    fill(
      shadow,
      'M28 66L35 71 29 61 39 65 36 44 60 28 93 27 89 40 79 48 72 45 74 53 67 48 46 60 44 72 53 71 50 78 76 95 65 93 39 79 32 75Z',
    ) +
    fill(deep, 'M27 64Q34 57 39 72L33 67 35 73Z') +
    fill('fff0c5', 'M49 71L60 74 55 76ZM74 71L80 63 82 70 86 72 80 74ZM91 68L97 65 93 71Z') +
    fill(shadow, 'M79 67L83 71 77 73 82 75 72 75ZM72 86L78 88 84 85 80 90Z') +
    line(deep, 'M79 66L85 71 81 73M75 92L79 91', 1.15) +
    eyes(p, m) +
    lips +
    cheeks +
    hair[p] +
    (p === 'jin' ? specs : '') +
    '</g>'
  );
}

const backHair: Partial<Record<Pilot, string>> = {
  kuroudo: outline('a07333', 'M12 57L89 19 109 63 88 96 54 89 16 90Z'),
  carlos: outline('201c36', 'M19 54L89 29 98 68 105 92 14 96Z'),
  akane:
    outline('73143b', 'M41 27Q-2 4 8 62L5 98 16 84 11 107Q30 90 34 50Z') +
    fill('db2b53', 'M25 28Q4 35 13 77L17 45 17 69Z'),
  nagi: outline(
    '132444',
    'M20 47L89 20Q108 65 99 71L112 89 89 91 73 86 37 105 42 91 13 111 20 92 7 95 22 71Z',
  ),
  mio: outline('632654', 'M87 25Q96 -2 112 14Q126 33 99 38L110 100 86 89 31 92 15 105 20 40Z'),
  rin: outline('301d35', 'M29 42L3 81 17 74 4 99 24 85 40 46Z'),
};
const cache = new Map<string, string>();
export function pilotPortrait(gearId: string, mood: Mood = 'focus') {
  const pilot = pilots[gearId] ?? 'kouya',
    key = pilot + mood;
  let portrait = cache.get(key);
  if (!portrait) {
    const back = backHair[pilot] ?? '';
    portrait = `<svg class="pilot-portrait" viewBox="0 0 120 120" aria-hidden="true"><g stroke="#${ink}" stroke-linecap="round" stroke-linejoin="round">${back}${jacket(pilot)}${head(pilot, mood)}</g></svg>`;
    cache.set(key, portrait);
  }
  return portrait;
}
