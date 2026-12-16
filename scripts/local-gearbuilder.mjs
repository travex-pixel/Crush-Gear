// Opt-in, loopback-only adapter. Adapted from GearBuilder data.js / rules.js
// by bluenoise-paladin-j, revision 4c83dca. See GEARBUILDER.md for rights.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function stockCatalog(program) {
  // PS-X EXE header and virtual addresses used by SLPS_034.53.
  const offset = (address) => address - 0x80010000 + 0x800;
  const word = (table, index) => program.readInt32LE(offset(table) + index * 4);
  const wheels = (index) => word(0x800af178, index);
  function stock(body, expectedChassis) {
    const entry = word(0x800aebdc, body);
    const weapon = body + 25;
    const chassis = 22 + program.readUInt8(offset(0x800abafc) + body * 22 + 15);
    if (entry < 23 || entry > 45 || chassis !== expectedChassis)
      throw Error('Unsupported GearBuilder program');
    return {
      parts: { body, chassis, weapon, wheel: 49, colour: 0 },
      body: word(0x800af0c0, entry),
      weapon: word(0x800af1dc, word(0x800aec38, weapon - 25)),
      wheels: {
        NORMAL_BALANCED: wheels(entry - 23),
        HIGH_SPEED_SPIKE: wheels(23),
        WIDE_GRIP: wheels(24),
      },
    };
  }
  // GearBuilder english.js nameplates, indexed by part ID (not by GLB number).
  return {
    eagle: stock(0, 23),
    phoenix: stock(19, 24),
    gaiki: stock(4, 24),
    bull: stock(1, 23),
    bullet: stock(20, 24),
    spartan: stock(2, 23),
    phalanx: stock(21, 24),
    mirage: stock(3, 23),
    phantom: stock(22, 24),
    tigeraid: stock(7, 23),
    black: stock(6, 23),
    yuuya: stock(5, 23),
    suzaku: stock(8, 24),
    tentacle: stock(9, 23),
    stag: stock(10, 23),
    griffon: stock(11, 23),
    zebra: stock(12, 23),
    tiger: stock(13, 23),
    aero: stock(14, 24),
    shoukou: stock(15, 24),
    breakburn: stock(16, 24),
    kaiser: stock(17, 24),
    blitz: stock(18, 23),
  };
}

const localHosts = new Set(['localhost', '127.0.0.1', '::1', '::ffff:127.0.0.1']);
export function localGearBuilder(root) {
  if (!root) return;
  return {
    name: 'local-gearbuilder',
    apply: 'serve',
    config: () => ({ define: { 'import.meta.env.LOCAL_GEARBUILDER': 'true' } }),
    configureServer(server) {
      if (!localHosts.has(server.config.server.host ?? 'localhost'))
        throw Error('GEARBUILDER_ROOT requires a loopback-only Vite server');
      const game = resolve(root, 'game');
      const stock = stockCatalog(readFileSync(resolve(game, 'disc/SLPS_034.53')));
      const files = new Map([['catalog', Buffer.from(JSON.stringify(stock))]]);
      // No directory mount or user-controlled path. The program stays server-side.
      for (const kit of Object.values(stock)) {
        for (const id of [kit.body, kit.weapon, ...Object.values(kit.wheels)]) {
          const name = 'gear_' + String(id).padStart(3, '0');
          const folder = resolve(game, 'containers/BATTLE', name);
          files.set(id + '.glb', readFileSync(resolve(game, 'models/BATTLE', name + '.glb')));
          files.set(id + '.psm', readFileSync(resolve(folder, '01.psm')));
          files.set(id + '.tim', readFileSync(resolve(folder, '02.tim')));
        }
      }
      server.middlewares.use('/__gearbuilder', (req, res) => {
        const data = files.get(req.url.slice(1));
        if (
          !localHosts.has(req.socket.remoteAddress) ||
          req.headers['sec-fetch-site'] !== 'same-origin' ||
          req.method !== 'GET' ||
          !data
        ) {
          res.statusCode = 404;
          return res.end();
        }
        res.setHeader('Cache-Control', 'private, no-store');
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
        res.setHeader('Content-Type', 'application/octet-stream');
        res.end(data);
      });
    },
  };
}
