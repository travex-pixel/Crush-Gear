// node tools/check-art.mjs [--strict] [path/to/drop]
// Missing slots use procedural graphics. In strict mode require an entire art drop.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, inflateSync } from 'node:zlib';
import { strict as assert } from 'node:assert';
import { FILES, dimensions } from '../src/render/artSlots.ts';

const args = process.argv.slice(2);
const folder = args.find((arg) => !arg.startsWith('--')) ?? 'public/assets/crush-gear';
let missing = 0,
  bad = 0,
  total = 0;

function check(file, bytes) {
  const { width, height, alpha } = dimensions(file);
  const channels = alpha ? 4 : 3;
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', 'Invalid PNG signature');
  const data = [];
  let pos = 8,
    end = false;
  while (pos < bytes.length) {
    const n = bytes.readUInt32BE(pos);
    const type = bytes.toString('ascii', pos + 4, pos + 8);
    const chunk = bytes.subarray(pos + 8, pos + 8 + n);
    assert.equal(
      crc32(bytes.subarray(pos + 4, pos + 8 + n)),
      bytes.readUInt32BE(pos + 8 + n),
      type + ' CRC mismatch',
    );
    if (pos === 8) {
      assert.equal(type, 'IHDR');
      assert.equal(chunk.readUInt32BE(0), width, 'Unexpected width');
      assert.equal(chunk.readUInt32BE(4), height, 'Unexpected height');
      assert.equal(chunk[9], alpha ? 6 : 2, alpha ? 'Expected RGBA' : 'Expected RGB');
      assert.equal(chunk[8], 8, 'Expected 8-bit channels');
      assert.equal(chunk[12], 0, 'Use non-interlaced PNGs');
    }
    if (type === 'IDAT') data.push(chunk);
    pos += 12 + n;
    if (type === 'IEND') {
      end = true;
      break;
    }
  }
  assert.ok(end && pos === bytes.length, 'Missing or misplaced IEND');
  const stride = width * channels + 1;
  const pixels = inflateSync(Buffer.concat(data), { maxOutputLength: height * stride });
  assert.equal(pixels.length, height * stride);
  let clear = 0,
    opaque = 0,
    seam = 0;
  for (let row = 0; row < pixels.length; row += stride) {
    const filter = pixels[row];
    assert.ok(filter <= 4, 'Invalid row predictor');
    for (let i = row + 1; i < row + stride; i++) {
      const a = i - row > channels ? pixels[i - channels] : 0;
      const b = row ? pixels[i - stride] : 0;
      const c = row && i - row > channels ? pixels[i - stride - channels] : 0;
      if (filter === 1) pixels[i] += a;
      if (filter === 2) pixels[i] += b;
      if (filter === 3) pixels[i] += (a + b) >> 1;
      if (filter === 4) {
        const p = a + b - c,
          da = Math.abs(p - a),
          db = Math.abs(p - b),
          dc = Math.abs(p - c);
        pixels[i] += da <= db && da <= dc ? a : db <= dc ? b : c;
      }
    }
    if (alpha) {
      for (let i = row + 4; i < row + stride; i += 4) {
        if (pixels[i] === 0) clear++;
        if (pixels[i] === 255) opaque++;
      }
    } else
      for (let k = 0; k < 3; k++) seam += Math.abs(pixels[row + 1 + k] - pixels[row + stride - 3 + k]);
  }
  if (alpha) assert.ok(clear && opaque, 'Missing clear or solid pixels');
  const details = alpha
    ? `${((100 * clear) / (width * height)).toFixed(1)}% clear`
    : `edge delta ${(seam / height / 3).toFixed(1)}/255`;
  console.log(
    `${file}  ${width}×${height} ${alpha ? 'RGBA' : 'RGB'}  ${details}  ${bytes.length} bytes  ${((100 * bytes.length) / pixels.length).toFixed(1)}% of raw`,
  );
}
for (const file of FILES) {
  const path = join(folder, file);
  if (!existsSync(path)) {
    missing++;
    console.log('Fallback:', file);
    continue;
  }
  try {
    const bytes = readFileSync(path);
    check(file, bytes);
    total += bytes.length;
  } catch (error) {
    console.error(file, error.message);
    bad++;
  }
}
console.log(
  `${FILES.length - bad - missing} valid PNG(s), ${total} bytes. ${missing} missing, ${bad} invalid.`,
);
if (bad || (missing && args.includes('--strict'))) process.exitCode = 1;
