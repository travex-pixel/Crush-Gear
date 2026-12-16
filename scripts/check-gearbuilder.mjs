// Opt-in integration test. No downloads, network listener or output assets.
import assert from 'node:assert/strict';
import { WHEELBASE } from '../src/render/modelScale.ts';
import { localGearBuilder } from './local-gearbuilder.mjs';
const plugin = localGearBuilder(process.env.GEARBUILDER_ROOT);
assert(plugin, 'Set GEARBUILDER_ROOT to your local GearBuilder checkout.');
let serve;
plugin.configureServer({
  config: { server: { host: '127.0.0.1' } },
  middlewares: {
    use(path, handler) {
      assert.equal(path, '/__gearbuilder');
      serve = handler;
    },
  },
});
globalThis.fetch = async (url, site = 'same-origin') =>
  new Promise((resolve) => {
    const req = {
      method: 'GET',
      url: url.replace(/^\/__gearbuilder/, ''),
      socket: { remoteAddress: '127.0.0.1' },
      headers: { 'sec-fetch-site': site },
    };
    serve(req, {
      setHeader() {},
      end(data) {
        resolve(new Response(data, { status: this.statusCode ?? 200 }));
      },
    });
  });
assert.equal((await fetch('/__gearbuilder/catalog', 'cross-site')).status, 404);
assert.equal((await fetch('/__gearbuilder/disc/SLPS_034.53')).status, 404);
const catalog = await (await fetch('/__gearbuilder/catalog')).json();
assert.deepEqual(catalog.eagle.parts, { body: 0, chassis: 23, weapon: 25, wheel: 49, colour: 0 });
assert.deepEqual(
  [catalog.eagle.body, catalog.eagle.weapon, catalog.eagle.wheels.NORMAL_BALANCED],
  [1, 66, 46],
);
const { kitFor } = await import('../src/render/gearPack.ts');
const { loadStock } = await import('../src/render/localBuilder.ts');
assert.equal(Object.keys(catalog).length, 23);
assert.deepEqual(
  Object.values(catalog)
    .map((kit) => kit.parts.body)
    .sort((a, b) => a - b),
  Array.from({ length: 23 }, (_, i) => i),
);
let count = 0;
for (const [id, kit] of Object.entries(catalog)) {
  assert.deepEqual(kitFor(id), { body: kit.body, weapon: kit.weapon, wheels: kit.wheels });
  for (const swap of ['phoenix', 'gaiki'].includes(id) ? [true, false] : [false])
    for (const tyre of Object.keys(kit.wheels)) {
      const model = await loadStock(id, tyre, swap);
      const roller = swap ? id === 'phoenix' : id === 'gaiki';
      model.root.updateMatrixWorld();
      assert.equal(model.wheels.nodes.length, 4);
      const [frontAxle, , rearAxle] = model.wheels.nodes;
      const span = (rearAxle.position.z - frontAxle.position.z) * model.root.scale.x;
      assert(Math.abs(span - WHEELBASE) < 1e-6, id + ' axle spacing');
      for (const wheel of model.wheels.nodes) {
        wheel.geometry.computeBoundingBox();
        const radius = wheel.geometry.boundingBox.max.y;
        assert(Math.abs(wheel.matrixWorld.elements[13] - radius * Math.abs(model.root.scale.y)) < 1e-5);
        assert(wheel.geometry.index.count > 0);
      }
      const front = model.weapon.nodes[1];
      const positions = new Set();
      for (let i = 0; i < 120; i++) {
        model.update(
          1 / 60,
          0.75,
          [i * 0.25, i * 0.26, i * 0.27, i * 0.28],
          0,
          i < 60 ? 0 : 0.5 * (1 - Math.cos(i * 0.1)),
          Math.floor(i / 30),
        );
        model.root.updateMatrixWorld();
        if (id === 'blitz' && i % 30 === 0) {
          const shell = model.body.nodes[1];
          const fins = shell.children.find((child) => child.material?.transparent);
          assert(fins && !fins.material.depthWrite);
          assert.equal(fins.material.map, shell.material.map);
          assert(fins.material.map.image.data.some((value, k) => k % 4 === 3 && value === 128));
        }
        model.root.traverse((n) => assert(n.matrixWorld.elements.every(Number.isFinite)));
        if (i < 60)
          positions.add(
            !['phoenix', 'gaiki', 'eagle'].includes(id)
              ? model.weapon.nodes.map((n) => n.matrix.elements.join(',')).join('/')
              : roller
                ? front.rotation.x
                : front.position.z,
          );
      }
      assert(positions.size > 3, id + ' expected moving weapon');
      model.dispose();
      count++;
    }
}
assert.equal(count, 75);
console.log(
  'Verified',
  count,
  'builds, 120 poses each, four paint settings, moving weapons and grounded axles.',
);
