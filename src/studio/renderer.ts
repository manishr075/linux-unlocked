import * as THREE from 'three';
import { workstation } from './workstation';

export const aspect = 1.12;

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: canvas.getContext('webgl2')!,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new THREE.Scene();
  const view = new THREE.PerspectiveCamera(29, aspect, 0.1, 70);
  const pivot = new THREE.Group();
  const computer = workstation();
  pivot.add(computer.anchor);
  scene.add(pivot);
  scene.add(new THREE.HemisphereLight(0xfffdf7, 0x798277, 0.44));
  function softbox(color: number, intensity: number, x: number, y: number, z: number) {
    const lamp = new THREE.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  softbox(0xfff7e9, 3.6, -4, 6, 3.85);
  softbox(0xe7efff, 0.28, 2, 3, 5);
  softbox(0xceff7b, 1.72, 2, 1, -6);
  softbox(0xf1f7ff, 1.12, -5, 1, -3);

  function draw(
    width: number,
    yaw: number,
    pitch: number,
    roll: number,
    open: number,
    phase: number,
    hover = 0,
    time = 0,
  ) {
    const w = Math.round(width);
    if (canvas.width !== w) renderer.setSize(w, Math.round(w / aspect), false);
    computer.pose(open, phase, time);
    computer.anchor.position.set(0.275, -2.13 - open * 1.37, -0.85);
    pivot.rotation.set(pitch, yaw, roll, 'ZXY');
    pivot.position.y = hover;
    const side = Math.abs(Math.sin(yaw));
    const extra = Math.max(0, pitch - 0.315) * 7 + Math.max(0, side - 0.59) * 1.8;
    view.position.set(0, 0, 17.15 + open * 5.35 + extra);
    renderer.render(scene, view);
  }

  function dispose() {
    const textures = new Set<THREE.Texture>();
    const materials = new Set<THREE.Material>();
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        materials.add(obj.material);
        if (obj.material.map) textures.add(obj.material.map);
      }
    });
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
  }
  return { draw, dispose };
}
