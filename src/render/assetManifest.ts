// Optional artist replacements use the exact stem as their filename. The same
// canvas survives the asynchronous load, so HUD art and GPU textures can share it.
export const ASSET_SLOTS = [
  'mural-tobita-club',
  'mural-manganji-crest',
  'mural-illusion-cup',
  'mural-asia-cup',
  'mural-world-cup',
  'banner-stadium-led',
  'spirit-shining-sword',
  'spirit-dragon-king',
  'spirit-hurricane-bull',
  'spirit-fire-spinner',
  'spirit-lightning-mirage',
  'spirit-tiger-paw',
  'spirit-kougessen',
  'spirit-misty-strike',
  'spirit-heaven-upper',
  'spirit-mach-apex',
  'badge-vt-dash',
  'badge-vt-spin',
  'badge-perfect-launch',
  'badge-ring-out',
] as const;
const canvases = new Map<string, HTMLCanvasElement>();
type Ctx = CanvasRenderingContext2D;
const path = (c: Ctx, d: string, color: string) => {
  c.fillStyle = color;
  c.fill(new Path2D(d));
};
function line(c: Ctx, d: string, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = 'miter';
  c.stroke(new Path2D(d));
}
const forms = {
  eagle:
    'M9 113L58 117 8 66 73 98 31 37 95 84 70 23 116 75 123 47 145 57 157 76 192 87 173 102 150 94 139 110 122 142 138 188 106 164 90 193 91 143 65 153 73 132 33 139 48 124Z',
  dragon:
    'M28 185Q104 181 96 151Q91 136 59 134Q11 130 13 99Q15 71 61 64L44 51 74 51 64 31 94 49 98 15 115 48 139 19 131 55 164 38 147 62 181 65 166 77 198 93 181 104 152 98 149 109 125 94 137 83 114 79Q101 66 77 77Q43 87 54 102Q61 111 86 113Q146 113 145 149Q143 187 61 191Z',
  bull: 'M22 60Q28 95 66 87L77 64 98 77 115 76 136 62 154 87Q179 89 192 49Q203 100 165 113L153 134 148 164 123 181 83 179 64 163 61 134 45 119Q5 109 14 50Z',
  flame:
    'M49 181Q4 154 25 115Q37 142 53 114Q69 92 63 57L85 74Q101 56 104 17Q133 41 125 78L151 54Q163 84 153 109Q177 102 184 80Q205 129 169 163Q182 144 163 140Q167 176 126 190L135 157 111 165 108 122 87 151 81 132 66 158 71 184Z',
  fox: 'M28 33L77 68 114 62 173 34 158 87 181 98 160 112 172 125 143 131 111 171 97 188 80 159 54 145 30 142 44 126 20 116 44 99Z',
  tiger:
    'M34 62L29 41 46 28 67 45 93 35 115 37 137 49 158 32 177 44 175 67 166 84 186 99 167 103 184 121 161 126 160 146 137 156 125 177 101 187 78 178 67 161 42 155 45 137 22 126 37 119 18 107 38 92Z',
  crescent:
    'M171 25Q87 15 50 73Q23 121 66 153Q105 180 166 129Q150 180 98 191Q38 198 19 145Q0 85 62 44Q111 10 171 25ZM68 121L128 73 107 78 158 39 141 45 192 11 163 58 173 51 131 100 141 98 82 145Z',
  heron:
    'M19 148L79 84 57 95 104 45 87 54 138 11 115 58 145 39 120 79 145 65 126 93 161 78 185 90 197 113 180 103 154 101 130 122 115 147 151 175 109 164 91 187 90 150 60 157 73 141 27 161 49 138Z',
  fist: 'M40 166L52 119 34 94 53 73 70 93 57 54 80 39 95 73 87 34 109 25 122 62 117 27 139 23 149 65 151 35 172 39 174 91 165 116 136 132 120 166 100 190Z',
  swift:
    'M9 97L67 83 34 64 90 69 71 43 115 65 144 30 140 60 170 45 156 73 196 75 178 93 151 98 117 140 60 173 76 146 20 167 65 129 17 141 58 111Z',
};
type Form = keyof typeof forms;
function crest(c: Ctx, form: Form, x: number, y: number, size: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(size / 200, size / 200);
  line(c, forms[form], '#08131d', 12);
  line(c, forms[form], '#f1ecd9', 4);
  const grad = c.createLinearGradient(50, 20, 155, 175);
  grad.addColorStop(0, '#fff5c3');
  grad.addColorStop(0.32, color);
  grad.addColorStop(1, '#273441');
  c.fillStyle = grad;
  c.fill(new Path2D(forms[form]));
  if (form === 'eagle' || form === 'heron' || form === 'swift') {
    path(c, 'M34 68L109 113 88 122ZM62 51L121 98 108 108ZM95 54L133 86 124 94Z', '#172735');
    path(c, form === 'heron' ? 'M150 96L169 89 164 96Z' : 'M137 78L153 82 139 84Z', '#fff9db');
  } else if (form === 'dragon') {
    path(
      c,
      'M39 102Q23 75 83 70Q51 81 49 94ZM131 64L153 70 133 73ZM110 142Q129 161 93 180Q110 164 110 142Z',
      '#152936',
    );
    path(c, 'M141 69L153 69 143 74Z', '#ffe77b');
  } else if (form === 'bull') {
    path(
      c,
      'M35 94L72 105 82 122 69 117ZM118 121L127 105 166 96 145 116ZM75 147L102 154 143 143 136 162 110 174 89 169Z',
      '#243342',
    );
    path(c, 'M64 109L82 114 78 119ZM143 107L122 116 125 120Z', '#ffe7a3');
  } else if (form === 'fox' || form === 'tiger') {
    path(
      c,
      'M37 52L66 76 51 76ZM161 53L139 80 157 73ZM48 100L90 113 72 124ZM152 100L117 119 135 122ZM87 143L118 140 106 154Z',
      '#152431',
    );
    path(c, 'M65 113L85 119 76 120ZM130 115L146 107 138 117Z', '#ffec8c');
    if (form === 'tiger')
      path(
        c,
        'M80 48L96 84 105 67 120 84 129 54 113 65 99 51 95 63ZM40 127L67 131 52 139ZM154 129L130 136 151 138Z',
        '#2a2330',
      );
  } else if (form === 'fist') {
    line(c, 'M61 93L84 111 143 90M74 140L133 123M86 159L116 150', '#2a3443', 6);
  } else {
    path(c, 'M53 159L100 102 84 129 119 108 81 149 96 145Z', '#fff4c8');
  }
  c.restore();
}
const SPIRITS: Record<string, [Form, string]> = {
  'shining-sword': ['eagle', '#4a9bff'],
  'dragon-king': ['dragon', '#5ee0d4'],
  'hurricane-bull': ['bull', '#df9d37'],
  'fire-spinner': ['flame', '#ff6331'],
  'lightning-mirage': ['fox', '#b58cfa'],
  'tiger-paw': ['tiger', '#ffbd44'],
  kougessen: ['crescent', '#b9cafd'],
  'misty-strike': ['heron', '#7ce2d4'],
  'heaven-upper': ['fist', '#e28d68'],
  'mach-apex': ['swift', '#8cdfff'],
};
const MURALS: Record<string, [string, string, string, Form]> = {
  'tobita-club': ['TOBITA', 'CLUB RING', '#ce4935', 'eagle'],
  'manganji-crest': ['MANGANJI', 'TOWER ROOFTOP', '#d93435', 'dragon'],
  'illusion-cup': ['ILLUSION', 'OBSTACLE CUP', '#a576df', 'fox'],
  'asia-cup': ['ASIA CUP', 'CHAMPIONSHIP', '#e8ac40', 'tiger'],
  'world-cup': ['WORLD CUP', 'FINALS DOME', '#57b7df', 'eagle'],
};
function fallback(stem: string, c: Ctx, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  if (stem.startsWith('spirit-')) {
    const [form, color] = SPIRITS[stem.slice(7)] ?? SPIRITS['shining-sword'];
    crest(c, form, w * 0.03, h * 0.02, w * 0.94, color);
  } else if (stem.startsWith('badge-')) {
    const which = stem.slice(6),
      col = which === 'ring-out' ? '#f26a51' : which === 'vt-spin' ? '#a188df' : '#f3bc53';
    c.save();
    c.scale(w / 200, h / 200);
    path(c, 'M37 25H168L193 48 165 150 116 180 45 168 11 125Z', '#111e2c');
    line(c, 'M43 33H160L184 50 157 146 113 173 49 161 20 123Z', col, 5);
    if (which === 'vt-dash')
      path(c, 'M40 131L100 65 84 66 113 44 155 48 117 89 136 88 77 146 88 121Z', col);
    else if (which === 'vt-spin')
      path(
        c,
        'M42 99Q50 48 117 49L120 33 155 70 110 96 116 76Q74 70 54 105ZM153 102Q145 154 80 154L75 166 44 132 90 107 84 126Q123 129 143 99Z',
        col,
      );
    else if (which === 'perfect-launch') path(c, 'M45 99L66 82 87 105 143 52 160 67 83 145Z', col);
    else {
      line(c, 'M40 131H150M54 75L88 110 147 53M127 53H150V75', col, 11);
    }
    c.restore();
  } else {
    const key = stem.slice(6),
      [title, venue, col, form] = MURALS[key] ?? ['CRUSH GEAR', 'CHAMPIONSHIP', '#59c6d7', 'eagle'];
    const banner = stem === 'banner-stadium-led';
    c.fillStyle = banner ? '#111d2a' : '#182536';
    c.fillRect(0, 0, w, h);
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w * 0.52, 0);
    c.lineTo(w * 0.34, h);
    c.lineTo(0, h);
    c.clip();
    c.fillStyle = col;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.28;
    for (let i = -3; i < 10; i++) path(c, `M${i * 70} 0h22l-100 ${h}h-22Z`, '#111926');
    c.restore();
    if (banner) {
      for (let i = 0; i < 3; i++)
        path(c, `M${70 + i * 55} ${h * 0.78}l64 -${h * 0.56}h26l-64 ${h * 0.56}Z`, '#eff2db');
    } else {
      crest(c, form, w * 0.05, -h * 0.04, h * 1.08, col);
      if (key === 'asia-cup') crest(c, 'dragon', w * 0.26, h * 0.1, h * 0.66, '#61bbac');
    }
    c.fillStyle = '#fff5db';
    c.font = `italic 900 ${Math.round(h * 0.32)}px Arial,sans-serif`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(banner ? 'CRUSH GEAR' : title, w * 0.47, h * 0.45, w * 0.5);
    c.fillStyle = col;
    c.font = `700 ${Math.round(h * 0.125)}px monospace`;
    c.fillText(banner ? 'CHAMPIONSHIP CIRCUIT' : venue, w * 0.475, h * 0.72, w * 0.5);
    c.fillStyle = col;
    c.fillRect(0, h * 0.945, w, h * 0.055);
  }
}
// Build-time discovery avoids a failed HTTP request for every absent artist file.
// Files added to the configured Vite public directory are picked up on build.
const installed = Object.keys(import.meta.glob('../../public/assets/crush-gear/*.png'));
export function asset(stem: string): HTMLCanvasElement {
  const existing = canvases.get(stem);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  const wide = stem.startsWith('mural-') || stem.startsWith('banner-');
  canvas.width = wide ? 1024 : 512;
  canvas.height = wide ? 256 : 512;
  const ctx = canvas.getContext('2d')!;
  fallback(stem, ctx, canvas.width, canvas.height);
  canvases.set(stem, canvas);
  if (!installed.includes('../../public/assets/crush-gear/' + stem + '.png')) return canvas;
  const page = new URL(document.baseURI);
  const route = /\/(play|legacy)(?:\/index\.html|\/)?$/.test(page.pathname) ? '../' : './';
  const image = new Image();
  image.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    canvas.dispatchEvent(new Event('assetready'));
  };
  image.src = new URL(route + 'assets/crush-gear/' + encodeURIComponent(stem) + '.png', page).href;
  return canvas;
}
