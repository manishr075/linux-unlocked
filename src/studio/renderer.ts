import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { laptopScreen, legends, type Artwork } from './display';

const aspect = 1.12;
const radians = THREE.MathUtils.degToRad;

export async function decodeLaptop(data: ArrayBuffer) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(data, '');
  const hinge = scene.getObjectByName('Hinge');
  const display = scene.getObjectByName('Display');
  const keys = scene.getObjectByName('Keycaps');
  if (!hinge || !(display instanceof THREE.Mesh) || !(keys instanceof THREE.Mesh))
    throw new Error('Missing Framework Laptop 13 parts');
  return { scene, hinge, display, keys };
}

export type Laptop = Awaited<ReturnType<typeof decodeLaptop>>;

// The CAD origin sits on the hinge. Fit the eight outside corners of the
// deck and lid in perspective, including at the extremes of a drag.
function framing(camera: THREE.PerspectiveCamera, laptop: Laptop) {
  const ySlope = Math.tan(radians(camera.fov / 2)) * 0.9;
  const xSlope = ySlope * aspect * 1.04;
  const point = new THREE.Vector3();
  return (hover: number) => {
    let left = Infinity,
      right = -Infinity,
      bottom = Infinity,
      top = -Infinity;
    for (const part of [laptop.scene, laptop.hinge]) {
      for (const x of [-0.149, 0.149]) {
        for (const z of [0, 0.225]) {
          point.set(x, part === laptop.hinge ? 0.009 : -0.008, z);
          if (part === laptop.hinge) point.applyQuaternion(laptop.hinge.quaternion);
          point.applyQuaternion(laptop.scene.quaternion);
          left = Math.min(left, point.x - point.z * xSlope);
          right = Math.max(right, point.x + point.z * xSlope);
          bottom = Math.min(bottom, point.y - point.z * ySlope);
          top = Math.max(top, point.y + point.z * ySlope);
        }
      }
    }
    const distance = Math.max((right - left) / (2 * xSlope), (top - bottom) / (2 * ySlope));
    camera.position.set((left + right) / 2, (bottom + top) / 2 - hover, distance);
  };
}

export function createRenderer(canvas: HTMLCanvasElement, laptop: Laptop, art: Artwork) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: canvas.getContext('webgl2')!,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(23, aspect, 0.04, 3);
  const frame = framing(camera, laptop);
  const screen = laptopScreen(art);
  laptop.display.material.dispose();
  laptop.display.material = new THREE.MeshBasicMaterial({ map: screen.texture });
  const caps = laptop.keys.material;
  caps.color.set(0xffffff);
  caps.map = legends();
  caps.emissiveMap = caps.map;
  caps.emissive.setRGB(0.18, 0.18, 0.18);
  scene.add(laptop.scene);
  scene.add(new THREE.HemisphereLight(0xedf6ff, 0x9bb2ce, 1.45));
  function softbox(color: number, intensity: number, x: number, y: number, z: number) {
    const lamp = new THREE.DirectionalLight(color, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  softbox(0xfff6ea, 3.6, -4, 6, 3.85);
  softbox(0xc4ddff, 1.8, 2, 3, 5);
  softbox(0xb6f6e4, 2.0, 2, 1.5, -6);
  softbox(0xe8f3ff, 1.8, -5, 1, -3);
  // A soft reflection of the desktop near the hinge.
  const bounce = new THREE.PointLight(0xffcea3, 0.012, 0.34, 2);
  bounce.position.set(-0.05, 0.12, 0.025);
  laptop.scene.add(bounce);

  function draw(
    width: number,
    yaw: number,
    pitch: number,
    roll: number,
    lid: number,
    phase: number,
    hover: number,
  ) {
    if (canvas.width !== width || !canvas.height) renderer.setSize(width, Math.round(width / aspect), false);
    laptop.hinge.rotation.x = -radians(lid);
    laptop.scene.rotation.set(pitch, yaw, roll, 'ZXY');
    frame(hover);
    screen.show(phase);
    renderer.render(scene, camera);
  }

  function dispose() {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
    renderer.dispose();
  }
  return { draw, dispose };
}
