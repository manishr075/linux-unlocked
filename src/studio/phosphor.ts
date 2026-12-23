// Artwork is drawn at 2x, then sampled on the bowed face of the CRT.
import * as THREE from 'three';

export function texture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Hand-cut 32-column phosphor sprite.
const sprite = [
  '            +######+            ',
  '          +##......##+          ',
  '         +#..........#+         ',
  '         #............#         ',
  '        +#............#+        ',
  '        #..............#        ',
  '        #...##....##...#        ',
  '        #..####..####..#        ',
  '        #..##.#..#.##..#        ',
  '        #..##.#++#.##..#        ',
  '        #...+######+...#        ',
  '       +#..###++++###..#+       ',
  '       #..+.++####++.+..#       ',
  '       #..##..++++..##..#       ',
  '      #..##############..#      ',
  '     #...##############...#     ',
  '    #...################...#    ',
  '    #..+################+..#    ',
  '   #...##################...#   ',
  '  #...####################...#  ',
  '  #...####################...#  ',
  ' #...+####################+...# ',
  ' #...######################...# ',
  ' #.++.+##################+.++.# ',
  ' +###+.##################.+###+ ',
  ' ##++##.################.##++## ',
  '##++++##+##############+##++++##',
  '#++++++##.############.##++++++#',
  '##++++++##.##########.##++++++##',
  '+###+++++#+..........+#+++++###+',
  '  +#######++########++#######+  ',
  '      ++++            ++++      ',
];

const messages = [
  ['UEFI', 'Checking memory', 'Detecting boot devices', 'Starting boot entry…'],
  ['BOOT LOADER', '> Linux', '  Advanced options', 'Loading kernel + initramfs…'],
  ['LINUX KERNEL', '[ OK ]  Devices detected', '[ OK ]  Root mounted', 'Starting userspace…'],
];

export function phosphor(phase: number) {
  return texture(896, 672, (c) => {
    const gradient = c.createRadialGradient(448, 342, 15, 448, 336, 525);
    gradient.addColorStop(0, '#244b2a');
    gradient.addColorStop(0.68, '#10241c');
    gradient.addColorStop(1, '#050d0c');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 896, 672);
    c.shadowColor = '#99ff38';
    c.shadowBlur = 14;
    c.fillStyle = '#c1ff69';
    if (!phase) {
      for (const [y, row] of sprite.entries()) {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === ' ' || row[x] === '.') continue;
          c.fillStyle = row[x] === '#' ? '#c1ff6c' : '#71d643';
          c.fillRect(224 + x * 14, 84 + y * 14, 14, 14);
        }
      }
      c.font = 'bold 38px monospace';
      c.fillStyle = '#cdff87';
      c.fillText('>_', 82, 570);
    } else if (phase < 4) {
      const [heading, ...lines] = messages[phase - 1];
      c.font = 'bold 54px monospace';
      c.fillText(heading, 100, 190);
      c.font = '36px monospace';
      lines.forEach((line, i) => c.fillText(line, 100, 288 + i * 62));
      c.fillRect(100, 498, 20, 37);
    } else {
      c.strokeStyle = c.fillStyle;
      c.lineWidth = 5;
      c.strokeRect(138, 122, 620, 392);
      c.fillRect(138, 122, 620, 43);
      c.font = 'bold 46px monospace';
      c.fillText('$ whoami', 186, 258);
      c.fillText('learner', 186, 324);
      c.fillText('$ _', 186, 406);
      for (let i = 0; i < 6; i++) c.fillRect(290 + i * 55, 545, 38, 38);
    }
    c.shadowBlur = 0;
    c.fillStyle = '#00150755';
    for (let y = 0; y < 672; y += 5) c.fillRect(0, y, 896, 2);
    const shine = c.createLinearGradient(60, 0, 196, 632);
    shine.addColorStop(0, '#ffffff30');
    shine.addColorStop(0.4, '#b7ddf005');
    shine.addColorStop(0.81, '#a9f6ff00');
    shine.addColorStop(1, '#b7edff15');
    c.fillStyle = shine;
    c.fillRect(0, 0, 896, 672);
    c.fillStyle = '#e1fbff0a';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(790, 0);
    c.bezierCurveTo(760, 104, 210, 160, 0, 420);
    c.fill();
    // Fixed dither keeps the pattern stable when rotating the glass.
    const pixels = c.getImageData(0, 0, 896, 672);
    let seed = 42;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const value = (seed / 4294967296 - 0.5) * 15;
      for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] += value;
    }
    c.putImageData(pixels, 0, 0);
  });
}
