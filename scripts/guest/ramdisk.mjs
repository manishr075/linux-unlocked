import { landscape } from './wallpaper.mjs';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

// ISO 9660 extents [name, first sector, sector count] for the pinned Tiny Core 16.2 image.
// Use Tiny Core's built-in extension loader so there is no disk attached after startup.
const extensions = [
  ['Xlibs.tcz', 11226, 588],
  ['Xprogs.tcz', 11815, 74],
  ['Xvesa.tcz', 11890, 176],
  ['aterm.tcz', 9372, 26],
  ['bzip2-lib.tcz', 9399, 14],
  ['fltk-1.3.tcz', 9414, 250],
  ['freetype.tcz', 9682, 160],
  ['imlib2-bin.tcz', 9947, 22],
  ['imlib2.tcz', 9843, 104],
  ['libICE.tcz', 9978, 18],
  ['libSM.tcz', 10363, 6],
  ['libX11.tcz', 10370, 464],
  ['libXau.tcz', 10835, 2],
  ['libXcursor.tcz', 11007, 8],
  ['libXdmcp.tcz', 11016, 4],
  ['libXext.tcz', 11021, 12],
  ['libXfixes.tcz', 11034, 4],
  ['libXfont.tcz', 11039, 52],
  ['libXmu.tcz', 11092, 22],
  ['libXrender.tcz', 11115, 8],
  ['libXt.tcz', 11124, 80],
  ['libfontenc.tcz', 9971, 6],
  ['libjpeg-turbo.tcz', 9997, 314],
  ['libpng.tcz', 10312, 50],
  ['libxcb.tcz', 10838, 168],
  ['wbar.tcz', 11205, 20],
];

// Append an SVR4 newc archive to the uncompressed initramfs.
function archive(files) {
  const chunks = [];
  const pad = (length) => Buffer.alloc(-length & 3);
  for (const [index, [path, data, mode = 0o100644]] of files.entries()) {
    const name = Buffer.from(path + '\0');
    const fields = [index + 1, mode, 0, 0, 1, 1759104000, data.length, 0, 0, 0, 0, name.length, 0];
    const header = Buffer.from('070701' + fields.map((n) => n.toString(16).padStart(8, '0')).join(''));
    chunks.push(header, name, pad(header.length + name.length), data, pad(data.length));
  }
  return Buffer.concat(chunks);
}

export function linux(input) {
  const iso = input('TinyCore-16.2.iso');
  const files = [
    ['tmp/builtin', Buffer.alloc(0), 0o40755],
    ['tmp/builtin/optional', Buffer.alloc(0), 0o40755],
  ];
  const list = [];
  function add(name, data) {
    list.push(name);
    files.push(['tmp/builtin/optional/' + name, data]);
  }
  for (const [name, first, count] of extensions)
    add(name, iso.subarray(first * 2048, (first + count) * 2048));
  for (const name of ['flwm_topside.tcz', 'fluff.tcz']) add(name, input(name));
  files.push(['tmp/builtin/onboot.lst', Buffer.from(list.join('\n') + '\n')]);
  for (const name of ['bootsync.sh', 'background.sh', 'terminal.conf', 'session.sh']) {
    files.push(['opt/' + name, readFileSync(new URL(name, import.meta.url)), 0o100755]);
  }
  files.push(['opt/mint.png', landscape(false)], ['opt/dusk.png', landscape(true)]);
  files.push(['TRAILER!!!', Buffer.alloc(0), 0]);
  return {
    kernel: iso.subarray(13262848, 19112448),
    initrd: Buffer.concat([gunzipSync(iso.subarray(118784, 13261174)), archive(files)]),
  };
}
