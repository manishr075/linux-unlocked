import * as THREE from 'three';
import { batch, block, cable, glass, mould, part } from './geometry';
import { phosphor, texture } from './phosphor';

function plastic(color: number, shininess = 28) {
  const material = new THREE.MeshPhongMaterial({ color, shininess, specular: 0x262724 });
  // A fine mould texture fixed to the geometry, plus a grazing softbox reflection.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPoint = position;',
      );
    shader.fragmentShader =
      'varying vec3 localPoint;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        vec3 p = fract(floor(localPoint * 280.) * vec3(.1031, .1030, .0973));
        p += dot(p, p.yzx + 33.33);
        float grain = fract((p.x + p.y) * p.z) - .5;
        vec3 eye = normalize(vViewPosition);
        float edge = pow(1. - max(0., dot(normal, eye)), 3.);
        float light = smoothstep(-.65, .95, normal.x);
        outgoingLight *= (.91 + grain * .115);
        outgoingLight += vec3(.24,.34,.18) * edge * light;
        #include <opaque_fragment>
      `,
      );
  };
  return material;
}

function decal(
  group: THREE.Group,
  map: THREE.CanvasTexture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  return part(
    group,
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    x,
    y,
    z,
  );
}

function label(text: string, ink = '#32332c', background?: string) {
  return texture(512, 96, (c) => {
    if (background) {
      c.fillStyle = background;
      c.fillRect(0, 0, 512, 96);
    }
    c.font = 'bold 78px monospace';
    c.fillStyle = ink;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillText(text, 256, 52, 478);
  });
}

function shade(group: THREE.Group, w: number, d: number, y: number, z: number, opacity: number) {
  const map = texture(256, 256, (c) => {
    const falloff = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    falloff.addColorStop(0, 'rgba(0,0,0,' + opacity + ')');
    falloff.addColorStop(0.42, 'rgba(0,0,0,' + opacity * 0.75 + ')');
    falloff.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = falloff;
    c.fillRect(0, 0, 256, 256);
  });
  const surface = decal(group, map, w, d, 0, y, z);
  surface.rotation.x = -Math.PI / 2;
  return surface;
}

type Finish = ReturnType<typeof finishes>;
function finishes() {
  return {
    ivory: plastic(0xe8e5dc),
    shell: plastic(0xbab9af),
    edge: plastic(0x918e83),
    bevel: plastic(0x777469),
    joint: plastic(0x3d3d37),
    black: plastic(0x131614),
    graphite: plastic(0x303330),
    signal: plastic(0xc1fb4f),
    orange: plastic(0xff571c),
    led: new THREE.MeshBasicMaterial({ color: 0xcbff56 }),
    metal: plastic(0x9a9e92, 68),
  };
}

function enclosure(group: THREE.Group, f: Finish) {
  const { ivory, shell, joint, black, bevel, graphite, led } = f;
  // Rear tube cover, side slots and raised manufacturer's plate.
  part(
    group,
    mould(
      [2.98, 2.94, 0.17, -2.19],
      [3.12, 3.1, 0.22, -2.13],
      [3.18, 3.14, 0.24, -1.93],
      [3.22, 3.15, 0.24, -1.2],
      [4.12, 3.58, 0.25, -0.57],
      [4.39, 3.86, 0.27, -0.32],
      [4.39, 3.86, 0.27, 1.39],
      [4.35, 3.82, 0.25, 1.42],
    ),
    shell,
  );
  block(group, shell, 3.06, 3.02, 0.1, 0, 0, -2.16, 0.05);
  part(group, mould([4.335, 3.814, 0.247, 1.416], [4.335, 3.814, 0.247, 1.453]), joint);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const z = -0.16 + i * 0.087;
      block(group, joint, 0.013, 1.09, 0.044, side * 2.197, 0.965, z, 0.006);
      block(group, ivory, 0.012, 0.99, 0.01, side * 2.2, 0.965, z + 0.023);
      block(group, bevel, 0.012, 0.25, 0.042, side * 2.197, -1.36, z);
      block(group, joint, 1.36, 0.01, 0.046, side * 1.08, 1.932, z);
    }
    block(group, bevel, 0.015, 0.56, 0.93, side * 2.193, -0.465, 0.363, 0.006);
    const plate = texture(384, 228, (c) => {
      c.fillStyle = '#302f2b';
      c.fillRect(0, 0, 384, 228);
      c.fillStyle = '#e2ddc8';
      c.font = 'bold 54px monospace';
      c.fillText('LU—01', 20, 70);
      c.font = '21px monospace';
      c.fillText('LINUX UNLOCKED', 20, 110);
      for (let x = 20; x < 366; x += 7) c.fillRect(x, 147, (x % 5) + 1, 53);
    });
    decal(group, plate, 0.85, 0.5, side * 2.207, -0.465, 0.363).rotation.y = (side * Math.PI) / 2;
    for (let k = 0; k < 13; k++) {
      block(group, graphite, 0.72, 0.048, 0.013, side * 0.862, 0.945 - k * 0.102, -2.214);
    }
  }
  decal(group, label('SERIAL 0001', '#d8dacc', '#242521'), 1.25, 0.23, 0, -0.85, -2.22).rotation.y = Math.PI;

  // Continuous shell, with a chamfered lip around recessed glass.
  part(
    group,
    mould(
      [4.36, 3.84, 0.23, 1.445],
      [4.43, 3.9, 0.24, 1.48],
      [4.43, 3.9, 0.24, 1.96],
      [4.415, 3.885, 0.235, 2.015],
      [4.37, 3.84, 0.226, 2.052],
      [4.3, 3.77, 0.214, 2.066],
      [3.94, 3.085, 0.245, 2.066, 0.14],
      [3.875, 3.015, 0.225, 2.05, 0.14],
      [3.84, 2.98, 0.21, 2.01, 0.14],
    ),
    ivory,
  );
  part(
    group,
    mould([3.84, 2.98, 0.21, 2.01, 0.14], [3.66, 2.8, 0.24, 1.868, 0.14], [3.59, 2.73, 0.25, 1.84, 0.14]),
    f.edge,
  );
  part(
    group,
    mould([3.59, 2.73, 0.25, 1.84, 0.14], [3.5, 2.64, 0.27, 1.815, 0.14], [3.34, 2.46, 0.28, 1.784, 0.14]),
    joint,
  );
  block(group, black, 3.86, 2.92, 0.07, 0, 0.14, 1.74);
  const screen = new THREE.MeshBasicMaterial({ map: phosphor(0) });
  const sweep = { value: 0 };
  screen.onBeforeCompile = (shader) => {
    shader.uniforms.sweep = sweep;
    shader.fragmentShader =
      'uniform float sweep;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        float beam = 1. - smoothstep(.0,.072,abs(vMapUv.y - sweep));
        outgoingLight += beam * vec3(.006,.018,.003);
        #include <opaque_fragment>
      `,
      );
  };
  part(group, glass(), screen);
  // Front branding, inset status lamp, brightness wheel and buttons.
  decal(group, label('Linux Unlocked'), 1.19, 0.161, -1.09, -1.62, 2.075);
  for (let i = 0; i < 3; i++)
    block(
      group,
      [black, f.orange, f.signal][i],
      0.062,
      0.19,
      0.012,
      -1.905 + i * 0.077,
      -1.62,
      2.071,
    ).rotation.z = -0.25;
  for (let i = 0; i < 7; i++) block(group, joint, 0.044, 0.194, 0.009, 0.13 + i * 0.076, -1.62, 2.071, 0.003);
  block(group, joint, 0.505, 0.145, 0.016, 1.025, -1.625, 2.071, 0.008);
  for (let i = 0; i < 9; i++) block(group, bevel, 0.032, 0.1, 0.025, 0.825 + i * 0.05, -1.625, 2.088, 0.004);
  block(group, joint, 0.44, 0.23, 0.025, 1.704, -1.62, 2.075, 0.012);
  block(group, graphite, 0.392, 0.189, 0.082, 1.704, -1.615, 2.112, 0.028);
  block(group, led, 0.069, 0.026, 0.01, 1.81, -1.609, 2.156);
  return { screen, sweep };
}

function chassis(group: THREE.Group, lid: THREE.Group, f: Finish) {
  const { ivory, shell, edge, bevel, black, joint, graphite, led } = f;
  block(group, bevel, 4.52, 0.165, 3.74, 0, 0.084, 0.18, 0.05);
  block(group, shell, 4.95, 0.832, 4.04, 0, 0.566, 0.14, 0.071);
  block(group, joint, 4.87, 0.054, 3.96, 0, 0.983, 0.14, 0.024);
  block(lid, ivory, 4.95, 0.126, 4.035, 0, 1.07, 0.14, 0.056);
  block(group, ivory, 4.95, 0.965, 0.31, 0, 0.643, 2.171, 0.061);
  for (const side of [-1, 1]) {
    block(group, joint, 0.011, 0.84, 0.033, side * 2.477, 0.574, 1.99);
    for (let i = 0; i < 19; i++) {
      block(group, joint, 0.012, 0.45, 0.05, side * 2.477, 0.617, -1.535 + i * 0.095);
      block(group, ivory, 0.012, 0.45, 0.011, side * 2.479, 0.617, -1.506 + i * 0.095);
    }
    for (const z of [0.64, 1.71]) {
      part(
        group,
        new THREE.CylinderGeometry(0.059, 0.059, 0.025, 16),
        bevel,
        side * 2.47,
        0.65,
        z,
      ).rotation.z = Math.PI / 2;
      block(group, black, 0.012, 0.014, 0.082, side * 2.483, 0.65, z).rotation.x = 0.38;
    }
  }
  block(group, edge, 1.935, 0.64, 0.035, 1.215, 0.634, 2.33, 0.016);
  block(group, ivory, 1.864, 0.579, 0.035, 1.215, 0.634, 2.35, 0.017);
  // Disk drive with a spring-loaded shutter.
  block(group, bevel, 1.617, 0.159, 0.03, 1.213, 0.703, 2.375, 0.014);
  block(group, black, 1.552, 0.104, 0.027, 1.213, 0.703, 2.396, 0.013);
  block(group, graphite, 0.31, 0.135, 0.022, 1.773, 0.46, 2.37, 0.011);
  block(group, edge, 0.274, 0.088, 0.1, 1.774, 0.47, 2.413, 0.012);
  block(group, led, 0.072, 0.037, 0.022, 0.508, 0.457, 2.381);
  for (let i = 0; i < 14; i++) {
    block(group, joint, 0.048, 0.42, 0.014, -1.35 + i * 0.091, 0.617, 2.33, 0.006);
    block(group, ivory, 0.013, 0.418, 0.012, -1.318 + i * 0.091, 0.618, 2.333);
  }
  block(group, black, 0.481, 0.473, 0.024, -1.931, 0.626, 2.335, 0.012);
  block(group, f.orange, 0.391, 0.385, 0.114, -1.931, 0.626, 2.393, 0.04);
  decal(group, label('I', '#2d210c'), 0.42, 0.147, -1.931, 0.625, 2.456);
  block(group, joint, 0.122, 0.065, 0.018, -1.932, 0.961, 2.331);
  block(group, led, 0.088, 0.036, 0.018, -1.932, 0.961, 2.339);
  block(group, bevel, 4.37, 0.612, 0.032, 0, 0.572, -1.898, 0.014);
  for (let i = 0; i < 3; i++) {
    const x = -1.27 + i * 0.858;
    block(group, joint, 0.64, 0.382, 0.061, x, 0.58, -1.91, 0.025);
    block(group, black, 0.52, 0.255, 0.065, x, 0.58, -1.938, 0.022);
    for (let pin = 0; pin < 6; pin++)
      block(group, edge, 0.044, 0.07, 0.018, x - 0.19 + pin * 0.073, 0.575, -1.973);
  }
  block(group, black, 0.582, 0.511, 0.11, 1.54, 0.565, -1.951, 0.049);
  // Swivel base and contact shadows.
  shade(lid, 6.1, 5, 1.137, 0.16, 0.95);
  block(lid, joint, 3.46, 0.102, 2.8, 0, 1.188, 0.185, 0.045);
  block(lid, edge, 3.64, 0.167, 2.985, 0, 1.298, 0.185, 0.072);
  block(lid, bevel, 3.43, 0.085, 2.76, 0, 1.395, 0.185, 0.039);
}

function boardAssembly(group: THREE.Group, chip: THREE.Group, f: Finish) {
  const pcb = plastic(0x155445);
  const contacts = plastic(0xdaa442);
  block(group, pcb, 4.38, 0.11, 3.55, 0, 0, 0.14, 0.034);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      block(group, contacts, 0.12, 0.02, 0.037, 2.11 * side, 0.06, 0.13 + i * 0.1);
      block(group, f.black, 0.213, 0.171, 0.055, 1.82 * side, 0.131, 0.13 + i * 0.1);
    }
    for (let i = 0; i < 2; i++) {
      block(group, f.graphite, 0.17, 0.52, 2.34, side * (1.12 + i * 0.325), 0.309, 0.225, 0.025);
      block(group, f.led, 0.126, 0.045, 2.17, side * (1.12 + i * 0.325), 0.58, 0.225);
    }
    for (let i = 0; i < 7; i++)
      block(group, contacts, 0.043, 0.02, 1.1, side * (0.435 + i * 0.077), 0.062, 1.26);
    for (let i = 0; i < 9; i++) {
      part(
        group,
        new THREE.CylinderGeometry(0.135, 0.135, 0.281, 14),
        f.metal,
        side * (0.256 + i * 0.21),
        0.186,
        -1.316,
      );
    }
  }
  block(group, f.black, 1.54, 0.16, 1.54, 0, 0.12, 0.03, 0.02);
  block(group, contacts, 1.38, 0.075, 1.38, 0, 0.24, 0.03);
  block(chip, f.graphite, 1.3, 0.144, 1.3, 0, 0.36, 0.03, 0.05);
  block(chip, f.metal, 1.17, 0.085, 1.17, 0, 0.462, 0.03, 0.032);
  decal(chip, label('CPU'), 0.92, 0.262, 0, 0.51, 0.06).rotation.x = -Math.PI / 2;
  block(group, f.ivory, 0.57, 0.163, 0.32, 0, 0.14, 1.646);
}

function keyboard(group: THREE.Group, f: Finish) {
  const { ivory, shell, graphite, joint, black, signal, orange } = f;
  block(group, joint, 4.83, 0.115, 1.515, 0, 0.084, 0, 0.052);
  block(group, ivory, 5, 0.266, 1.68, 0, 0.222, 0, 0.08);
  block(group, black, 4.728, 0.026, 1.384, 0, 0.354, 0.035, 0.013);
  const rows = [
    ['esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '←'],
    ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'enter'],
    ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '↑', 'del'],
    ['ctrl', 'fn', 'alt', ' ', 'alt', 'ctrl', '←', '↓', '→'],
  ];
  const keyWidths: Record<string, number> = {
    tab: 1.45,
    caps: 1.82,
    enter: 2.22,
    shift: 2.21,
    ctrl: 1.44,
    fn: 1.19,
    alt: 1.4,
    ' ': 6.12,
  };
  const keymap = texture(1536, 460, (c) => {
    rows.forEach((row, i) => {
      const units = row.map((key, j) => (j === 13 && i === 0 ? 1.88 : (keyWidths[key] ?? 1)));
      const scale = 4.602 / units.reduce((sum, u) => sum + u, 0);
      let left = -2.301;
      row.forEach((key, j) => {
        const width = units[j] * scale;
        const x = left + width / 2,
          z = (i - 2) * 0.269 + 0.035;
        left += width;
        const dark = key.length > 1 || ['←', '↑', '→', '↓'].includes(key);
        const mat =
          key === 'esc' ? orange : key === 'enter' ? signal : dark ? graphite : i === 0 ? shell : ivory;
        block(group, mat, width - 0.024, 0.157, 0.244, x, 0.438, z, 0.023);
        c.fillStyle = mat === graphite ? '#dedfce' : '#363730';
        c.font = 'bold 29px monospace';
        c.textAlign = 'center';
        c.fillText(key, (x / 4.602 + 0.5) * 1536, ((z - 0.035) / 1.38) * 460 + 239, width * 290);
      });
    });
  });
  decal(group, keymap, 4.602, 1.38, 0, 0.52, 0.035).rotation.x = -Math.PI / 2;
}

export function workstation() {
  const anchor = new THREE.Group();
  const tube = new THREE.Group(),
    base = new THREE.Group(),
    lid = new THREE.Group();
  const board = new THREE.Group(),
    chip = new THREE.Group(),
    keys = new THREE.Group();
  const f = finishes();
  const { screen, sweep } = enclosure(tube, f);
  chassis(base, lid, f);
  boardAssembly(board, chip, f);
  keyboard(keys, f);
  // Looped keyboard cable exits the back edge of the keyboard.
  cable(
    base,
    f.black,
    [
      [1.81, 0.24, 3.12],
      [2.4, 0.25, 3.02],
      [2.86, 0.13, 2.54],
      [3.04, 0.128, 1.72],
      [3.01, 0.16, 0.89],
      [2.98, 0.18, -0.42],
      [2.69, 0.21, -1.96],
      [2.34, 0.275, -2.27],
      [1.54, 0.55, -2.22],
      [1.54, 0.55, -1.87],
    ],
    0.061,
  );
  for (const part of [tube, base, lid, keys, board, chip]) {
    batch(part);
    anchor.add(part);
  }
  const shadow = shade(anchor, 8.4, 9.4, -0.025, 0.71, 0.96);
  const keyShadow = shade(anchor, 7.16, 2.64, -0.02, 3.81, 0.84);
  let activePhase = 0;
  function pose(open: number, phase: number, time = 0) {
    sweep.value = 1.2 - ((time * 0.27) % 1.4);
    if (activePhase !== phase) {
      screen.map?.dispose();
      screen.map = phosphor(phase);
      activePhase = phase;
    }
    tube.position.y = 3.39 + 2.58 * open;
    lid.position.y = 2.58 * open;
    board.position.y = 0.39 + 1.29 * open;
    chip.position.y = board.position.y + 0.645 * open;
    board.visible = chip.visible = open > 0.016;
    keys.position.set(-0.125, 0.053, 3.787);
    keys.rotation.set(0.084, -0.019, 0);
    shadow.position.x = 0.1;
    keyShadow.position.x = -0.125;
  }
  pose(0, 0);
  return { anchor, pose };
}
