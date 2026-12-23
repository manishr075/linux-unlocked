// A small original landscape for the X desktop. Render at half resolution,
// then double each pixel so the ridges stay crisp on the 800 x 600 display.
import { crc32, deflateSync } from 'node:zlib';

function chunk(type, data) {
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length);
  out.write(type, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4);
  return out;
}

function png(rows) {
  const header = Buffer.from([0, 0, 3, 32, 0, 0, 2, 88, 8, 2, 0, 0, 0]);
  const pixels = Buffer.alloc(600 * 2401);
  for (let y = 0; y < 600; y++) {
    const row = rows[y >> 1];
    for (let x = 0; x < 800; x++) {
      const color = row[x >> 1];
      pixels.writeUIntBE(color, y * 2401 + x * 3 + 1, 3);
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function mix(c, d, ratio) {
  const f = Math.min(1, Math.max(0, ratio));
  let v = 0;
  for (const bit of [16, 8, 0]) v |= Math.round(((c >> bit) & 255) * (1 - f) + ((d >> bit) & 255) * f) << bit;
  return v;
}
export function landscape(night) {
  const rows = Array.from({ length: 300 }, () => new Uint32Array(400));
  const [top, mid, haze, light, distant, near, pine, black] = night
    ? [0x13112d, 0x704482, 0xff8467, 0xffedbb, 0x824774, 0x422e61, 0x221e41, 0x100f23]
    : [0x071929, 0x107073, 0xe6df8b, 0xfffcd1, 0x497e71, 0x155453, 0x0b363a, 0x041d24];
  let seed = 5;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  function stroke(x, y, w, c) {
    if (y >= 0 && y < 300 && x + w > 0) rows[y].fill(c, Math.max(0, x), Math.max(0, x + w));
  }
  for (let y = 0; y < 207; y++) {
    const base = y < 98 ? mix(top, mid, y / 98) : mix(mid, haze, (y - 98) / 61);
    for (let x = 0; x < 400; x++) {
      const r = Math.hypot(x - 275, y - 99);
      rows[y][x] = r < 35 ? light : mix(base, haze, 0.64 * Math.exp((35 - r) / 38));
    }
  }
  for (let i = 0; i < 175; i++) {
    const x = Math.floor(random() * 400),
      y = Math.floor(random() * 76);
    rows[y][x] = mix(rows[y][x], light, random() * 0.94);
    if (i % 33 === 0) {
      stroke(x - 1, y, 3, light);
      stroke(x, y - 1, 1, light);
      stroke(x, y + 1, 1, light);
    }
  }
  for (let i = 0; i < 38; i++) {
    const x = Math.floor(random() * 400),
      y = Math.floor(56 + random() * 85);
    for (let n = 0; n < 4; n++) {
      stroke(x + Math.floor(random() * 28), y + n, Math.floor(random() * 76), mix(rows[y][x], light, 0.12));
    }
  }
  function fir(x, y, h, c) {
    for (let j = 0; j < h; j++) {
      const radius = Math.floor((j / h) * h * (0.055 + random() * 0.12));
      stroke(x - radius, y - h + j, 2 * radius + 1, c);
    }
  }
  function ridge(points, ink, fog, depth, trees = 0) {
    let edge = 1,
      noise = 0;
    for (let x = 0; x < 400; x++) {
      if (x > points[edge][0]) edge++;
      const [x0, y0] = points[edge - 1],
        [x1, y1] = points[edge];
      noise = noise * 0.86 + (random() - 0.5) * 3.5;
      const y = Math.floor(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + noise);
      for (let j = y; j < depth; j++) rows[j][x] = mix(ink, fog, (j - y) / 70);
      if (trees && random() < 0.42) fir(x, y + 3, Math.floor(5 + random() * trees), ink);
    }
  }
  ridge(
    [
      [0, 144],
      [70, 104],
      [103, 132],
      [166, 82],
      [197, 112],
      [218, 99],
      [269, 146],
      [315, 134],
      [400, 85],
    ],
    distant,
    haze,
    207,
  );
  ridge(
    [
      [0, 122],
      [61, 146],
      [110, 125],
      [167, 166],
      [204, 137],
      [257, 174],
      [337, 123],
      [366, 139],
      [400, 119],
    ],
    near,
    distant,
    207,
  );
  ridge(
    [
      [0, 112],
      [52, 137],
      [102, 157],
      [160, 183],
      [241, 195],
      [340, 169],
      [400, 132],
    ],
    pine,
    near,
    207,
    10,
  );
  ridge(
    [
      [0, 157],
      [68, 176],
      [124, 196],
      [194, 202],
      [310, 205],
      [400, 178],
    ],
    black,
    pine,
    207,
    6,
  );
  for (let y = 207; y < 300; y++) {
    const depth = y - 207;
    const offset = Math.floor((random() - 0.5) * (5 + depth / 5));
    for (let x = 0; x < 400; x++) {
      const reflected = rows[206 - Math.floor(depth * 0.94)][Math.min(399, Math.max(0, x + offset))];
      rows[y][x] = mix(reflected, mid, 0.16 + random() * 0.04);
    }
    const size = Math.floor(random() * (3 + depth * 0.4));
    if (random() > 0.22) stroke(275 + offset - size / 2, y, size, mix(mid, light, random() * 0.88));
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(random() * 400);
      stroke(x, y, Math.floor(random() * 26), mix(rows[y][x], distant, 0.28));
    }
  }
  // Fire lookout and warm window light above the near shore.
  ridge(
    [
      [0, 180],
      [38, 195],
      [98, 214],
      [135, 239],
      [219, 274],
      [249, 288],
      [304, 317],
      [365, 246],
      [400, 213],
    ],
    black,
    black,
    300,
    10,
  );
  for (const [x, y, h] of [
    [12, 222, 162],
    [48, 220, 96],
    [73, 226, 74],
    [95, 233, 31],
    [360, 286, 94],
    [385, 274, 145],
    [398, 270, 118],
  ])
    fir(x, y, h, black);
  for (let j = 0; j < 45; j++) {
    const d = Math.floor(j / 11);
    stroke(130 - d, 189 + j, 2, black);
    stroke(147 + d, 189 + j, 2, black);
    stroke(130 - d + Math.floor(((j % 21) / 21) * (17 + d * 2)), 189 + j, 2, black);
    stroke(147 + d - Math.floor(((j % 21) / 21) * (17 + d * 2)), 189 + j, 2, black);
  }
  for (let j = 0; j < 13; j++) stroke(127, 178 + j, 26, black);
  for (let j = 0; j < 7; j++) stroke(137 - j * 2, 171 + j, 5 + j * 4, black);
  for (let j = 0; j < 5; j++)
    for (let x = 129; x < 151; x += 5) stroke(x, 180 + j, 4, mix(light, 0xff882c, j / 6));
  stroke(123, 188, 34, black);
  stroke(123, 189, 34, black);
  for (let j = 0; j < 17; j++) stroke(146, 162 + j, 1, black);
  stroke(146, 162, 1, light);
  return png(rows);
}
