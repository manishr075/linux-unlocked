// Rebuild the two illustrated panoramas with "node scripts/horizon.mjs" (ImageMagick).
// All the drawing is done here, never on the visitor's main thread.
import { execFileSync } from 'node:child_process';

const W = 920,
  H = 480;
const palettes = {
  moonrise: [
    '050f18',
    '103349',
    '228082',
    'c0dfa9',
    'faffca',
    '70a594',
    '2c716d',
    '154653',
    '0a2534',
    '041320',
    '051017',
    'ffd08b',
  ],
  sunset: [
    '100f24',
    '493762',
    'c45d70',
    'ffbc68',
    'fff4b1',
    'bb625c',
    '8e435f',
    '542d54',
    '291d40',
    '160e26',
    '0b0916',
    'ffe4a6',
  ],
};
for (const [name, colors] of Object.entries(palettes)) {
  const [sky, blue, mid, haze, moon, snow, fog, teal, pine, near, ground, windowLight] = colors.map((c) =>
    parseInt(c, 16),
  );
  const data = Buffer.alloc(W * H * 3);
  let seed = 22;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const mix = (a, b, t) => {
    t = Math.min(Math.max(t, 0), 1);
    let v = 0;
    for (const n of [16, 8, 0]) v |= Math.round(((a >> n) & 255) * (1 - t) + ((b >> n) & 255) * t) << n;
    return v;
  };
  function pixel(x, y, c) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    data.writeUIntBE(c, ((y | 0) * W + (x | 0)) * 3, 3);
  }
  function get(x, y) {
    return data.readUIntBE(((y | 0) * W + (x | 0)) * 3, 3);
  }
  function bar(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pixel(x + i, y + j, c);
  }
  // Bands of sky, a moon and its faint corona.
  for (let y = 0; y < 320; y++) {
    const base =
      y < 116
        ? mix(sky, blue, y / 116)
        : y < 201
          ? mix(blue, mid, (y - 116) / 85)
          : mix(mid, haze, (y - 201) / 76);
    for (let x = 0; x < W; x++) {
      const r = Math.hypot(x - 809, y - 134);
      const lit = mix(base, haze, 0.62 * Math.exp((43 - r) / 62));
      pixel(x, y, r < 43 ? moon : lit);
    }
  }
  for (let n = 0; n < 675; n++) {
    const x = (rnd() * W) | 0,
      y = (rnd() * 199) | 0;
    const c = mix(get(x, y), moon, rnd() ** 2 * (1 - y / 230) * 0.85);
    pixel(x, y, c);
    if (n % 42 === 3) {
      bar(x - 1, y, 3, 1, c);
      bar(x, y - 2, 1, 5, c);
      pixel(x, y, moon);
    }
  }
  for (let i = 0; i < 45; i++) {
    const x = (30 + rnd() * (W - 140)) | 0,
      y = (115 + rnd() * 106) | 0;
    for (let j = 0; j < 3; j++) {
      const left = x + ((rnd() * 46) | 0),
        width = 8 + ((rnd() * 62) | 0);
      bar(left, y + j * 2, width, 1, mix(get(left, y), moon, 0.12));
    }
  }
  for (const [x, y, w] of [
    [756, 138, 72],
    [739, 141, 41],
    [807, 152, 77],
    [786, 154, 86],
    [797, 158, 48],
  ])
    bar(x, y, w, 1, mix(mid, moon, 0.44));
  function fir(x, y, h, c) {
    bar(x, y - h, 1, h, c);
    for (let j = 2; j < h * 0.93; j++) {
      const t = j / h,
        wave = 0.62 + 0.38 * ((j % Math.max(3, h / 7)) / (h / 7));
      const r = t * h * wave * 0.17;
      bar(x - r * (0.6 + rnd() * 0.55), y - h + j, 1 + r * (1.25 + rnd() * 0.86), 1, c);
    }
  }
  function range(points, color, mist, trees = 0, rough = 1) {
    let i = 1,
      offset = 0,
      d = 0;
    for (let x = 0; x < W; x++) {
      if (x > points[i][0]) i++;
      const [x0, y0] = points[i - 1],
        [x1, y1] = points[i];
      offset = offset * 0.91 + (rnd() - 0.5) * 4 * rough;
      d = 0.83 * d + (rnd() - 0.5) * 3;
      const y = Math.floor(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + offset);
      const rock = y1 > y0 ? mix(color, sky, 0.15) : mix(color, moon, 0.07);
      for (let j = y; j < 350; j++) {
        const t = Math.min(1, (j - y) / 108);
        pixel(x, j, mix(mix(rock, color, t * 4), mist, t * 0.82));
      }
      if (!trees && x0 > 0 && y1 < y0 && y < 231)
        bar(x, y, 1, Math.max(0, 4 + d * 2 + (228 - y) * 0.13), mix(color, moon, 0.24));
      if (trees && rnd() < 0.51) fir(x, y + 2, Math.floor(5 + rnd() * trees), color);
    }
  }
  range(
    [
      [0, 168],
      [122, 95],
      [306, 221],
      [400, 180],
      [440, 218],
      [493, 161],
      [557, 195],
      [629, 106],
      [759, 228],
      [835, 179],
      [852, 198],
      [920, 155],
    ],
    snow,
    haze,
    0,
    1.15,
  );
  range(
    [
      [0, 182],
      [146, 153],
      [195, 210],
      [296, 174],
      [382, 241],
      [422, 200],
      [451, 215],
      [504, 189],
      [535, 230],
      [613, 192],
      [762, 259],
      [840, 218],
      [880, 233],
      [920, 191],
    ],
    fog,
    haze,
    0,
    1.2,
  );
  range(
    [
      [0, 202],
      [142, 192],
      [274, 268],
      [361, 223],
      [445, 264],
      [525, 234],
      [667, 290],
      [787, 264],
      [871, 238],
      [920, 222],
    ],
    teal,
    fog,
    7,
    0.83,
  );
  range(
    [
      [0, 201],
      [189, 258],
      [292, 241],
      [386, 271],
      [467, 305],
      [528, 286],
      [677, 312],
      [767, 304],
      [830, 266],
      [920, 258],
    ],
    pine,
    teal,
    14,
    0.53,
  );
  range(
    [
      [0, 255],
      [229, 293],
      [292, 277],
      [415, 308],
      [470, 331],
      [699, 342],
      [769, 317],
      [862, 313],
      [920, 286],
    ],
    near,
    pine,
    10,
    0.45,
  );
  for (let y = 337; y < H; y++) {
    const offset = y - 337,
      shift = (rnd() - 0.5) * (5 + offset / 5);
    for (let x = 0; x < W; x++)
      pixel(x, y, mix(get(Math.max(0, Math.min(W - 1, x + shift)), 336 - offset * 0.95), blue, 0.3));
    for (let j = 0; j < 19; j++) {
      const x = (rnd() * W) | 0;
      bar(x, y, rnd() * 23, 1, mix(get(x, y), teal, rnd() * 0.45));
    }
    if (rnd() > 0.37)
      bar(
        800 + shift - rnd() * offset * 0.24,
        y,
        rnd() * (12 + offset * 0.42),
        1,
        mix(teal, moon, rnd() * 0.7),
      );
  }
  // Silhouettes, a fire lookout and the foreground bank.
  for (let x = 0; x < W; x++) {
    const y = Math.floor(
      366 - 75 * Math.exp(-((x - 365) ** 2) / 19000) - 50 * Math.exp(-((x - 949) ** 2) / 4200) + rnd() * 3,
    );
    bar(x, y, 1, H - y, ground);
    if (rnd() < 0.37) fir(x, y + 5, 8 + Math.floor(rnd() * 22), ground);
  }
  for (const [x, y, h] of [
    [34, 371, 202],
    [11, 360, 283],
    [301, 321, 86],
    [377, 309, 83],
    [393, 307, 63],
    [444, 330, 54],
    [483, 351, 33],
    [870, 347, 98],
    [892, 343, 165],
    [920, 358, 214],
  ])
    fir(x, y, h, ground);
  for (let j = 0; j < 47; j++) {
    const d = Math.floor(j / 13);
    for (const x of [
      397 - d,
      414 + d,
      397 - d + (17 + 2 * d) * ((j % 21) / 21),
      414 + d - (17 + 2 * d) * ((j % 21) / 21),
    ])
      bar(x, 266 + j, 2, 1, ground);
  }
  bar(393, 255, 26, 12, ground);
  bar(389, 266, 34, 2, ground);
  for (let y = 0; y < 7; y++) bar(404 - y * 2, 248 + y, 4 + y * 4, 1, ground);
  for (let x = 395; x < 416; x += 5) bar(x, 257, 4, 5, windowLight);
  bar(412, 239, 1, 16, ground);
  pixel(412, 238, windowLight);
  execFileSync(
    'convert',
    [
      '-size',
      W + 'x' + H,
      '-depth',
      '8',
      'rgb:-',
      '-quality',
      '90',
      '-define',
      'webp:method=6',
      'public/' + name + '.webp',
    ],
    { input: data },
  );
}
