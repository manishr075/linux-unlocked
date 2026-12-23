import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Corner = [width: number, height: number, radius: number, z: number, y?: number];

// Loft between rings to mould the monitor housing and the recessed, tapered bezel.
export function mould(...rings: Corner[]) {
  const vertices: number[] = [];
  const indices: number[] = [];
  const sides = 44;
  rings.forEach(([w, h, r, z, y = 0], i) => {
    for (let j = 0; j < sides; j++) {
      const quadrant = Math.floor(j / 11);
      const a = ((quadrant + (j % 11) / 10) * Math.PI) / 2;
      vertices.push(
        (quadrant === 0 || quadrant === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(a),
        y + (quadrant < 2 ? 1 : -1) * (h / 2 - r) + r * Math.sin(a),
        z,
      );
      if (!i) continue;
      const start = i * sides + j;
      const end = i * sides + ((j + 1) % sides);
      indices.push(start - sides, end - sides, start, end - sides, end, start);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function glass() {
  const g = new THREE.PlaneGeometry(1, 1, 56, 48);
  const attr = g.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const u = attr.getX(i) * 2,
      v = attr.getY(i) * 2;
    const x = u * (1.846 - 0.037 * v * v - 0.16 * Math.pow(v, 18));
    const y = v * (1.405 - 0.04 * u * u - 0.115 * Math.pow(u, 18));
    attr.setXYZ(i, x, 0.14 + y, 1.987 - 0.094 * u * u - 0.073 * v * v);
  }
  g.computeVertexNormals();
  return g;
}

export function part(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function block(
  group: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  radius = 0,
) {
  const shape = radius
    ? new RoundedBoxGeometry(w, h, d, radius > 0.05 ? 3 : 1, radius)
    : new THREE.BoxGeometry(w, h, d);
  return part(group, shape, mat, x, y, z);
}

export function cable(group: THREE.Group, mat: THREE.Material, points: number[][], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  part(group, new THREE.TubeGeometry(curve, Math.max(48, points.length * 2), radius, 8), mat);
}

// Static details on the same articulated part share one draw call per material.
export function batch(group: THREE.Group) {
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const child of [...group.children]) {
    if (!(child instanceof THREE.Mesh) || child.material.map) continue;
    child.updateMatrix();
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry;
    if (!g.hasAttribute('uv'))
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(child.matrix);
    const set = batches.get(child.material) ?? [];
    set.push(g);
    batches.set(child.material, set);
    group.remove(child);
    if (child.geometry !== g) child.geometry.dispose();
  }
  batches.forEach((geometries, mat) => {
    part(group, mergeGeometries(geometries), mat);
    geometries.forEach((g) => g.dispose());
  });
}
