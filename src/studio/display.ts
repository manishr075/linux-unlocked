// Canvas UVs match the panel and keyboard in the Framework CAD conversion.
import * as THREE from 'three';

type Context = CanvasRenderingContext2D;
export type Artwork = { wallpaper: HTMLImageElement; penguin: HTMLImageElement };

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  return { ctx: canvas.getContext('2d')!, texture };
}

function rect(c: Context, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function text(c: Context, value: string, x: number, y: number, size: number, color = '#f7f8f4') {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px monospace';
  c.fillText(value, x, y);
}

const lime = '#baff60';
const ice = '#84e8f3';

function desktop(c: Context, art: Artwork, signedIn: boolean) {
  c.drawImage(art.wallpaper, -295, 0, 1472, 768);
  rect(c, 0, 0, 1152, 46, 0, '#070d17ed');
  rect(c, 22, 16, 44, 14, 7, lime);
  for (let i = 0; i < 3; i++) rect(c, 79 + i * 25, 16, 14, 14, 7, '#8994a7');
  text(c, 'Aug 25  19:01', 475, 32, 26);
  for (let i = 0; i < 4; i++) rect(c, 1025 + i * 10, 34 - (i + 1) * 6, 7, (i + 1) * 6, 2, '#fff');
  rect(c, 1084, 12, 42, 22, 5, '#fff');
  rect(c, 1088, 16, 34, 14, 2, '#0b1821');
  rect(c, 1090, 18, 26, 10, 1, lime);
  rect(c, 1127, 19, 4, 9, 1, '#fff');

  c.save();
  c.shadowColor = '#01010985';
  c.shadowBlur = 40;
  c.shadowOffsetY = 20;
  rect(c, 112, 158, 800, 421, 26, '#040c17e8');
  c.restore();
  c.strokeStyle = '#ffffff55';
  c.lineWidth = 3;
  c.stroke();
  rect(c, 114, 160, 796, 58, 23, '#f6ffff10');
  text(c, 'Terminal', 442, 198, 28);
  text(c, '>_', 139, 198, 27, lime);
  text(c, '−  ×', 808, 200, 32);
  if (signedIn) {
    text(c, 'learner@linux:~', 182, 306, 50, ice);
    text(c, '$ whoami', 182, 379, 52);
    text(c, 'learner', 182, 450, 52, lime);
    text(c, '$ ▋', 182, 520, 48);
  } else {
    c.drawImage(art.penguin, 165, 261, 226, 268);
    text(c, 'you@linux', 444, 317, 64, lime);
    text(c, 'OS', 446, 393, 40, ice);
    text(c, 'Linux', 588, 393, 40);
    text(c, 'Shell', 446, 453, 40, ice);
    text(c, 'bash', 588, 453, 40);
    ['#fd8173', '#ffc361', lime, '#69eacb', '#60adfc', '#b59bf4', '#f796cf', '#ebf6ff'].forEach((color, i) =>
      rect(c, 446 + i * 47, 492, 47, 34, 0, color),
    );
  }
  rect(c, 313, 644, 526, 102, 32, '#030b17d9');
  for (let i = 0; i < 5; i++) {
    const x = 335 + i * 103;
    rect(c, x, 658, 72, 72, 17, ['#70aeff', '#fd975b', '#293445', '#a895f7', '#4aceaa'][i]);
  }
  rect(c, 346, 677, 22, 12, 4, '#e0f7ff');
  rect(c, 346, 684, 50, 30, 6, '#f0fbff');
  rect(c, 453, 673, 42, 42, 21, '#ffd58a');
  rect(c, 461, 681, 26, 26, 13, '#7c5dd6');
  text(c, '>_', 553, 703, 39);
  for (let i = 0; i < 3; i++) rect(c, 660, 677 + i * 14, i === 2 ? 26 : 40, 7, 3, '#fff');
  for (let i = 0; i < 9; i++) rect(c, 763 + (i % 3) * 16, 674 + Math.floor(i / 3) * 16, 8, 8, 4, '#fff');
}

function startup(c: Context, phase: number) {
  rect(c, 0, 0, 1152, 768, 0, '#090f19');
  if (phase === 1) {
    text(c, 'UEFI', 420, 264, 128);
    text(c, 'Checking memory', 355, 379, 48, lime);
    rect(c, 215, 452, 722, 21, 10, '#273740');
    rect(c, 215, 452, 506, 21, 10, lime);
    text(c, 'Finding boot devices…', 336, 592, 38, '#c1cdde');
  } else if (phase === 2) {
    text(c, 'GNU GRUB', 407, 171, 68);
    rect(c, 105, 265, 942, 103, 6, lime);
    text(c, '› Linux', 153, 335, 56, '#0a1815');
    text(c, '  Advanced options', 153, 446, 48);
    text(c, '  UEFI settings', 153, 545, 48);
    text(c, 'Loading kernel and initramfs…', 236, 679, 39, '#c1cdde');
  } else {
    text(c, 'Linux kernel', 110, 164, 74);
    ['CPU detected', 'Drivers loaded', 'Root mounted'].forEach((msg, i) => {
      text(c, '[ OK ]', 106, 297 + i * 91, 46, lime);
      text(c, msg, 326, 297 + i * 91, 46);
    });
    text(c, 'Starting user space…', 110, 636, 52, ice);
  }
}

// Repaint one texture only on a stage change. The idle animation moves the camera.
export function laptopScreen(art: Artwork) {
  const { ctx: c, texture } = surface(1152, 768);
  let current = -1;
  function show(phase: number) {
    if (phase === current) return;
    current = phase;
    if (!phase || phase === 4) desktop(c, art, !!phase);
    else startup(c, phase);
    const glass = c.createLinearGradient(0, 0, 1140, 770);
    glass.addColorStop(0, '#ccedff24');
    glass.addColorStop(0.48, '#b3d6ff07');
    glass.addColorStop(0.49, '#00000000');
    glass.addColorStop(1, '#00041516');
    c.fillStyle = glass;
    c.fillRect(0, 0, 1152, 768);
    texture.needsUpdate = true;
  }
  return { texture, show };
}

// ANSI key centres in millimetres, measured in the same coordinates as the source STEP.
export function legends() {
  const { ctx: c, texture } = surface(1400, 560);
  c.scale(5, 5);
  c.translate(140, -26);
  c.fillStyle = '#1d222b';
  c.fillRect(-140, 26, 280, 112);
  rect(c, 102, 79, 38, 18, 0, lime);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  function row(y: number, x: number, labels: string[]) {
    labels.forEach((label, i) => text(c, label, x + 19 * i, y, label.length > 1 ? 3.2 : 5));
  }
  row(
    33.8,
    -104.5,
    Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)),
  );
  row(50, -130.5, Array.from('`1234567890-='));
  row(69, -102.5, Array.from('QWERTYUIOP[]'));
  row(88, -97.5, Array.from("ASDFGHJKL;'"));
  row(107, -87.5, Array.from('ZXCVBNM,./'));
  row(126, -106.5, ['fn', '◆', 'alt']);
  row(126, 45.5, ['alt', 'ctrl', '←']);
  text(c, '↵', 121, 88, 7, '#152207');
  text(c, '↑', 107, 122, 4);
  text(c, '↓', 107, 130, 4);
  text(c, '→', 129, 126, 5);
  text(c, 'esc', -127, 34, 3.5);
  text(c, 'del', 127, 34, 3.5);
  text(c, '⌫', 124, 50, 5);
  text(c, 'tab', -126, 69, 3.5);
  text(c, 'caps', -123, 88, 3.5);
  text(c, 'ctrl', -128, 126, 3.5);
  text(c, 'shift', -119, 107, 3.5);
  text(c, 'shift', 117, 107, 3.5);
  return texture;
}
