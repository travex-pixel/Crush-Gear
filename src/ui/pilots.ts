// Original cel portraits for the two rival teams. No frame crops or disc art.
// Keep the artwork independent of game state so it can also appear in menus.
export type Mood = 'focus' | 'shout' | 'hurt' | 'win';
type Beat = 'intro' | 'hit' | 'counter' | 'win' | 'loss';
const voice = {
  sky: {
    intro: 'Try to keep up!',
    hit: 'We can still fly!',
    counter: 'Saw that coming!',
    win: 'We did it together!',
    loss: 'Give me one more run.',
  },
  dragon: {
    intro: 'The center is mine.',
    hit: 'So you have claws.',
    counter: 'Too predictable.',
    win: 'This ring belongs to us.',
    loss: 'I left you an opening.',
  },
  neutral: {
    intro: 'Ready when you are!',
    hit: 'Still in the fight!',
    counter: 'My turn!',
    win: 'What a finish!',
    loss: 'Close one. Rematch?',
  },
};
function team(id: string) {
  return id === 'gaiki' ? 'dragon' : id === 'phoenix' || id === 'eagle' ? 'sky' : 'neutral';
}
export function pilotLine(gearId: string, beat: Beat) {
  return voice[team(gearId)][beat];
}

const helmet = `
  <path fill="#365588" d="M3 122L8 103 37 90 31 73 52 65 79 78 76 96 103 101 118 122Z"/>
  <path fill="#8cbcd7" stroke="none" d="M7 119L14 105 40 94 64 121ZM76 104L99 106 112 121 101 121Z"/>
  <path fill="#e2f4fa" d="M29 84C1 25 52 -7 87 19Q103 30 105 53L98 69 103 77 93 94 80 103 43 93Z"/>
  <path fill="#405482" stroke="none" d="M26 65L25 47 43 28 34 46 51 50 75 96 47 90Z"/>
  <path fill="#082548" d="M43 49L102 41Q111 50 99 65L76 81 53 73Z"/>
  <path fill="#4fdff7" stroke="none" d="M51 52L103 45 98 56 61 66Z"/>
  <path fill="white" stroke="none" d="M60 52L75 50 65 59ZM79 50L97 47 84 53Z"/>
  <path fill="#ffb942" d="M29 61L39 54 51 58 55 71 43 81 31 73Z"/>
  <path fill="#325681" d="M65 13L73 14 88 38 76 39ZM88 78L98 72 91 90 79 97Z"/> `;

const windHair = `
  <path fill="#773339" d="M34 73L18 80 22 70 4 73 16 59 5 59 20 46 9 45 24 34 8 29Q31 29 49 13L41 8Q54 7 68 13L74 3 80 15Q97 13 107 33L113 30 107 49 100 60 94 45 87 53 82 40 73 56 69 42Q60 56 43 62L50 50 36 58 38 72 30 65Z"/>
  <path fill="#431f30" stroke="none" d="M23 68L31 51 19 56 43 37 38 48 63 32 54 46 75 30 71 39 62 47 67 38 49 55 57 42 34 58 36 66 29 60ZM87 35L88 46 93 39 102 52 105 41 103 43 93 28Z"/>
  <path fill="#b85a3b" stroke="none" d="M21 42L55 17 48 26 65 19 60 25 73 19 52 35 53 30 36 40 41 33ZM79 19L93 23 98 30 83 24Z"/>
  <path fill="#ffb263" stroke="none" d="M44 25L56 18 52 23ZM59 23L67 18 66 22ZM80 17L87 19 87 21Z"/>`;
const wedgeHair = `
  <path fill="#261d39" d="M30 74L19 71 23 65 4 57 21 53 4 35 22 38 9 15 38 25 30 6 58 18 57 2 78 16 87 4 96 22 110 18 101 35 110 33 99 54 93 39 85 41 76 52 68 42 56 37 44 42 39 65 32 57Z"/>
  <path fill="#534878" stroke="none" d="M14 21L42 30 34 16 60 26 59 10 77 26 83 18 80 37 67 32 56 33 44 37 27 34ZM86 37L93 23 102 24 94 32Z"/>
  <path fill="#9b8bbb" stroke="none" d="M33 28L44 32 38 26 61 32 56 32 45 34ZM65 23L75 28 77 34ZM91 29L96 26 94 29Z"/>
  <path fill="#100f24" stroke="none" d="M17 42L36 47 31 52 41 44 36 60 31 53Z"/>`;

function eyes(dragon: boolean, hurt: boolean) {
  if (hurt)
    return `<path fill="none" stroke-width="3.2" d="M48 65L67 60 54 55M99 62L90 58 98 54"/>
    <path fill="#ba5b49" stroke="none" d="M57 69L41 68 53 66ZM88 64L96 63 94 67Z"/>`;
  return `<g transform="${dragon ? 'translate(0 14.5) scale(1 .76)' : ''}">
    <path fill="#fffbef" d="M46 53Q57 50 73 60L69 68 57 69Q49 66 46 53ZM87 59L98 51Q100 63 93 66L88 65Z"/>
    <path fill="${dragon ? '#e67d24' : '#2281be'}" d="M56 54L71 59Q71 68 65 68 57 69 56 54ZM91 57L98 52Q99 65 93 65L91 64Z"/>
    <path fill="#11142a" stroke="none" d="M61 56L70 59Q69 66 65 65 60 64 61 56ZM93 56L98 53 97 60 94 62Z"/>
    <g fill="white" stroke="none"><circle cx="66" cy="60" r="2.5"/><circle cx="95" cy="57" r="1.8"/></g>
    <path fill="none" stroke-width="2.6" d="M44 53Q56 49 73 60M87 59L99 50"/>
    </g>
    <path fill="#281627" stroke-width=".8" d="M43 42L72 54 76 58 69 56 49 49ZM85 56L97 41 100 45 88 56Z"/>`;
}

const mouths: Record<Mood, string> = {
  focus: '<path fill="none" d="M68 83L76 80 86 80"/>',
  win: '<path fill="white" d="M61 79Q75 84 89 76L82 84Q70 89 61 79Z"/>',
  hurt: '<path fill="white" d="M63 84L68 79 84 76 89 82 81 81Z"/>',
  shout: `<path fill="#7b1637" d="M64 82L69 77 88 75 84 88 73 90Z"/>
    <path fill="white" stroke="none" d="M66 82L70 78 87 76 85 79 72 81Z"/>
    <path fill="#f17974" stroke="none" d="M71 86Q75 82 84 85L83 87 74 89Z"/>`,
};

function rival(dragon: boolean, mood: Mood) {
  const coat = dragon ? '#ae253d' : '#fffcf0';
  const shade = dragon ? '#56173b' : '#81b0d1';
  return `<path fill="${shade}" d="M30 122L40 88 79 86 102 80 95 98 108 109 120 122Z"/>
    <path fill="#d47d56" d="M43 71L40 97 69 115 79 95 72 79Z"/>
    <path fill="#8b403f" stroke="none" d="M44 77L74 88 75 104 47 94Z"/>
    <path fill="${coat}" d="M3 122L12 103 28 95 17 79 47 81 69 110 78 122ZM82 122L93 92 110 111 115 122Z"/>
    <path fill="${shade}" stroke="none" d="M6 122L24 105 42 107 29 93 52 106 68 120 57 117 44 122ZM86 119L92 101 102 112 94 109 99 122Z"/>
    <path fill="${dragon ? '#f8bd40' : '#e33445'}" d="M18 80L48 81 72 113 49 94 24 91Z"/>
    <g transform="${mood === 'hurt' ? 'rotate(-10 59 90)' : mood === 'shout' ? 'rotate(5 60 80)' : ''}">
    <path fill="#ffc38a" d="M35 44L63 24 95 32 100 53 98 68 92 85 79 98 65 94 41 80Q27 79 24 65 23 55 33 57Z"/>
    <path fill="#df865e" stroke="none" d="M29 66L34 70 29 61 39 64 40 46 61 31 82 36 86 48 77 46 73 56 68 50 47 62 45 73 53 72 51 79 75 95 64 91 41 78 34 76Z"/>
    <path fill="#9e4a3e" stroke="none" d="M28 63Q34 58 39 71L34 68 35 73Z"/>
    <path fill="#ffe2ae" stroke="none" d="M49 71L59 74 54 76ZM73 70L80 62 82 70 86 72 80 74ZM91 68L97 65 93 71Z"/>
    <path fill="none" stroke-width="1.5" d="M81 65L85 71 81 72M75 92L79 91"/>
    ${eyes(dragon, mood === 'hurt')}
    ${mouths[mood]}
    ${dragon ? wedgeHair : windHair}
    </g>`;
}

export function pilotPortrait(gearId: string, mood: Mood = 'focus') {
  const side = team(gearId);
  return `<svg class="pilot-portrait" viewBox="0 0 120 120" aria-hidden="true">
    <g stroke="#120f26" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    ${side === 'neutral' ? helmet : rival(side === 'dragon', mood)}
    </g></svg>`;
}
