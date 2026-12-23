import { V86 } from 'v86';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { zstdCompressSync, constants } from 'node:zlib';
import { linux } from './guest/ramdisk.mjs';
import { inputs } from './guest/inputs.mjs';
import { landscape } from './guest/wallpaper.mjs';

const out = 'public/machine/';
const engine = 'node_modules/v86/build/';
mkdirSync(out, { recursive: true });
for (const name of ['libv86.js', 'v86.wasm']) copyFileSync(engine + name, out + name);
copyFileSync('node_modules/v86/LICENSE', out + 'v86-LICENSE.txt');
for (const file of ['frame.html', 'frame.js']) copyFileSync('scripts/guest/' + file, out + file);
writeFileSync(out + 'mint.png', landscape(false));

// A snapshot must be restored with the same emulator, RAM layout and guest inputs.
const hash = createHash('sha256');
for (const file of [
  'scripts/build-machine.mjs',
  engine + 'libv86.js',
  engine + 'v86.wasm',
  ...readdirSync('scripts/guest')
    .sort()
    .filter((s) => !s.startsWith('frame.'))
    .map((s) => 'scripts/guest/' + s),
])
  hash.update(readFileSync(file));
const version = hash.digest('hex').slice(0, 16);
const stateFile = out + 'desktop.zst';
const manifest = out + 'manifest.json';
if (existsSync(stateFile) && existsSync(manifest)) {
  const saved = JSON.parse(readFileSync(manifest));
  if (
    saved.version === version &&
    saved.digest === createHash('sha256').update(readFileSync(stateFile)).digest('hex')
  ) {
    console.log('Using cached Tiny Core snapshot');
    process.exit(0);
  }
}
const input = await inputs();
const { kernel, initrd } = linux(input);
function image(bytes) {
  return { buffer: Uint8Array.from(bytes).buffer };
}
console.log('Booting Tiny Core Linux 16.2 for the browser sandbox…');
const emu = new V86({
  wasm_path: engine + 'v86.wasm',
  memory_size: 192 * 1024 * 1024,
  vga_memory_size: 8 * 1024 * 1024,
  bios: image(input('seabios.bin')),
  vga_bios: image(input('vgabios.bin')),
  disable_speaker: true,
  net_device: { type: 'none' },
  disable_keyboard: true,
  disable_mouse: true,
  bzimage: image(kernel),
  initrd: image(initrd),
  cmdline: 'loglevel=3 noapic tsc=reliable noswap norestore nodhcp base showapps xvesa=800x600x32',
  autostart: true,
});
let graphic = false,
  data = '';
const timeout = setTimeout(() => {
  console.error('Linux boot timed out', emu.screen_adapter?.get_text_screen?.()?.slice(-300));
  process.exit(1);
}, 210000);
emu.add_listener('screen-set-size', ([w, h]) => {
  graphic = w === 800 && h === 600;
});
emu.add_listener('serial0-output-byte', (b) => {
  if (b !== 10) {
    data += String.fromCharCode(b);
    return;
  }
  if (data.startsWith('READY Linux ')) {
    console.log(data);
    // Give the X server time to draw the wallpaper and dock before stopping the CPU.
    setTimeout(save, 5500);
  }
  data = '';
});
async function save() {
  if (!graphic) throw new Error('No graphical desktop');
  await emu.stop();
  const state = new Uint8Array(await emu.save_state());
  const z = zstdCompressSync(state, { params: { [constants.ZSTD_c_compressionLevel]: 6 } });
  const digest = createHash('sha256').update(z).digest('hex');
  writeFileSync(stateFile, z);
  writeFileSync(manifest, JSON.stringify({ version, digest, size: z.length }));
  console.log('Saved clean desktop (' + (z.length / 1e6).toFixed(1) + ' MB)');
  clearTimeout(timeout);
  await emu.destroy();
  process.exit(0);
}
