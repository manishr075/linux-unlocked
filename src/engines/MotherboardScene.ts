import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HARDWARE_COMPONENTS } from '../data/hardware';
import { detectWebGLCapability } from '../utils/webglProbe';

export type CameraPreset = 'isometric' | 'top' | 'side' | 'reset';
export type HardwareAlertLevel = 'normal' | 'ok' | 'caution' | 'blocker';
export type WorkloadProfile = 'idle' | 'container-build' | 'gaming-shader' | 'nousb-toram';

export interface ProjectedAnchor {
  id: string;
  xPercent: number;
  yPercent: number;
  visible: boolean;
}

export interface MotherboardSceneCallbacks {
  onSelectComponent: (componentId: string) => void;
  onHoverComponent: (componentId: string | null) => void;
  onProjectAnchors?: (anchors: ProjectedAnchor[]) => void;
  onContextLost?: () => void;
}

const SCRATCH_VEC3 = new THREE.Vector3();
const SCRATCH_TARGET = new THREE.Vector3();
const SCRATCH_MAT4 = new THREE.Matrix4();
const SCRATCH_QUAT = new THREE.Quaternion();
const SCRATCH_SCALE = new THREE.Vector3(1, 1, 1);

function createPcbAlbedoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep charcoal-graphite matte solder mask
  ctx.fillStyle = '#121720';
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine CAD silkscreen grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Subtle etched copper bus traces
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.24)';
  ctx.lineWidth = 2;
  const busPaths: Array<Array<[number, number]>> = [
    [
      [420, 340],
      [620, 340],
      [660, 300],
      [760, 300],
    ],
    [
      [420, 360],
      [630, 360],
      [670, 320],
      [760, 320],
    ],
    [
      [420, 380],
      [640, 380],
      [680, 340],
      [760, 340],
    ],
    [
      [400, 460],
      [400, 620],
      [480, 700],
      [720, 700],
    ],
    [
      [380, 460],
      [380, 635],
      [470, 720],
      [720, 720],
    ],
    [
      [330, 350],
      [210, 350],
      [150, 290],
      [150, 180],
    ],
  ];
  for (const pts of busPaths) {
    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // Solder pads & mounting rings
  ctx.fillStyle = '#C8A45D';
  const mountPts = [
    [64, 64],
    [512, 64],
    [960, 64],
    [64, 512],
    [512, 512],
    [960, 512],
    [64, 960],
    [512, 960],
    [960, 960],
  ];
  for (const [x, y] of mountPts) {
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0A0C10';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C8A45D';
  }

  // Silkscreen reference markings
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.font = '600 18px monospace';
  ctx.fillText('ATX-LU64 REV 2.4', 70, 920);
  ctx.fillText('PCIe 5.0 x16  //  DDR5 DUAL-CH', 480, 920);
  ctx.fillText('M.2_NVME_0', 485, 590);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 112 + Math.floor((Math.sin(y * 0.7) * 0.5 + Math.cos(y * 2.3) * 0.5) * 28);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

export class MotherboardSceneEngine {
  private container: HTMLElement;
  private callbacks: MotherboardSceneCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private isSoftwareGl = false;
  private prefersReducedMotion = false;
  private disposed = false;
  private isVisible = true;
  private intersectionObserver?: IntersectionObserver;
  private resizeObserver?: ResizeObserver;

  private componentGroups = new Map<
    string,
    {
      group: THREE.Group;
      baseY: number;
      explodedY: number;
      highlightMats: THREE.MeshStandardMaterial[];
      anchor: [number, number, number];
      wireframes: THREE.LineSegments[];
    }
  >();
  private boardRoot = new THREE.Group();
  private interactables: THREE.Object3D[] = [];
  private signalPulses?: THREE.InstancedMesh;
  private busShaderMat?: THREE.ShaderMaterial;
  private signalCurves: THREE.CatmullRomCurve3[] = [];
  private fanRotors: THREE.Group[] = [];
  private solidMeshes: THREE.Mesh[] = [];
  private blueprintMode = false;
  private signalBoost = false;
  private needsIdleRender = true;
  private parallaxTarget = { x: 0, y: 0 };
  private parallaxCurrent = { x: 0, y: 0 };

  private explodedTarget = 0;
  private explodedCurrent = 0;
  private selectedId = 'cpu';
  private hoveredId: string | null = null;
  private componentAlerts: Record<string, HardwareAlertLevel> = {};
  private workloadProfile: WorkloadProfile = 'idle';
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private lastHoverRaycast = 0;
  private pointerDownPos = { x: 0, y: 0 };

  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsedTime = 0;
  private renderBusy = false;
  private renderDirty = false;

  private textures: THREE.Texture[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  constructor(container: HTMLElement, callbacks: MotherboardSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  public init(): boolean {
    const probe = detectWebGLCapability();
    if (!probe.available) {
      return false;
    }
    this.isSoftwareGl = probe.isSoftwareGl;

    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x09090b);
    this.scene.fog = new THREE.FogExp2(0x09090b, 0.042);

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    this.camera.position.set(5.4, 4.3, 5.8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    // Studio environment map on all devices for realistic metallic highlights
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.textures.push(envTex);
    pmremGenerator.dispose();

    // Warm/cool 3-point CAD studio lighting
    const hemiLight = new THREE.HemisphereLight(0x9ec5fe, 0x161b26, 0.72);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.0);
    keyLight.position.set(6, 9, 5);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      const d = 5.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
    rimLight.position.set(-6, 4.5, -5.5);
    this.scene.add(rimLight);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.45, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 3.6;
    this.controls.maxDistance = 13.5;
    this.controls.maxPolarAngle = Math.PI / 2.08;
    this.controls.autoRotate = !this.isSoftwareGl && !this.prefersReducedMotion;
    this.controls.autoRotateSpeed = 0.42;

    this.controls.addEventListener('start', () => {
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.controls.autoRotate = false;
      this.needsIdleRender = true;
    });
    this.controls.addEventListener('change', () => {
      this.needsIdleRender = true;
      if (this.isSoftwareGl) this.requestRender();
    });

    this.scene.add(this.boardRoot);
    this.buildHardwareAssembly();
    this.applyComponentHighlight();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
      this.projectAnchorsToHud();
      this.startLoop();
    } else {
      this.requestRender();
    }

    return true;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private registerComponent(
    id: string,
    group: THREE.Group,
    highlightMats: THREE.MeshStandardMaterial[],
    proxyBox: { w: number; h: number; d: number; x: number; y: number; z: number },
  ) {
    const spec = HARDWARE_COMPONENTS.find((c) => c.id === id);
    const explodedY = spec?.explodedY ?? 0.5;
    const anchor = spec?.anchor ?? [0, 0.25, 0];
    const baseY = group.position.y;
    group.userData.componentId = id;

    // Build CAD blueprint wireframe edges for X-Ray Blueprint toggle
    const wireframes: THREE.LineSegments[] = [];
    const edgeColor = id === 'bus' ? 0x60a5fa : id === 'cpu' ? 0x93c5fd : 0x38bdf8;
    const edgeMat = this.trackMat(
      new THREE.LineBasicMaterial({
        color: edgeColor,
        transparent: true,
        opacity: 0.72,
      }),
    );

    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        this.solidMeshes.push(child);
        if (child.geometry && !(child instanceof THREE.InstancedMesh)) {
          const edgesGeo = this.trackGeo(new THREE.EdgesGeometry(child.geometry, 26));
          const seg = new THREE.LineSegments(edgesGeo, edgeMat);
          seg.position.copy(child.position);
          seg.rotation.copy(child.rotation);
          seg.scale.copy(child.scale);
          seg.visible = false;
          wireframes.push(seg);
        }
      }
    });
    for (const seg of wireframes) {
      group.add(seg);
    }

    // Invisible simplified raycast proxy for fast, accurate picking
    const proxy = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(proxyBox.w, proxyBox.h, proxyBox.d)),
      this.trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    proxy.position.set(proxyBox.x, proxyBox.y, proxyBox.z);
    proxy.userData.componentId = id;
    group.add(proxy);
    this.interactables.push(proxy);

    this.componentGroups.set(id, {
      group,
      baseY,
      explodedY,
      highlightMats,
      anchor,
      wireframes,
    });
    this.boardRoot.add(group);
  }

  private buildHardwareAssembly() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const pcbTex = createPcbAlbedoTexture(maxAniso);
    const brushedBump = createBrushedMetalBumpTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();
    this.textures.push(pcbTex, brushedBump, contactShadowTex);

    // Subtle workbench contact shadow disc + precision CAD grid floor
    const shadowPlane = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(5.6, 40)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.22;
    this.scene.add(shadowPlane);

    const gridFloor = new THREE.GridHelper(16, 24, 0x27272a, 0x161618);
    gridFloor.position.y = -0.235;
    if (Array.isArray(gridFloor.material)) {
      gridFloor.material.forEach((m) => this.trackMat(m));
    } else {
      this.trackMat(gridFloor.material);
    }
    this.trackGeo(gridFloor.geometry);
    this.scene.add(gridFloor);

    const ringGeo = this.trackGeo(new THREE.RingGeometry(4.15, 4.18, 72));
    const ringMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x52525b,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
      }),
    );
    const cadRing = new THREE.Mesh(ringGeo, ringMat);
    cadRing.rotation.x = -Math.PI / 2;
    cadRing.position.y = -0.228;
    this.scene.add(cadRing);

    // 1. ATX PCB GROUP (Multi-part beveled PCB + standoffs + chipset heatsink + 24-pin ATX header + capacitors)
    const pcbGroup = new THREE.Group();
    const pcbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pcbTex,
        roughness: 0.72,
        metalness: 0.14,
      }),
    );
    const pcbShape = createRoundedRectShape(5.2, 4.4, 0.12);
    const pcbGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(pcbShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      }),
    );
    pcbGeo.rotateX(-Math.PI / 2);
    // Normalize UVs onto top face
    const posAttr = pcbGeo.attributes.position;
    const uvArr = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvArr[i * 2] = (posAttr.getX(i) + 2.6) / 5.2;
      uvArr[i * 2 + 1] = 1 - (posAttr.getZ(i) + 2.2) / 4.4;
    }
    pcbGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

    const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
    pcbMesh.receiveShadow = true;
    pcbMesh.castShadow = true;
    pcbGroup.add(pcbMesh);

    // 9 Brass mounting standoffs via InstancedMesh
    const standoffGeo = this.trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 6));
    const brassMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.88 }),
    );
    const standoffs = new THREE.InstancedMesh(standoffGeo, brassMat, 9);
    const sx = [-2.25, 0, 2.25];
    const sz = [-1.85, 0, 1.85];
    let sIdx = 0;
    for (const x of sx) {
      for (const z of sz) {
        SCRATCH_VEC3.set(x, -0.1, z);
        SCRATCH_MAT4.compose(SCRATCH_VEC3, SCRATCH_QUAT, SCRATCH_SCALE);
        standoffs.setMatrixAt(sIdx++, SCRATCH_MAT4);
      }
    }
    standoffs.computeBoundingSphere();
    pcbGroup.add(standoffs);

    // 24-pin ATX power header + PCH Chipset Heatsink
    const darkPlasticMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.65, metalness: 0.1 }),
    );
    const atxHeader = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.24, 0.26, 1.15)), darkPlasticMat);
    atxHeader.position.set(2.32, 0.22, -0.2);
    pcbGroup.add(atxHeader);

    const chipsetMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x263143,
        roughness: 0.32,
        metalness: 0.78,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );
    const pchBlock = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.95, 0.16, 0.85)), chipsetMat);
    pchBlock.position.set(1.55, 0.18, 1.15);
    pcbGroup.add(pchBlock);

    // Row of solid-state SMD audio capacitors
    const capGeo = this.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12));
    const capMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 }),
    );
    for (let i = 0; i < 6; i++) {
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(-2.22, 0.19, 0.55 + i * 0.22);
      pcbGroup.add(cap);
    }

    this.registerComponent('pcb', pcbGroup, [pcbMat, chipsetMat], {
      w: 5.2,
      h: 0.24,
      d: 4.4,
      x: 0,
      y: 0.08,
      z: 0,
    });

    // 2. CPU PACKAGE & BRUSHED IHS GROUP
    const cpuGroup = new THREE.Group();
    cpuGroup.position.set(-0.35, 0.12, -0.65);

    const socketFrameMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2a3241, roughness: 0.45, metalness: 0.65 }),
    );
    const socketBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.18, 0.08, 1.18)), socketFrameMat);
    socketBase.position.y = 0.04;
    cpuGroup.add(socketBase);

    const substrateMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x164e3b, roughness: 0.62, metalness: 0.18 }),
    );
    const substrate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.96, 0.07, 0.96)), substrateMat);
    substrate.position.y = 0.11;
    cpuGroup.add(substrate);

    // Beveled brushed-nickel IHS
    const ihsShape = createRoundedRectShape(0.8, 0.8, 0.08);
    const ihsGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(ihsShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      }),
    );
    ihsGeo.rotateX(-Math.PI / 2);
    const ihsMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbe3ee,
        roughness: 0.22,
        metalness: 0.92,
        clearcoat: 0.25,
        bumpMap: brushedBump,
        bumpScale: 0.01,
      }),
    );
    const ihsMesh = new THREE.Mesh(ihsGeo, ihsMat);
    ihsMesh.position.y = 0.15;
    ihsMesh.castShadow = true;
    cpuGroup.add(ihsMesh);

    // Retention arm lever
    const leverCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.64, 0.09, -0.52),
      new THREE.Vector3(0.64, 0.09, 0.56),
      new THREE.Vector3(0.45, 0.12, 0.62),
    ]);
    const lever = new THREE.Mesh(
      this.trackGeo(new THREE.TubeGeometry(leverCurve, 12, 0.022, 8, false)),
      capMat,
    );
    cpuGroup.add(lever);

    this.registerComponent('cpu', cpuGroup, [ihsMat, socketFrameMat], {
      w: 1.25,
      h: 0.36,
      d: 1.25,
      x: 0,
      y: 0.18,
      z: 0,
    });

    // 3. VRM FINNED HEATSINK & COPPER HEATPIPES GROUP
    const vrmGroup = new THREE.Group();
    vrmGroup.position.set(-0.35, 0.12, -1.62);

    const vrmAnodizedMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2c3648,
        roughness: 0.34,
        metalness: 0.84,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );
    const copperMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97745, roughness: 0.24, metalness: 0.93 }),
    );

    const vrmTopBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.15, 0.18, 0.48)), vrmAnodizedMat);
    vrmTopBase.position.set(0, 0.22, 0);
    vrmTopBase.castShadow = true;
    vrmGroup.add(vrmTopBase);

    // 14 extruded cooling fins via InstancedMesh
    const finGeo = this.trackGeo(new THREE.BoxGeometry(0.05, 0.34, 0.5));
    const fins = new THREE.InstancedMesh(finGeo, vrmAnodizedMat, 14);
    for (let i = 0; i < 14; i++) {
      SCRATCH_VEC3.set(-0.98 + i * 0.15, 0.36, 0);
      SCRATCH_MAT4.compose(SCRATCH_VEC3, SCRATCH_QUAT, SCRATCH_SCALE);
      fins.setMatrixAt(i, SCRATCH_MAT4);
    }
    fins.computeBoundingSphere();
    vrmGroup.add(fins);

    // Power chokes beside VRM
    const chokeGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.14));
    const chokeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3f4859, roughness: 0.58, metalness: 0.4 }),
    );
    for (let i = 0; i < 8; i++) {
      const choke = new THREE.Mesh(chokeGeo, chokeMat);
      choke.position.set(-0.88 + i * 0.25, 0.08, 0.36);
      vrmGroup.add(choke);
    }

    // L-shaped copper heatpipe bridging top & side VRM
    const heatpipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 0.34, 0),
      new THREE.Vector3(-0.95, 0.34, 0),
      new THREE.Vector3(-1.28, 0.34, 0.28),
      new THREE.Vector3(-1.28, 0.34, 1.35),
    ]);
    const heatpipe = new THREE.Mesh(
      this.trackGeo(new THREE.TubeGeometry(heatpipeCurve, 24, 0.048, 10, false)),
      copperMat,
    );
    vrmGroup.add(heatpipe);

    const vrmSideBlock = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.42, 0.44, 1.25)), vrmAnodizedMat);
    vrmSideBlock.position.set(-1.28, 0.24, 0.92);
    vrmGroup.add(vrmSideBlock);

    this.registerComponent('vrm', vrmGroup, [vrmAnodizedMat, copperMat], {
      w: 2.6,
      h: 0.56,
      d: 1.55,
      x: -0.2,
      y: 0.28,
      z: 0.45,
    });

    // 4. 4x DDR5 DIMM MODULES GROUP
    const ramGroup = new THREE.Group();
    ramGroup.position.set(1.22, 0.12, -0.68);

    const ramBodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1c2331,
        roughness: 0.35,
        metalness: 0.78,
        bumpMap: brushedBump,
        bumpScale: 0.006,
      }),
    );
    const ramAccentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        emissive: 0x2563eb,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.2,
      }),
    );

    for (let i = 0; i < 4; i++) {
      const xOffset = (i - 1.5) * 0.26;
      const slot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.11, 0.12, 1.88)), darkPlasticMat);
      slot.position.set(xOffset, 0.06, 0);
      ramGroup.add(slot);

      const stick = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.085, 0.62, 1.78)), ramBodyMat);
      stick.position.set(xOffset, 0.4, 0);
      stick.castShadow = true;
      ramGroup.add(stick);

      const spine = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.06, 1.74)), ramAccentMat);
      spine.position.set(xOffset, 0.73, 0);
      ramGroup.add(spine);

      // Gold contact notch detail
      const latchTop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.12, 0.16, 0.08)), brassMat);
      latchTop.position.set(xOffset, 0.14, -0.95);
      ramGroup.add(latchTop);
    }

    this.registerComponent('ram', ramGroup, [ramBodyMat, ramAccentMat], {
      w: 1.15,
      h: 0.8,
      d: 1.98,
      x: 0,
      y: 0.4,
      z: 0,
    });

    // 5. DUAL-FAN PCIe x16 GPU GROUP
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(-0.22, 0.12, 1.15);

    const pcieSlot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.15, 0.14, 0.18)), capMat);
    pcieSlot.position.set(-0.25, 0.07, 0);
    gpuGroup.add(pcieSlot);

    const gpuShroudMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a202c,
        roughness: 0.42,
        metalness: 0.62,
        bumpMap: brushedBump,
        bumpScale: 0.006,
      }),
    );
    const gpuBackplateMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b3547,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );

    // Main GPU chassis + backplate + side copper fin stack + 12VHPWR connector
    const gpuBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.45, 0.76, 0.56)), gpuShroudMat);
    gpuBody.position.set(0.15, 0.52, 0);
    gpuBody.castShadow = true;
    gpuGroup.add(gpuBody);

    const gpuBackplate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.46, 0.77, 0.06)), gpuBackplateMat);
    gpuBackplate.position.set(0.15, 0.52, -0.3);
    gpuGroup.add(gpuBackplate);

    const gpuStripe = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.1, 0.055, 0.05)), ramAccentMat);
    gpuStripe.position.set(0.15, 0.91, 0.24);
    gpuGroup.add(gpuStripe);

    const gpuPipe = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 3.1, 10)),
      copperMat,
    );
    gpuPipe.rotation.z = Math.PI / 2;
    gpuPipe.position.set(0.15, 0.88, -0.1);
    gpuGroup.add(gpuPipe);

    // Dual 9-blade axial fans
    const fanBladeGeo = this.trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.08));
    const fanHubGeo = this.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 16));
    const fanRimGeo = this.trackGeo(new THREE.TorusGeometry(0.32, 0.028, 8, 24));
    const fanMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.3 }),
    );

    for (const fx of [-0.62, 0.92]) {
      const rim = new THREE.Mesh(fanRimGeo, gpuBackplateMat);
      rim.position.set(fx, 0.52, 0.29);
      gpuGroup.add(rim);

      const rotor = new THREE.Group();
      rotor.position.set(fx, 0.52, 0.285);
      const hub = new THREE.Mesh(fanHubGeo, capMat);
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);
      for (let b = 0; b < 9; b++) {
        const angle = (b / 9) * Math.PI * 2;
        const blade = new THREE.Mesh(fanBladeGeo, fanMat);
        blade.position.set(Math.cos(angle) * 0.17, Math.sin(angle) * 0.17, 0);
        blade.rotation.z = angle;
        blade.rotation.x = 0.42;
        rotor.add(blade);
      }
      gpuGroup.add(rotor);
      this.fanRotors.push(rotor);
    }

    this.registerComponent('gpu', gpuGroup, [gpuShroudMat, gpuBackplateMat], {
      w: 3.55,
      h: 0.92,
      d: 0.72,
      x: 0.15,
      y: 0.5,
      z: 0,
    });

    // 6. M.2 NVMe SSD GROUP
    const nvmeGroup = new THREE.Group();
    nvmeGroup.position.set(-0.22, 0.12, 0.34);

    const nvmePcbMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x10253f, roughness: 0.6, metalness: 0.2 }),
    );
    const nvmeShieldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.26,
        metalness: 0.88,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );

    const nvmePort = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.42)), darkPlasticMat);
    nvmePort.position.set(-0.78, 0.06, 0);
    nvmeGroup.add(nvmePort);

    const nvmeBoard = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.45, 0.04, 0.38)), nvmePcbMat);
    nvmeBoard.position.set(0, 0.08, 0);
    nvmeGroup.add(nvmeBoard);

    const nvmeShield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.36, 0.09, 0.36)), nvmeShieldMat);
    nvmeShield.position.set(0.02, 0.14, 0);
    nvmeShield.castShadow = true;
    nvmeGroup.add(nvmeShield);

    const nvmeScrew = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10)), brassMat);
    nvmeScrew.position.set(0.75, 0.09, 0);
    nvmeGroup.add(nvmeScrew);

    this.registerComponent('nvme', nvmeGroup, [nvmeShieldMat, nvmePcbMat], {
      w: 1.75,
      h: 0.26,
      d: 0.48,
      x: 0,
      y: 0.12,
      z: 0,
    });

    // 7. REAR I/O SHROUD & PORT STACK GROUP
    const ioGroup = new THREE.Group();
    ioGroup.position.set(-2.22, 0.12, -0.78);

    const ioShroudMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x222b3a,
        roughness: 0.36,
        metalness: 0.72,
        bumpMap: brushedBump,
        bumpScale: 0.007,
      }),
    );
    const ioCover = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.62, 0.72, 2.05)), ioShroudMat);
    ioCover.position.set(0, 0.38, 0);
    ioCover.castShadow = true;
    ioGroup.add(ioCover);

    // Metallic USB / RJ45 ports protruding cleanly on outer edge
    for (let i = 0; i < 4; i++) {
      const port = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.34, 0.32)), capMat);
      port.position.set(-0.28, 0.28, -0.68 + i * 0.45);
      ioGroup.add(port);
    }
    // Dual gold Wi-Fi SMA coaxial posts
    for (const zOff of [-0.88, -0.72]) {
      const sma = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 10)), brassMat);
      sma.rotation.z = Math.PI / 2;
      sma.position.set(-0.38, 0.56, zOff);
      ioGroup.add(sma);
    }

    this.registerComponent('io', ioGroup, [ioShroudMat], {
      w: 0.82,
      h: 0.78,
      d: 2.1,
      x: -0.05,
      y: 0.39,
      z: 0,
    });

    // 8. ANIMATED PCIe / KERNEL-BUS SIGNAL PATHWAYS GROUP
    const busGroup = new THREE.Group();
    busGroup.position.set(0, 0.145, 0);

    const busMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.6,
        roughness: 0.25,
        metalness: 0.5,
      }),
    );

    const paths: Array<THREE.Vector3[]> = [
      // CPU -> DDR5 RAM
      [
        new THREE.Vector3(0.2, 0.02, -0.65),
        new THREE.Vector3(0.65, 0.02, -0.65),
        new THREE.Vector3(0.95, 0.02, -0.65),
      ],
      // CPU -> M.2 NVMe
      [
        new THREE.Vector3(-0.35, 0.02, -0.1),
        new THREE.Vector3(-0.35, 0.02, 0.12),
        new THREE.Vector3(-0.35, 0.02, 0.34),
      ],
      // CPU -> PCIe x16 GPU
      [
        new THREE.Vector3(-0.55, 0.02, -0.1),
        new THREE.Vector3(-0.55, 0.02, 0.55),
        new THREE.Vector3(-0.55, 0.02, 1.05),
      ],
      // CPU -> Rear I/O
      [
        new THREE.Vector3(-0.92, 0.02, -0.65),
        new THREE.Vector3(-1.45, 0.02, -0.65),
        new THREE.Vector3(-1.85, 0.02, -0.78),
      ],
    ];

    this.busShaderMat = this.trackMat(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uBoost: { value: 0 },
          uBlueprint: { value: 0 },
          uSelected: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uBoost;
          uniform float uBlueprint;
          uniform float uSelected;
          void main() {
            float speed = 1.6 + uBoost * 2.4;
            float wave = 0.5 + 0.5 * sin((vUv.x * 14.0 - uTime * speed) * 3.14159265);
            float pulse = smoothstep(0.62, 0.99, wave);
            vec3 baseCol = mix(vec3(0.145, 0.388, 0.922), vec3(0.220, 0.741, 0.973), uBlueprint);
            vec3 pulseCol = vec3(0.878, 0.949, 0.996);
            float alpha = 0.28 + 0.52 * pulse + 0.18 * uBoost + 0.16 * uSelected;
            vec3 col = mix(baseCol, pulseCol, pulse * (0.65 + 0.35 * uBoost));
            gl_FragColor = vec4(col, min(alpha, 0.95));
          }
        `,
      }),
    );

    this.signalCurves = paths.map((pts) => new THREE.CatmullRomCurve3(pts));
    for (const curve of this.signalCurves) {
      const tube = new THREE.Mesh(
        this.trackGeo(new THREE.TubeGeometry(curve, 20, 0.02, 6, false)),
        busMat,
      );
      busGroup.add(tube);

      const pulseSheath = new THREE.Mesh(
        this.trackGeo(new THREE.TubeGeometry(curve, 24, 0.031, 8, false)),
        this.busShaderMat,
      );
      busGroup.add(pulseSheath);
    }

    // Animated signal packets (InstancedMesh)
    const packetGeo = this.trackGeo(new THREE.SphereGeometry(0.048, 10, 10));
    const packetMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: 0x93c5fd }),
    );
    const totalPackets = this.signalCurves.length * 3;
    this.signalPulses = new THREE.InstancedMesh(packetGeo, packetMat, totalPackets);
    this.signalPulses.frustumCulled = false;
    busGroup.add(this.signalPulses);
    this.updateSignalPulses(0.15);

    this.registerComponent('bus', busGroup, [busMat], {
      w: 2.8,
      h: 0.12,
      d: 1.9,
      x: -0.4,
      y: 0.04,
      z: 0.1,
    });
  }

  private updateSignalPulses(elapsed: number) {
    if (this.busShaderMat) {
      this.busShaderMat.uniforms.uTime.value = elapsed;
    }
    if (!this.signalPulses) return;
    const speedMult =
      this.workloadProfile === 'gaming-shader'
        ? 1.45
        : this.workloadProfile === 'container-build'
          ? 1.15
          : this.workloadProfile === 'nousb-toram'
            ? 1.25
            : 0.42;
    const speed = this.signalBoost ? Math.max(0.95, speedMult) : speedMult;
    const scaleVal = this.signalBoost || this.workloadProfile !== 'idle' ? 1.35 : 1;
    SCRATCH_SCALE.set(scaleVal, scaleVal, scaleVal);
    let idx = 0;
    for (let c = 0; c < this.signalCurves.length; c++) {
      const curve = this.signalCurves[c];
      for (let p = 0; p < 3; p++) {
        const t = (elapsed * speed + c * 0.17 + p * 0.33) % 1;
        curve.getPointAt(t, SCRATCH_VEC3);
        SCRATCH_MAT4.compose(SCRATCH_VEC3, SCRATCH_QUAT, SCRATCH_SCALE);
        this.signalPulses.setMatrixAt(idx++, SCRATCH_MAT4);
      }
    }
    SCRATCH_SCALE.set(1, 1, 1);
    this.signalPulses.instanceMatrix.needsUpdate = true;
  }

  private projectAnchorsToHud() {
    if (!this.callbacks.onProjectAnchors) return;
    this.boardRoot.updateMatrixWorld(true);
    const anchors: ProjectedAnchor[] = [];
    this.componentGroups.forEach((entry, id) => {
      SCRATCH_VEC3.set(
        entry.anchor[0],
        entry.anchor[1] - entry.baseY,
        entry.anchor[2],
      ).applyMatrix4(entry.group.matrixWorld);
      SCRATCH_VEC3.project(this.camera);
      const visible =
        SCRATCH_VEC3.z >= -1 &&
        SCRATCH_VEC3.z <= 1 &&
        SCRATCH_VEC3.x >= -0.9 &&
        SCRATCH_VEC3.x <= 0.9 &&
        SCRATCH_VEC3.y >= -0.68 &&
        SCRATCH_VEC3.y <= 0.72;
      anchors.push({
        id,
        xPercent: (SCRATCH_VEC3.x * 0.5 + 0.5) * 100,
        yPercent: (-SCRATCH_VEC3.y * 0.5 + 0.5) * 100,
        visible,
      });
    });
    this.callbacks.onProjectAnchors(anchors);
  }

  public refreshHudAnchors() {
    this.camera?.updateMatrixWorld();
    this.projectAnchorsToHud();
  }

  private applyComponentHighlight() {
    this.componentGroups.forEach((entry, id) => {
      const isSelected = id === this.selectedId;
      const isHovered = id === this.hoveredId && !isSelected;
      const alert = this.componentAlerts[id] ?? 'normal';
      for (const mat of entry.highlightMats) {
        if (alert === 'blocker') {
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = isSelected ? 0.85 : isHovered ? 0.68 : 0.52;
        } else if (alert === 'caution') {
          mat.emissive.setHex(0xf59e0b);
          mat.emissiveIntensity = isSelected ? 0.78 : isHovered ? 0.6 : 0.44;
        } else if (alert === 'ok') {
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = isSelected ? 0.7 : isHovered ? 0.5 : 0.34;
        } else if (isSelected) {
          mat.emissive.setHex(0x2563eb);
          mat.emissiveIntensity = this.blueprintMode ? 0.72 : 0.45;
        } else if (isHovered) {
          mat.emissive.setHex(0x60a5fa);
          mat.emissiveIntensity = this.blueprintMode ? 0.5 : 0.25;
        } else {
          const isBusActive = id === 'bus';
          const isThermalLoad =
            id === 'vrm' &&
            (this.workloadProfile === 'container-build' || this.workloadProfile === 'gaming-shader');
          const isRamBurst = id === 'ram' && this.workloadProfile === 'nousb-toram';
          if (isThermalLoad) {
            mat.emissive.setHex(0xd97706);
            mat.emissiveIntensity = this.workloadProfile === 'gaming-shader' ? 0.48 : 0.32;
          } else if (isRamBurst) {
            mat.emissive.setHex(0x10b981);
            mat.emissiveIntensity = 0.38;
          } else {
            mat.emissive.setHex(isBusActive ? 0x1d4ed8 : 0x000000);
            mat.emissiveIntensity = isBusActive ? (this.signalBoost ? 1.1 : 0.55) : 0;
          }
        }
      }
    });
    if (this.busShaderMat) {
      this.busShaderMat.uniforms.uSelected.value = this.selectedId === 'bus' ? 1 : 0;
    }
    this.needsIdleRender = true;
  }

  public setComponentAlerts(alerts: Record<string, HardwareAlertLevel>) {
    this.componentAlerts = alerts;
    this.applyComponentHighlight();
    if (this.isSoftwareGl || this.prefersReducedMotion) this.requestRender();
  }

  public setWorkloadProfile(profile: WorkloadProfile) {
    this.workloadProfile = profile;
    if (this.busShaderMat) {
      const boostVal =
        profile === 'gaming-shader'
          ? 1.2
          : profile === 'container-build'
            ? 0.9
            : profile === 'nousb-toram'
              ? 0.85
              : 0;
      this.busShaderMat.uniforms.uBoost.value = this.signalBoost ? 1.2 : boostVal;
    }
    this.applyComponentHighlight();
    if (this.isSoftwareGl || this.prefersReducedMotion) this.requestRender();
  }

  public setBlueprintMode(enabled: boolean) {
    this.blueprintMode = enabled;
    if (this.busShaderMat) {
      this.busShaderMat.uniforms.uBlueprint.value = enabled ? 1 : 0;
    }
    this.componentGroups.forEach((entry) => {
      for (const seg of entry.wireframes) {
        seg.visible = enabled;
      }
    });
    for (const mesh of this.solidMeshes) {
      if (Array.isArray(mesh.material)) continue;
      const mat = mesh.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.transparent = enabled;
        mat.opacity = enabled ? 0.22 : 1;
        mat.needsUpdate = true;
      }
    }
    this.applyComponentHighlight();
    if (this.isSoftwareGl) this.requestRender();
  }

  public setSignalBoost(active: boolean) {
    this.signalBoost = active;
    if (this.busShaderMat) {
      this.busShaderMat.uniforms.uBoost.value = active ? 1 : 0;
    }
    this.applyComponentHighlight();
    if (this.isSoftwareGl) this.requestRender();
  }

  public setExploded(exploded: boolean) {
    this.setExplodedAmount(exploded ? 1 : 0);
  }

  public setExplodedAmount(amount: number) {
    this.explodedTarget = Math.max(0, Math.min(1, amount));
    this.needsIdleRender = true;
    if (this.isSoftwareGl || this.prefersReducedMotion) {
      this.explodedCurrent = this.explodedTarget;
      this.applyExplodedPositions();
      this.projectAnchorsToHud();
      this.requestRender();
    }
  }

  public setSelectedComponent(id: string, focusCamera = false) {
    this.selectedId = id;
    this.applyComponentHighlight();
    if (focusCamera) {
      const spec = HARDWARE_COMPONENTS.find((c) => c.id === id);
      const entry = this.componentGroups.get(id);
      if (spec && entry) {
        const pos = entry.group.position;
        this.cameraGoalTarget = new THREE.Vector3(pos.x, pos.y + 0.3, pos.z);
        this.cameraGoalPos = new THREE.Vector3(
          spec.cameraOffset[0],
          spec.cameraOffset[1],
          spec.cameraOffset[2],
        );
        this.controls.autoRotate = false;
        this.needsIdleRender = true;
        if (this.isSoftwareGl || this.prefersReducedMotion) {
          this.camera.position.copy(this.cameraGoalPos);
          this.controls.target.copy(this.cameraGoalTarget);
          this.cameraGoalPos = null;
          this.cameraGoalTarget = null;
          this.controls.update();
          this.projectAnchorsToHud();
        }
      }
    }
    if (this.isSoftwareGl || this.prefersReducedMotion) this.requestRender();
  }

  public setCameraPreset(preset: CameraPreset) {
    this.controls.autoRotate = false;
    this.needsIdleRender = true;
    if (preset === 'isometric' || preset === 'reset') {
      this.cameraGoalPos = new THREE.Vector3(5.4, 4.3, 5.8);
      this.cameraGoalTarget = new THREE.Vector3(0, 0.45, 0);
      if (preset === 'reset') {
        this.setExploded(false);
        this.setBlueprintMode(false);
      }
    } else if (preset === 'top') {
      this.cameraGoalPos = new THREE.Vector3(0.01, 7.6, 0.45);
      this.cameraGoalTarget = new THREE.Vector3(0, 0.2, 0);
    } else if (preset === 'side') {
      this.cameraGoalPos = new THREE.Vector3(6.2, 1.85, 0.35);
      this.cameraGoalTarget = new THREE.Vector3(0, 0.65, 0);
    }

    if ((this.isSoftwareGl || this.prefersReducedMotion) && this.cameraGoalPos && this.cameraGoalTarget) {
      this.camera.position.copy(this.cameraGoalPos);
      this.controls.target.copy(this.cameraGoalTarget);
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.controls.update();
      this.projectAnchorsToHud();
      this.requestRender();
    }
  }

  private applyExplodedPositions() {
    this.componentGroups.forEach((entry) => {
      entry.group.position.y = entry.baseY + entry.explodedY * this.explodedCurrent;
    });
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickComponent(e: PointerEvent): string | null {
    this.updatePointer(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, false);
    if (hits.length === 0) return null;
    // Prefer specific components over the full PCB base if multiple overlap
    const nonPcb = hits.find((h) => h.object.userData.componentId !== 'pcb');
    return (nonPcb ?? hits[0]).object.userData.componentId ?? null;
  }

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    this.updatePointer(e);
    if (!this.prefersReducedMotion && !this.isSoftwareGl) {
      this.parallaxTarget.x = THREE.MathUtils.clamp(-this.pointer.y * 0.028, -0.032, 0.032);
      this.parallaxTarget.y = THREE.MathUtils.clamp(this.pointer.x * 0.038, -0.042, 0.042);
    }
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    const hit = this.pickComponent(e);
    if (hit !== this.hoveredId) {
      this.hoveredId = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.applyComponentHighlight();
      this.callbacks.onHoverComponent(hit);
      if (this.isSoftwareGl) this.requestRender();
    }
  };

  private onPointerLeave = () => {
    this.parallaxTarget.x = 0;
    this.parallaxTarget.y = 0;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return; // User dragged to orbit
    const hit = this.pickComponent(e);
    if (hit) {
      this.setSelectedComponent(hit, false);
      this.callbacks.onSelectComponent(hit);
    }
  };

  private onVisibilityChange = () => {
    this.isVisible = document.visibilityState !== 'hidden';
    if (this.isVisible) {
      this.clock.getDelta();
      this.needsIdleRender = true;
    }
  };

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    dom.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.isVisible = false;
      this.callbacks.onContextLost?.();
    });

    this.resizeObserver = new ResizeObserver(() => {
      if (this.disposed) return;
      const w = Math.max(this.container.clientWidth, 280);
      const h = Math.max(this.container.clientHeight, 260);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.needsIdleRender = true;
      if (this.isSoftwareGl) this.requestRender();
    });
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        this.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    this.intersectionObserver.observe(this.container);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private requestRender() {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.projectAnchorsToHud();
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty && !this.disposed) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) this.afterDraw(done);
      else done();
    });
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      this.frameId = requestAnimationFrame(tick);
      if (!this.isVisible) return;

      const delta = Math.min(this.clock.getDelta(), 0.05);
      this.elapsedTime += delta;

      // Smooth exponential damping for Exploded <-> Assembled
      let animating = !this.prefersReducedMotion;
      if (Math.abs(this.explodedCurrent - this.explodedTarget) > 0.0005) {
        animating = true;
        this.explodedCurrent = THREE.MathUtils.damp(
          this.explodedCurrent,
          this.explodedTarget,
          6.5,
          delta,
        );
        this.applyExplodedPositions();
      }

      // Smooth camera preset transition
      if (this.cameraGoalPos && this.cameraGoalTarget) {
        animating = true;
        const factor = 1 - Math.exp(-5.5 * delta);
        this.camera.position.lerp(this.cameraGoalPos, factor);
        SCRATCH_TARGET.copy(this.controls.target).lerp(this.cameraGoalTarget, factor);
        this.controls.target.copy(SCRATCH_TARGET);
        if (
          this.camera.position.distanceTo(this.cameraGoalPos) < 0.03 &&
          this.controls.target.distanceTo(this.cameraGoalTarget) < 0.03
        ) {
          this.cameraGoalPos = null;
          this.cameraGoalTarget = null;
        }
      }

      // Subtle motion for GPU fans, micro-parallax tilt & signal packets unless reduced motion is set
      if (!this.prefersReducedMotion) {
        this.parallaxCurrent.x = THREE.MathUtils.damp(
          this.parallaxCurrent.x,
          this.parallaxTarget.x,
          5.5,
          delta,
        );
        this.parallaxCurrent.y = THREE.MathUtils.damp(
          this.parallaxCurrent.y,
          this.parallaxTarget.y,
          5.5,
          delta,
        );
        this.boardRoot.rotation.x = this.parallaxCurrent.x;
        this.boardRoot.rotation.y = this.parallaxCurrent.y;
        this.updateSignalPulses(this.elapsedTime);
        const baseFan =
          this.workloadProfile === 'gaming-shader'
            ? 7.8
            : this.workloadProfile === 'container-build'
              ? 5.4
              : this.workloadProfile === 'nousb-toram'
                ? 4.2
                : 2.6;
        const fanSpeed = this.signalBoost ? Math.max(baseFan, 5.6) : baseFan;
        for (const rotor of this.fanRotors) {
          rotor.rotation.z -= delta * fanSpeed;
        }
      }

      const controlsChanged = this.controls.update();
      if (!animating && !controlsChanged && !this.needsIdleRender) {
        return;
      }
      this.needsIdleRender = false;
      this.renderer.render(this.scene, this.camera);
      this.projectAnchorsToHud();
    };
    this.frameId = requestAnimationFrame(tick);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.intersectionObserver?.disconnect();
    this.resizeObserver?.disconnect();

    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
      this.renderer.domElement.removeEventListener('pointerleave', this.onPointerLeave);
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
      this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    }

    this.controls?.dispose();
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.renderer?.dispose();
    if (this.renderer?.domElement && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
