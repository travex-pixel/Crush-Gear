// Model numbers for GearBuilder 4c83dca. These are group references,
// not roster positions. Verify them against the local source catalogue.
const previousGroups = {
  eagle: [1, 66, 46],
  phoenix: [11, 73, 50],
  gaiki: [15, 77, 52],
  bull: [9, 71, 49],
  bullet: [39, 88, 59],
  spartan: [5, 67, 47],
  phalanx: [37, 87, 58],
  mirage: [7, 70, 48],
  phantom: [43, 91, 61],
  tigeraid: [13, 75, 51],
  black: [45, 93, 62],
} as const;
const groups = {
  ...previousGroups,
  yuuya: [3, 66, 46],
  suzaku: [41, 90, 60],
  tentacle: [23, 82, 55],
  stag: [25, 83, 56],
  griffon: [27, 83, 56],
  zebra: [17, 79, 53],
  tiger: [19, 79, 53],
  aero: [29, 85, 57],
  shoukou: [31, 85, 57],
  breakburn: [33, 85, 57],
  kaiser: [35, 85, 57],
  blitz: [21, 81, 54],
} as const;
export type LocalGear = keyof typeof groups;
export const supported = (id: string): id is LocalGear =>
  Object.hasOwn(groups, id) && (!current || current.has(groups[id as LocalGear][0] + '.glb'));
export function kitFor(id: LocalGear) {
  const [body, weapon, normal] = groups[id];
  return { body, weapon, wheels: { NORMAL_BALANCED: normal, HIGH_SPEED_SPIKE: 64, WIDE_GRIP: 63 } };
}

type Pack = Map<string, ArrayBuffer>;
function manifest(source: typeof previousGroups) {
  const files = new Map<string, string>();
  const ids = new Set<number>([...Object.values(source).flat(), 63, 64]);
  for (const id of [...ids].sort((a, b) => a - b)) {
    const name = 'gear_' + String(id).padStart(3, '0');
    files.set('models/BATTLE/' + name + '.glb', id + '.glb');
    files.set('containers/BATTLE/' + name + '/01.psm', id + '.psm');
    files.set('containers/BATTLE/' + name + '/02.tim', id + '.tim');
  }
  return files;
}
const files = manifest(groups);
const previousFiles = manifest(previousGroups);
const pathOf = (path: string) => path.replace(/^.*?\bgame\//, '');
const maxBytes = 7040848;
const fingerprint = '1cac80494869d796f501db8712610f36217a25c76cef775773b941ddf9641880';
const previousFingerprint = 'e0eed01368dbf2fdbb577c7405218fdddd81895b3376c6c7eb232b936f094306';

// Only accept the known set before entering the format-specific joint and
// vertex readers. Include each part's byte count to pin the file boundaries.
async function verify(pack: Pack, restoring = false) {
  // Older installations cached only the original 11 matches. Keep those
  // usable offline and use the built-in kit for all other bodies until reimport.
  const previous = restoring && pack.size === previousFiles.size;
  const expected = previous ? previousFiles : files;
  const hash = previous ? previousFingerprint : fingerprint;
  const encoder = new TextEncoder();
  const bytes = new Uint8Array(maxBytes + files.size * 10);
  let offset = 0;
  for (const key of expected.values()) {
    const data = pack.get(key);
    if (!(data instanceof ArrayBuffer))
      throw Error('Choose the full GearBuilder ZIP or its game folder.');
    const prefix = encoder.encode(data.byteLength + ':');
    if (offset + prefix.length + data.byteLength > bytes.length)
      throw Error('This model set does not match GearBuilder v1.');
    bytes.set(prefix, offset);
    offset += prefix.length;
    bytes.set(new Uint8Array(data), offset);
    offset += data.byteLength;
  }
  if (!globalThis.crypto?.subtle) throw Error('Open the downloaded game or use HTTPS to verify models.');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.subarray(0, offset)));
  if (Array.from(digest, (n) => n.toString(16).padStart(2, '0')).join('') !== hash)
    throw Error('Different model revision. Use GearBuilder v1 (4c83dca).');
}

function store(action: 'read' | 'save' | 'clear', data?: Pack) {
  return new Promise<Pack | undefined>((resolve, reject) => {
    const req = indexedDB.open('crush-gear-parts', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('parts');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('parts', action === 'read' ? 'readonly' : 'readwrite');
      const parts = tx.objectStore('parts');
      const read = action === 'read' ? parts.get('stock') : undefined;
      if (action === 'save') parts.put(data, 'stock');
      if (action === 'clear') parts.delete('stock');
      tx.oncomplete = () => {
        db.close();
        resolve(read?.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

let current: Pack | undefined;
let revision = 0;
let pending = false;
const listeners = new Set<() => void>();
function activate(pack?: Pack) {
  current = pack;
  revision++;
  for (const invalidate of listeners) invalidate();
}
export function onPackChange(invalidate: () => void) {
  listeners.add(invalidate);
}
export const isServer = Boolean(import.meta.env?.DEV && import.meta.env.LOCAL_GEARBUILDER);
export const modelSource = {
  get version() {
    return revision;
  },
  get enabled() {
    return !!current || isServer;
  },
  get count() {
    if (current) return Object.keys(groups).filter(supported).length;
    return isServer ? Object.keys(groups).length : 0;
  },
  get busy() {
    return pending;
  },
  async read(file: string) {
    if (current) return current.get(file)!;
    if (!isServer && typeof window !== 'undefined') throw Error('No model pack selected');
    // Loopback Vite adapter and the headless reader test.
    const response = await fetch('/__gearbuilder/' + file);
    if (!response.ok) throw Error('Local part unavailable: ' + file);
    return response.arrayBuffer();
  },
};

export async function restorePack() {
  if (isServer) return;
  try {
    const saved = await store('read');
    if (!saved || revision || pending) return;
    await verify(saved, true);
    if (!revision && !pending) activate(saved);
  } catch {
    /* Private sessions and old revisions fall back to the built-in kits. */
  }
}

export async function changePack(selection?: FileList) {
  if (pending || isServer) throw Error('Model source busy.');
  pending = true;
  try {
    if (!selection) {
      await store('clear').catch(() => {});
      activate();
      return 'Built-in machines restored.';
    }
    const next: Pack = new Map();
    const take = (name: string, data: ArrayBuffer) => {
      const key = files.get(pathOf(name));
      if (!key) return;
      if (next.has(key)) throw Error('Select just one GearBuilder version.');
      next.set(key, data);
    };
    if (selection.length === 1 && selection[0].name.toLowerCase().endsWith('.zip')) {
      if (selection[0].size > 32 * 1024 * 1024)
        throw Error('ZIP too large. Choose the game folder instead.');
      let total = 0,
        entries = 0;
      const { unzipSync } = await import('./unpack.ts');
      const parts = unzipSync(new Uint8Array(await selection[0].arrayBuffer()), {
        filter(entry) {
          if (!files.has(pathOf(entry.name))) return false;
          total += entry.originalSize;
          if (++entries > files.size || total > maxBytes) throw Error('Unexpected model set size.');
          return true;
        },
      });
      for (const [name, data] of Object.entries(parts)) take(name, data.slice().buffer);
    } else {
      let total = 0;
      for (const file of Array.from(selection)) {
        if (!files.has(pathOf(file.webkitRelativePath))) continue;
        if ((total += file.size) > maxBytes) throw Error('Unexpected model set size.');
        take(file.webkitRelativePath, await file.arrayBuffer());
      }
    }
    await verify(next);
    activate(next);
    const saved = await store('save', next).then(
      () => true,
      () => false,
    );
    return (
      modelSource.count +
      (saved ? ' machines ready on this device.' : ' machines ready for this session.')
    );
  } finally {
    pending = false;
  }
}
