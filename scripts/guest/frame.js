// The parent owns downloads. This frame runs in an opaque origin with no fetch,
// storage, host drives, clipboard bridge, network relay or external devices.
'use strict';
const display = document.querySelector('#display');
const send = (type, value) => parent.postMessage({ channel: 'unlocked', type, value }, location.origin);
const actions = new Set([
  'files',
  'editor',
  'terminal',
  'monitor',
  'system',
  'read',
  'dusk',
  'mint',
  'check',
]);
const keys = {
  enter: [28, 156],
  backspace: [14, 142],
  save: [29, 31, 159, 157],
  interrupt: [29, 46, 174, 157],
  esc: [1, 129],
  tab: [15, 143],
  switch: [56, 15, 143, 184],
};
let machine,
  ready = false,
  paused = false,
  queue = Promise.resolve();
function fail() {
  send('error');
}
addEventListener('error', fail);
addEventListener('unhandledrejection', fail);

function boot({ wasm, snapshot }) {
  machine = new V86({
    wasm_fn: async (imports) => (await WebAssembly.instantiate(wasm, imports)).instance.exports,
    memory_size: 192 << 20,
    vga_memory_size: 8 << 20,
    initial_state: { buffer: snapshot },
    screen_container: display,
    disable_speaker: true,
    disable_mouse: true,
    net_device: { type: 'none' },
    autostart: true,
  });
  let line = '';
  machine.add_listener('serial0-output-byte', (byte) => {
    if (byte !== 10) {
      if (line.length < 96) line += String.fromCharCode(byte);
      return;
    }
    if (/^LIVE Linux [\w.-]+$/.test(line)) {
      ready = true;
      send('live', line.slice(5));
    }
    if (line === 'SAVED' || line === 'ORIGINAL') send('checked', line === 'SAVED');
    line = '';
  });
  machine.add_listener('emulator-started', () => {
    if (ready) {
      machine.serial0_send('ping\n');
      return;
    }
    // Let Xvesa synchronise its PS/2 packet reader after restoring the snapshot.
    for (let i = 0; i < 16; i++)
      setTimeout(() => machine.bus.send('mouse-delta', [i % 2 ? 1 : -1, 0]), i * 20);
    setTimeout(() => machine.serial0_send('ping\n'), 400);
  });
  setInterval(() => {
    if (ready && !paused) machine.serial0_send('ping\n');
  }, 10000);
}

addEventListener('message', (event) => {
  if (
    self.origin !== 'null' ||
    event.origin !== location.origin ||
    event.source !== parent ||
    event.data?.channel !== 'unlocked'
  )
    return;
  const { type, value } = event.data;
  if (type === 'boot' && !machine) return boot(value);
  if (!ready) return;
  if (type === 'pause') {
    paused = Boolean(value);
    queue = queue.then(() => (paused ? machine.stop() : machine.run()));
  }
  if (paused) return;
  if (type === 'zoom') {
    document.documentElement.classList.toggle('zoom', Boolean(value));
    document.body.scrollTo(0, 0);
  }
  if (type === 'action' && actions.has(value)) {
    // FLWM can move the pointer to the edge of a newly focused window.
    // Start near its centre when opening applications from the host controls.
    if (!['check', 'dusk', 'mint'].includes(value)) position(399, 299);
    queue = queue.then(() => machine.serial0_send(value + '\n'));
  }
  if (type === 'key' && Object.hasOwn(keys, value))
    queue = queue.then(() => machine.keyboard_send_scancodes(keys[value], 18));
  if (type === 'text' && typeof value === 'string' && /^[ -~]{1,160}$/.test(value))
    queue = queue.then(() => machine.keyboard_send_text(value, 25));
});

// X starts at the centre. With guest pointer acceleration turned off, convert
// CSS pixels to PS/2 motion, splitting large jumps into small signed deltas.
let x = 399,
  y = 299;
function move(event) {
  if (!ready || paused || !event.isPrimary) return;
  const rect = display.getBoundingClientRect();
  const tx = Math.max(0, Math.min(799, Math.floor(((event.clientX - rect.left) * 800) / rect.width)));
  const ty = Math.max(0, Math.min(599, Math.floor(((event.clientY - rect.top) * 600) / rect.height)));
  position(tx, ty);
}
function position(tx, ty) {
  while (x !== tx || y !== ty) {
    const dx = Math.max(-90, Math.min(90, tx - x)),
      dy = Math.max(-90, Math.min(90, ty - y));
    machine.bus.send('mouse-delta', [dx, -dy]);
    x += dx;
    y += dy;
  }
}
function buttons(value) {
  if (ready && !paused) machine.bus.send('mouse-click', [value & 1, (value >> 2) & 1, (value >> 1) & 1]);
}
// Let native touch scrolling pan the magnified desktop. A completed tap
// positions the Linux pointer before sending a distinct press and release.
display.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'touch') move(event);
});
display.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.pointerType === 'touch') return;
  event.preventDefault();
  window.focus();
  display.setPointerCapture(event.pointerId);
  move(event);
  buttons(event.buttons);
});
display.addEventListener('pointerup', (event) => {
  if (event.isPrimary) {
    move(event);
    if (event.pointerType === 'touch') {
      window.focus();
      setTimeout(() => buttons(1), 60);
      setTimeout(() => buttons(0), 135);
    } else buttons(event.buttons);
  }
});
display.addEventListener('pointercancel', () => buttons(0));
addEventListener('blur', () => buttons(0));
display.addEventListener('contextmenu', (event) => event.preventDefault());
display.addEventListener(
  'wheel',
  (event) => {
    if (!ready || paused || !document.hasFocus() || document.documentElement.classList.contains('zoom'))
      return;
    event.preventDefault();
    machine.bus.send('mouse-wheel', [-Math.sign(event.deltaY), 0]);
  },
  { passive: false },
);
addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Escape') {
      event.stopImmediatePropagation();
      event.preventDefault();
      send('release');
    }
  },
  true,
);
if (window !== parent && self.origin === 'null') send('ready');
