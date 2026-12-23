import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as CANNON from 'cannon-es';
import { HARDWARE_COMPONENTS } from '../data/hardware';
import { detectWebGLCapability } from '../utils/webglProbe';

export type CameraPreset = 'isometric' | 'top' | 'side' | 'reset';
export type HardwareAlertLevel = 'normal' | 'ok' | 'caution' | 'blocker';
export type WorkloadProfile = 'idle' | 'container-build' | 'gaming-shader' | 'nousb-toram';
export type RenderLens = 'studio' | 'thermal' | 'xray';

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
  onPostRender?: (canvas: HTMLCanvasElement) => void;
  onPhysicsCountChange?: (count: number) => void;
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

  // Matte obsidian fiberglass solder mask with fine weave
  ctx.fillStyle = '#0C1017';
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Serpentine etched copper & blue high-speed differential trace bundles
  const drawTraces = (
    color: string,
    lineWidth: number,
    bundles: Array<Array<[number, number]>>,
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    for (const pts of bundles) {
      ctx.beginPath();
      pts.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  };

  drawTraces('rgba(202, 138, 72, 0.34)', 2, [
    [[410, 315], [585, 315], [625, 275], [755, 275]],
    [[410, 330], [595, 330], [635, 290], [755, 290]],
    [[410, 345], [605, 345], [645, 305], [755, 305]],
    [[410, 360], [615, 360], [655, 320], [755, 320]],
  ]);

  drawTraces('rgba(59, 130, 246, 0.28)', 2, [
    [[370, 455], [370, 610], [440, 680], [740, 680]],
    [[390, 455], [390, 625], [450, 695], [740, 695]],
    [[410, 455], [410, 640], [460, 710], [740, 710]],
    [[310, 340], [190, 340], [135, 285], [135, 165]],
    [[310, 360], [180, 360], [120, 300], [120, 165]],
  ]);

  // Gold ENIG mount ring pads & micro fiducial vias
  ctx.fillStyle = '#D4AF37';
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
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D4AF37';
  }

  // White silkscreen precision labels
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.font = '600 17px monospace';
  ctx.fillText('LINUX-UNLOCKED // ATX-WS64 REV 3.0', 70, 932);
  ctx.fillText('PCIe 5.0 x16  ·  DDR5-6400 ECC/DUAL-CH', 515, 932);
  ctx.fillText('M.2_NVME_0  [GEN5x4]', 475, 588);
  ctx.fillText('CMOS_CR2032', 645, 565);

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
    const v = 110 + Math.floor((Math.sin(y * 0.75) * 0.5 + Math.cos(y * 2.1) * 0.5) * 32);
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

function createPostCodeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#07090E';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 60);
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 38px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A0', 64, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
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

const COMPONENT_BASE_HEAT: Record<string, number> = {
  vrm: 0.72,
  gpu: 0.70,
  cpu: 0.65,
  nvme: 0.50,
  ram: 0.36,
  io: 0.28,
  bus: 0.38,
  pcb: 0.18,
};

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
      meshes: THREE.Mesh[];
    }
  >();
  private originalMeshMats = new Map<THREE.Mesh, THREE.Material>();
  private thermalMats: Map<string, THREE.ShaderMaterial> = new Map();
  private xrayMat?: THREE.ShaderMaterial;
  private iridescentDieMat?: THREE.ShaderMaterial;

  private cpuIhsGroup?: THREE.Group;
  private nvmeCoverGroup?: THREE.Group;

  private boardRoot = new THREE.Group();
  private interactables: THREE.Object3D[] = [];
  private signalPulses?: THREE.InstancedMesh;
  private busShaderMat?: THREE.ShaderMaterial;
  private signalCurves: THREE.CatmullRomCurve3[] = [];
  private fanRotors: THREE.Group[] = [];
  private solidMeshes: THREE.Mesh[] = [];

  private blueprintMode = false;
  private renderLens: RenderLens = 'studio';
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

  // Cannon-es rigid body calibration masses
  private physicsWorld?: CANNON.World;
  private dynamicBodies: Array<{ body: CANNON.Body; mesh: THREE.Mesh }> = [];
  private physicsDropMat?: THREE.MeshStandardMaterial;
  private physicsDropGeo?: THREE.BufferGeometry;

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
    this.prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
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
    this.scene.background = new THREE.Color(0x10120f);
    this.scene.fog = new THREE.FogExp2(0x10120f, 0.038);

    this.camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 80);
    this.camera.position.set(5.25, 6.55, 7.22);
    this.frameBoard(width, height);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    // Studio environment IBL for crisp brushed metallic specular highlights
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.textures.push(envTex);
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xe8f3ff, 0x172016, 0.62);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.25);
    keyLight.position.set(5.5, 9.2, 5.0);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      const d = 5.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbbff88, 1.55);
    rimLight.position.set(-6.0, 4.8, -5.2);
    this.scene.add(rimLight);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.44, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    // Prevent wheel/single-finger scroll trapping inside the 3D hero viewport
    this.controls.enableZoom = false;
    this.controls.touches = {
      ONE: null,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    this.controls.minDistance = 3.5;
    this.controls.maxDistance = 13.5;
    this.controls.maxPolarAngle = Math.PI / 2.08;
    this.controls.autoRotate = !this.isSoftwareGl && !this.prefersReducedMotion;
    this.controls.autoRotateSpeed = 0.36;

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
    this.initShaders();
    this.buildHardwareAssembly();
    this.initPhysicsWorld();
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

  private initShaders() {
    // 1. Custom GLSL Thin-Film Iridescent Silicon Die shader (exposed under CPU IHS)
    this.iridescentDieMat = this.trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uLoad: { value: 0.2 },
        },
        vertexShader: `
          varying vec3 vNormalW;
          varying vec3 vViewPos;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vNormalW = normalize(normalMatrix * normal);
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPos.xyz;
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          varying vec3 vNormalW;
          varying vec3 vViewPos;
          varying vec2 vUv;
          uniform float uTime;
          uniform float uLoad;
          void main() {
            vec3 V = normalize(vViewPos);
            float ndotv = clamp(abs(dot(normalize(vNormalW), V)), 0.0, 1.0);
            float fresnel = pow(1.0 - ndotv, 2.2);
            float phase = ndotv * 7.5 + vUv.x * 5.0 + vUv.y * 5.0 + uTime * 0.45;
            vec3 thinFilm = 0.5 + 0.5 * cos(phase + vec3(0.0, 2.1, 4.2));
            vec3 grid = vec3(step(0.92, fract(vUv.x * 14.0)) + step(0.92, fract(vUv.y * 14.0))) * 0.16;
            vec3 siliconBase = vec3(0.06, 0.10, 0.17);
            vec3 hotTint = vec3(0.96, 0.45, 0.12) * uLoad * 0.25;
            vec3 col = mix(siliconBase, thinFilm * 0.85, 0.35 + fresnel * 0.6) + grid + hotTint;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );

    // 2. Custom GLSL Fresnel X-Ray Shader for PCB X-Ray lens
    this.xrayMat = this.trackMat(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            vN = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vV = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vN;
          varying vec3 vV;
          uniform float uTime;
          void main() {
            float fresnel = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.1);
            float scan = 0.85 + 0.15 * sin(vV.y * 18.0 + uTime * 2.5);
            vec3 col = mix(vec3(0.04, 0.12, 0.28), vec3(0.22, 0.74, 0.98), fresnel) * scan;
            gl_FragColor = vec4(col, 0.18 + fresnel * 0.62);
          }
        `,
      }),
    );

    // 3. Per-component GLSL FLIR Ironbow Thermography Shaders
    for (const [compId, baseHeat] of Object.entries(COMPONENT_BASE_HEAT)) {
      const mat = this.trackMat(
        new THREE.ShaderMaterial({
          uniforms: {
            uBaseHeat: { value: baseHeat },
            uWorkloadBoost: { value: 0 },
            uTime: { value: 0 },
          },
          vertexShader: `
            varying vec3 vN;
            varying vec3 vV;
            varying vec3 vLocal;
            void main() {
              vLocal = position;
              vN = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vV = -mv.xyz;
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            varying vec3 vN;
            varying vec3 vV;
            varying vec3 vLocal;
            uniform float uBaseHeat;
            uniform float uWorkloadBoost;
            uniform float uTime;

            vec3 ironbow(float t) {
              vec3 c0 = vec3(0.05, 0.04, 0.22);
              vec3 c1 = vec3(0.48, 0.08, 0.56);
              vec3 c2 = vec3(0.92, 0.24, 0.12);
              vec3 c3 = vec3(0.99, 0.76, 0.18);
              vec3 c4 = vec3(1.00, 0.98, 0.88);
              if (t < 0.28) return mix(c0, c1, t / 0.28);
              if (t < 0.56) return mix(c1, c2, (t - 0.28) / 0.28);
              if (t < 0.82) return mix(c2, c3, (t - 0.56) / 0.26);
              return mix(c3, c4, clamp((t - 0.82) / 0.18, 0.0, 1.0));
            }

            void main() {
              float radial = exp(-dot(vLocal.xz, vLocal.xz) * 0.22);
              float pulse = 0.03 * sin(uTime * 2.2 + vLocal.x * 3.0);
              float heat = clamp(uBaseHeat + uWorkloadBoost * 0.34 + radial * 0.14 + pulse, 0.06, 0.99);
              float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4) * 0.22;
              vec3 col = ironbow(heat) + vec3(0.18, 0.12, 0.25) * rim;
              gl_FragColor = vec4(col, 1.0);
            }
          `,
        }),
      );
      this.thermalMats.set(compId, mat);
    }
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

    const wireframes: THREE.LineSegments[] = [];
    const meshes: THREE.Mesh[] = [];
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
        meshes.push(child);
        if (!Array.isArray(child.material)) {
          this.originalMeshMats.set(child, child.material);
        }
        if (child.geometry && !(child instanceof THREE.InstancedMesh)) {
          const edgesGeo = this.trackGeo(new THREE.EdgesGeometry(child.geometry, 26));
          const seg = new THREE.LineSegments(edgesGeo, edgeMat);
          seg.position.copy(child.position);
          seg.rotation.copy(child.rotation);
          seg.scale.copy(child.scale);
          seg.visible = false;
          wireframes.push(seg);
          child.parent?.add(seg);
        }
      }
    });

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
      meshes,
    });
    this.boardRoot.add(group);
  }

  private buildHardwareAssembly() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const pcbTex = createPcbAlbedoTexture(maxAniso);
    const brushedBump = createBrushedMetalBumpTexture(maxAniso);
    const postCodeTex = createPostCodeTexture();
    const contactShadowTex = createContactShadowTexture();
    this.textures.push(pcbTex, brushedBump, postCodeTex, contactShadowTex);

    // Grounded contact shadow & precision CAD workbench plane
    const shadowPlane = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(5.9, 44)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.22;
    this.scene.add(shadowPlane);

    const gridFloor = new THREE.GridHelper(16, 28, 0x353d30, 0x20251e);
    gridFloor.position.y = -0.235;
    if (Array.isArray(gridFloor.material)) {
      gridFloor.material.forEach((m) => this.trackMat(m));
    } else {
      this.trackMat(gridFloor.material);
    }
    this.trackGeo(gridFloor.geometry);
    this.scene.add(gridFloor);

    const ringGeo = this.trackGeo(new THREE.RingGeometry(4.25, 4.28, 72));
    const ringMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x52525b,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      }),
    );
    const cadRing = new THREE.Mesh(ringGeo, ringMat);
    cadRing.rotation.x = -Math.PI / 2;
    cadRing.position.y = -0.228;
    this.scene.add(cadRing);

    // 1. ATX PCB GROUP (Obsidian fiberglass + standoffs + CMOS battery + POST LED + PCH armor)
    const pcbGroup = new THREE.Group();
    const pcbMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: pcbTex,
        roughness: 0.74,
        metalness: 0.16,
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

    const brassMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.26, metalness: 0.9 }),
    );
    const steelMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4dde9,
        roughness: 0.24,
        metalness: 0.92,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );
    const darkPlasticMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x161a23, roughness: 0.65, metalness: 0.1 }),
    );

    // 9 Brass hex standoffs
    const standoffGeo = this.trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 6));
    const standoffs = new THREE.InstancedMesh(standoffGeo, brassMat, 9);
    let sIdx = 0;
    for (const x of [-2.25, 0, 2.25]) {
      for (const z of [-1.85, 0, 1.85]) {
        SCRATCH_VEC3.set(x, -0.1, z);
        SCRATCH_MAT4.compose(SCRATCH_VEC3, SCRATCH_QUAT, SCRATCH_SCALE);
        standoffs.setMatrixAt(sIdx++, SCRATCH_MAT4);
      }
    }
    standoffs.computeBoundingSphere();
    pcbGroup.add(standoffs);

    // Silver CR2032 CMOS Coin Battery & holder
    const cmosSocket = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.24, 0.25, 0.08, 20)),
      darkPlasticMat,
    );
    cmosSocket.position.set(1.08, 0.14, 0.22);
    pcbGroup.add(cmosSocket);
    const cmosCell = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.055, 24)),
      steelMat,
    );
    cmosCell.position.set(1.08, 0.175, 0.22);
    pcbGroup.add(cmosCell);

    // 24-pin ATX header + Dual EPS 8-pin headers + 4 SATA ports
    const atxHeader = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.24, 0.28, 1.18)), darkPlasticMat);
    atxHeader.position.set(2.34, 0.23, -0.2);
    pcbGroup.add(atxHeader);

    for (const epsX of [-1.72, -1.42]) {
      const eps = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.26)), darkPlasticMat);
      eps.position.set(epsX, 0.21, -1.96);
      pcbGroup.add(eps);
    }

    for (let s = 0; s < 4; s++) {
      const sata = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.16, 0.12)), darkPlasticMat);
      sata.position.set(2.38, 0.18, 0.65 + s * 0.2);
      pcbGroup.add(sata);
    }

    // Stepped Brushed Chipset PCH Heatsink
    const chipsetMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x202837,
        roughness: 0.3,
        metalness: 0.82,
        bumpMap: brushedBump,
        bumpScale: 0.009,
      }),
    );
    const pchBlock = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.05, 0.18, 0.92)), chipsetMat);
    pchBlock.position.set(1.52, 0.19, 1.18);
    pcbGroup.add(pchBlock);
    const pchTrim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.86, 0.04, 0.12)), steelMat);
    pchTrim.position.set(1.52, 0.29, 1.18);
    pcbGroup.add(pchTrim);

    // 7-Segment POST Debug Display ('A0') + PWR/RST switches
    const postBox = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.22)), darkPlasticMat);
    postBox.position.set(1.92, 0.16, 1.85);
    pcbGroup.add(postBox);
    const postFace = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(0.32, 0.17)),
      this.trackMat(new THREE.MeshBasicMaterial({ map: postCodeTex })),
    );
    postFace.rotation.x = -Math.PI / 2;
    postFace.position.set(1.92, 0.222, 1.85);
    pcbGroup.add(postFace);

    // Audio electrolytic caps row
    const capGeo = this.trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.2, 14));
    for (let i = 0; i < 6; i++) {
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(-2.22, 0.2, 0.5 + i * 0.22);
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

    // 2. CPU SOCKET + EXPOSED GLSL IRIDESCENT SILICON DIE + LIFTING SCULPTED IHS
    const cpuGroup = new THREE.Group();
    cpuGroup.position.set(-0.35, 0.12, -0.65);

    const socketFrameMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.42, metalness: 0.7 }),
    );
    const socketBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.2, 0.08, 1.2)), socketFrameMat);
    socketBase.position.y = 0.04;
    cpuGroup.add(socketBase);

    const substrateMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x114b38, roughness: 0.58, metalness: 0.2 }),
    );
    const substrate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.98, 0.07, 0.98)), substrateMat);
    substrate.position.y = 0.11;
    cpuGroup.add(substrate);

    // Dual exposed GLSL Iridescent Chiplets (CCD + IOD) revealed when IHS lifts on Explode
    const ccdDie = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.48)),
      this.iridescentDieMat!,
    );
    ccdDie.position.set(-0.18, 0.16, 0);
    cpuGroup.add(ccdDie);

    const ioDie = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.28, 0.035, 0.42)),
      this.iridescentDieMat!,
    );
    ioDie.position.set(0.18, 0.16, 0.02);
    cpuGroup.add(ioDie);

    // Steel ILM clamp + spring arm
    const leverCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.65, 0.09, -0.54),
      new THREE.Vector3(0.65, 0.09, 0.56),
      new THREE.Vector3(0.45, 0.13, 0.64),
    ]);
    const lever = new THREE.Mesh(
      this.trackGeo(new THREE.TubeGeometry(leverCurve, 14, 0.022, 8, false)),
      steelMat,
    );
    cpuGroup.add(lever);

    // Sculpted Integrated Heat Spreader (lifts slightly extra on explode to reveal silicon die!)
    this.cpuIhsGroup = new THREE.Group();
    const ihsShape = createRoundedRectShape(0.84, 0.84, 0.09);
    const ihsGeo = this.trackGeo(
      new THREE.ExtrudeGeometry(ihsShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.028,
        bevelSegments: 2,
      }),
    );
    ihsGeo.rotateX(-Math.PI / 2);
    const ihsMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbe3ee,
        roughness: 0.2,
        metalness: 0.94,
        clearcoat: 0.28,
        bumpMap: brushedBump,
        bumpScale: 0.01,
      }),
    );
    const ihsMesh = new THREE.Mesh(ihsGeo, ihsMat);
    ihsMesh.position.y = 0.155;
    ihsMesh.castShadow = true;
    this.cpuIhsGroup.add(ihsMesh);
    cpuGroup.add(this.cpuIhsGroup);

    this.registerComponent('cpu', cpuGroup, [ihsMat, socketFrameMat], {
      w: 1.25,
      h: 0.36,
      d: 1.25,
      x: 0,
      y: 0.18,
      z: 0,
    });

    // 3. 14-PHASE VRM HEATSINKS + FERRITE CHOKES + TWIN COPPER HEATPIPES
    const vrmGroup = new THREE.Group();
    vrmGroup.position.set(-0.35, 0.12, -1.62);

    const vrmAnodizedMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x263042,
        roughness: 0.32,
        metalness: 0.86,
        bumpMap: brushedBump,
        bumpScale: 0.009,
      }),
    );
    const copperMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xde7a42, roughness: 0.22, metalness: 0.94 }),
    );

    const vrmTopBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.2, 0.18, 0.5)), vrmAnodizedMat);
    vrmTopBase.position.set(0, 0.22, 0);
    vrmTopBase.castShadow = true;
    vrmGroup.add(vrmTopBase);

    const finGeo = this.trackGeo(new THREE.BoxGeometry(0.048, 0.38, 0.52));
    const fins = new THREE.InstancedMesh(finGeo, vrmAnodizedMat, 16);
    for (let i = 0; i < 16; i++) {
      SCRATCH_VEC3.set(-1.02 + i * 0.136, 0.38, 0);
      SCRATCH_MAT4.compose(SCRATCH_VEC3, SCRATCH_QUAT, SCRATCH_SCALE);
      fins.setMatrixAt(i, SCRATCH_MAT4);
    }
    fins.computeBoundingSphere();
    vrmGroup.add(fins);

    // 10 Chokes + Solid polymer caps
    const chokeGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.14));
    const chokeMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.55, metalness: 0.45 }),
    );
    for (let i = 0; i < 9; i++) {
      const choke = new THREE.Mesh(chokeGeo, chokeMat);
      choke.position.set(-0.96 + i * 0.24, 0.08, 0.38);
      vrmGroup.add(choke);
      const vCap = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.16, 12)), steelMat);
      vCap.position.set(-0.84 + i * 0.24, 0.1, 0.56);
      vrmGroup.add(vCap);
    }

    // Twin parallel S-curved copper heatpipes joining top and side VRM blocks
    for (const pipeOffset of [-0.07, 0.07]) {
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.98, 0.34 + pipeOffset * 0.4, pipeOffset),
        new THREE.Vector3(-0.95, 0.34 + pipeOffset * 0.4, pipeOffset),
        new THREE.Vector3(-1.29 + pipeOffset * 0.5, 0.34, 0.3),
        new THREE.Vector3(-1.29 + pipeOffset * 0.5, 0.34, 1.4),
      ]);
      const heatpipe = new THREE.Mesh(
        this.trackGeo(new THREE.TubeGeometry(pipeCurve, 26, 0.042, 10, false)),
        copperMat,
      );
      vrmGroup.add(heatpipe);
    }

    const vrmSideBlock = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.44, 0.48, 1.32)), vrmAnodizedMat);
    vrmSideBlock.position.set(-1.29, 0.26, 0.94);
    vrmGroup.add(vrmSideBlock);

    this.registerComponent('vrm', vrmGroup, [vrmAnodizedMat, copperMat], {
      w: 2.65,
      h: 0.58,
      d: 1.6,
      x: -0.2,
      y: 0.29,
      z: 0.45,
    });

    // 4. 4x DDR5 DIMM MEMORY MODULES (Gold edge contacts + dual latches + chamfered spreaders)
    const ramGroup = new THREE.Group();
    ramGroup.position.set(1.22, 0.12, -0.68);

    const ramBodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1a202c,
        roughness: 0.32,
        metalness: 0.82,
        bumpMap: brushedBump,
        bumpScale: 0.007,
      }),
    );
    const ramAccentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbdff73,
        emissive: 0x99cf42,
        emissiveIntensity: 0.42,
        roughness: 0.18,
        metalness: 0.2,
      }),
    );

    for (let i = 0; i < 4; i++) {
      const xOffset = (i - 1.5) * 0.26;
      const slot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.115, 0.12, 1.9)), darkPlasticMat);
      slot.position.set(xOffset, 0.06, 0);
      ramGroup.add(slot);

      const goldEdge = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.035, 0.12, 1.72)), brassMat);
      goldEdge.position.set(xOffset, 0.1, 0);
      ramGroup.add(goldEdge);

      const stick = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.09, 0.64, 1.8)), ramBodyMat);
      stick.position.set(xOffset, 0.43, 0);
      stick.castShadow = true;
      ramGroup.add(stick);

      const spine = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.094, 0.055, 1.76)), ramAccentMat);
      spine.position.set(xOffset, 0.77, 0);
      ramGroup.add(spine);

      for (const lZ of [-0.97, 0.97]) {
        const latch = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.12, 0.18, 0.075)), steelMat);
        latch.position.set(xOffset, 0.15, lZ);
        ramGroup.add(latch);
      }
    }

    this.registerComponent('ram', ramGroup, [ramBodyMat, ramAccentMat], {
      w: 1.18,
      h: 0.82,
      d: 2.02,
      x: 0,
      y: 0.42,
      z: 0,
    });

    // 5. TRIPLE-FAN SCULPTED PCIe x16 GPU (Exposed Fin Array + 3 Heatpipes + Steel Armor + Backplate)
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(-0.22, 0.12, 1.15);

    const pcieSlot = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.35, 0.14, 0.19)), steelMat);
    pcieSlot.position.set(-0.22, 0.07, 0);
    gpuGroup.add(pcieSlot);

    const gpuShroudMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x161b24,
        roughness: 0.36,
        metalness: 0.72,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );
    const gpuBackplateMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x263040,
        roughness: 0.25,
        metalness: 0.88,
      }),
    );

    // Gold PCIe x16 contact fingers + PCB spine
    const gpuFingers = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.05)), brassMat);
    gpuFingers.position.set(-0.22, 0.14, 0);
    gpuGroup.add(gpuFingers);

    // Dense 24-fin internal aluminum radiator array visible along card edges
    const gpuFinGeo = this.trackGeo(new THREE.BoxGeometry(0.05, 0.68, 0.44));
    const gpuFins = new THREE.InstancedMesh(gpuFinGeo, steelMat, 24);
    for (let f = 0; f < 24; f++) {
      SCRATCH_VEC3.set(-1.35 + f * 0.132, 0.56, -0.02);
      SCRATCH_MAT4.compose(SCRATCH_VEC3, SCRATCH_QUAT, SCRATCH_SCALE);
      gpuFins.setMatrixAt(f, SCRATCH_MAT4);
    }
    gpuFins.computeBoundingSphere();
    gpuGroup.add(gpuFins);

    // Die-cast shroud + chamfered backplate + 12VHPWR 16-pin socket
    const gpuBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.85, 0.82, 0.56)), gpuShroudMat);
    gpuBody.position.set(0.2, 0.56, 0.04);
    gpuBody.castShadow = true;
    gpuGroup.add(gpuBody);

    const gpuBackplate = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.86, 0.84, 0.06)), gpuBackplateMat);
    gpuBackplate.position.set(0.2, 0.56, -0.28);
    gpuGroup.add(gpuBackplate);

    const gpuStripe = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.4, 0.05, 0.05)), ramAccentMat);
    gpuStripe.position.set(0.2, 0.99, 0.24);
    gpuGroup.add(gpuStripe);

    const pwr12vhpwr = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.2)), darkPlasticMat);
    pwr12vhpwr.position.set(1.25, 0.99, -0.04);
    gpuGroup.add(pwr12vhpwr);

    // Triple curved copper heatpipes wrapping cleanly around the fin array crest
    for (let hp = 0; hp < 3; hp++) {
      const zOff = -0.18 + hp * 0.085;
      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.45, 0.91 + hp * 0.02, zOff),
        new THREE.Vector3(0.2, 0.94 + hp * 0.02, zOff),
        new THREE.Vector3(1.88, 0.88, zOff),
      ]);
      const gpuPipe = new THREE.Mesh(
        this.trackGeo(new THREE.TubeGeometry(pipeCurve, 22, 0.028, 8, false)),
        copperMat,
      );
      gpuGroup.add(gpuPipe);
    }

    // Triple 9-blade swept axial fans inside machined metallic rings
    const fanBladeGeo = this.trackGeo(new THREE.BoxGeometry(0.23, 0.042, 0.075));
    const fanHubGeo = this.trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 18));
    const fanRimGeo = this.trackGeo(new THREE.TorusGeometry(0.31, 0.026, 8, 26));
    const fanMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2c374b, roughness: 0.44, metalness: 0.38 }),
    );

    for (const fx of [-0.92, 0.18, 1.28]) {
      const rim = new THREE.Mesh(fanRimGeo, gpuBackplateMat);
      rim.position.set(fx, 0.56, 0.33);
      gpuGroup.add(rim);

      const rotor = new THREE.Group();
      rotor.position.set(fx, 0.56, 0.32);
      const hub = new THREE.Mesh(fanHubGeo, steelMat);
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);
      for (let b = 0; b < 9; b++) {
        const angle = (b / 9) * Math.PI * 2;
        const blade = new THREE.Mesh(fanBladeGeo, fanMat);
        blade.position.set(Math.cos(angle) * 0.165, Math.sin(angle) * 0.165, 0);
        blade.rotation.z = angle + 0.18;
        blade.rotation.x = 0.44;
        rotor.add(blade);
      }
      gpuGroup.add(rotor);
      this.fanRotors.push(rotor);
    }

    this.registerComponent('gpu', gpuGroup, [gpuShroudMat, gpuBackplateMat], {
      w: 3.92,
      h: 0.98,
      d: 0.74,
      x: 0.2,
      y: 0.54,
      z: 0,
    });

    // 6. DUAL-PART EXPLODABLE M.2 NVMe SSD (Visible Controller, DRAM & NAND dies under shield)
    const nvmeGroup = new THREE.Group();
    nvmeGroup.position.set(-0.22, 0.12, 0.34);

    const nvmePcbMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0c1c30, roughness: 0.58, metalness: 0.22 }),
    );
    const nvmeShieldMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4759,
        roughness: 0.24,
        metalness: 0.9,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );

    const nvmePort = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.42)), darkPlasticMat);
    nvmePort.position.set(-0.78, 0.06, 0);
    nvmeGroup.add(nvmePort);

    const nvmeBoard = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.48, 0.04, 0.38)), nvmePcbMat);
    nvmeBoard.position.set(0, 0.08, 0);
    nvmeGroup.add(nvmeBoard);

    // Real SSD Controller IC + DRAM cache + 2 NAND flash chips sitting on top of the M.2 PCB!
    const controllerChip = new THREE.Mesh(
      this.trackGeo(new THREE.BoxGeometry(0.24, 0.035, 0.24)),
      steelMat,
    );
    controllerChip.position.set(-0.46, 0.11, 0);
    nvmeGroup.add(controllerChip);

    const nandMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.45, metalness: 0.2 }),
    );
    for (const nx of [0.02, 0.42]) {
      const nand = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.032, 0.28)), nandMat);
      nand.position.set(nx, 0.108, 0);
      nvmeGroup.add(nand);
    }

    const nvmeScrew = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.16, 12)), brassMat);
    nvmeScrew.position.set(0.75, 0.09, 0);
    nvmeGroup.add(nvmeScrew);

    // Removable top aluminum graphene shield lifts extra when exploded!
    this.nvmeCoverGroup = new THREE.Group();
    const nvmeShield = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.38, 0.085, 0.37)), nvmeShieldMat);
    nvmeShield.position.set(0.02, 0.165, 0);
    nvmeShield.castShadow = true;
    this.nvmeCoverGroup.add(nvmeShield);
    nvmeGroup.add(this.nvmeCoverGroup);

    this.registerComponent('nvme', nvmeGroup, [nvmeShieldMat, nvmePcbMat], {
      w: 1.78,
      h: 0.28,
      d: 0.48,
      x: 0,
      y: 0.12,
      z: 0,
    });

    // 7. REAR I/O SHROUD & MULTI-PORT STACK (RJ45 + Blue/Red USB-A + USB-C + Wi-Fi SMA)
    const ioGroup = new THREE.Group();
    ioGroup.position.set(-2.22, 0.12, -0.78);

    const ioShroudMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2634,
        roughness: 0.34,
        metalness: 0.78,
        bumpMap: brushedBump,
        bumpScale: 0.008,
      }),
    );
    const ioCover = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.64, 0.74, 2.08)), ioShroudMat);
    ioCover.position.set(0, 0.39, 0);
    ioCover.castShadow = true;
    ioGroup.add(ioCover);

    const usbBlueMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 }));
    const usbRedMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));

    for (let i = 0; i < 4; i++) {
      const zPort = -0.68 + i * 0.44;
      const cage = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.2, 0.34, 0.32)), steelMat);
      cage.position.set(-0.28, 0.29, zPort);
      ioGroup.add(cage);
      const tongue = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.04, 0.09, 0.2)),
        i % 2 === 0 ? usbBlueMat : usbRedMat,
      );
      tongue.position.set(-0.39, 0.29, zPort);
      ioGroup.add(tongue);
    }
    for (const zOff of [-0.9, -0.74]) {
      const sma = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 12)), brassMat);
      sma.rotation.z = Math.PI / 2;
      sma.position.set(-0.39, 0.58, zOff);
      ioGroup.add(sma);
    }

    this.registerComponent('io', ioGroup, [ioShroudMat], {
      w: 0.84,
      h: 0.8,
      d: 2.12,
      x: -0.05,
      y: 0.39,
      z: 0,
    });

    // 8. ANIMATED PCIe & DMA GLSL BUS PATHWAYS GROUP
    const busGroup = new THREE.Group();
    busGroup.position.set(0, 0.148, 0);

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
      [new THREE.Vector3(0.2, 0.02, -0.65), new THREE.Vector3(0.65, 0.02, -0.65), new THREE.Vector3(0.95, 0.02, -0.65)],
      [new THREE.Vector3(-0.35, 0.02, -0.1), new THREE.Vector3(-0.35, 0.02, 0.12), new THREE.Vector3(-0.35, 0.02, 0.34)],
      [new THREE.Vector3(-0.55, 0.02, -0.1), new THREE.Vector3(-0.55, 0.02, 0.55), new THREE.Vector3(-0.55, 0.02, 1.05)],
      [new THREE.Vector3(-0.92, 0.02, -0.65), new THREE.Vector3(-1.45, 0.02, -0.65), new THREE.Vector3(-1.85, 0.02, -0.78)],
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
        this.trackGeo(new THREE.TubeGeometry(curve, 24, 0.032, 8, false)),
        this.busShaderMat,
      );
      busGroup.add(pulseSheath);
    }

    const packetGeo = this.trackGeo(new THREE.SphereGeometry(0.048, 10, 10));
    const packetMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
    this.signalPulses = new THREE.InstancedMesh(packetGeo, packetMat, this.signalCurves.length * 3);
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

  private initPhysicsWorld() {
    this.physicsWorld = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.82, 0),
    });

    const addStaticBox = (hw: number, hh: number, hd: number, x: number, y: number, z: number) => {
      const b = new CANNON.Body({ mass: 0 });
      b.addShape(new CANNON.Box(new CANNON.Vec3(hw, hh, hd)));
      b.position.set(x, y, z);
      this.physicsWorld!.addBody(b);
    };

    // Floor desk plane + PCB + GPU shroud + VRM heatsink colliders
    const floorBody = new CANNON.Body({ mass: 0 });
    floorBody.addShape(new CANNON.Plane());
    floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    floorBody.position.set(0, -0.22, 0);
    this.physicsWorld.addBody(floorBody);

    addStaticBox(2.6, 0.08, 2.2, 0, 0.06, 0); // PCB
    addStaticBox(1.9, 0.44, 0.34, -0.02, 0.6, 1.15); // GPU
    addStaticBox(1.2, 0.28, 0.34, -0.35, 0.4, -1.62); // VRM top
    addStaticBox(0.55, 0.38, 0.95, 1.22, 0.5, -0.68); // RAM

    this.physicsDropGeo = this.trackGeo(new THREE.BoxGeometry(0.32, 0.18, 0.32));
    this.physicsDropMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe28743,
        roughness: 0.24,
        metalness: 0.92,
      }),
    );
  }

  public dropCalibrationMass() {
    if (!this.physicsWorld || !this.physicsDropGeo || !this.physicsDropMat) return;
    if (this.dynamicBodies.length >= 6) {
      const oldest = this.dynamicBodies.shift()!;
      this.physicsWorld.removeBody(oldest.body);
      this.scene.remove(oldest.mesh);
    }

    const offsetX = (Math.random() - 0.5) * 1.4;
    const offsetZ = (Math.random() - 0.5) * 1.6;
    const body = new CANNON.Body({
      mass: 0.45,
      position: new CANNON.Vec3(offsetX, 3.25, offsetZ),
      angularVelocity: new CANNON.Vec3(
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 6,
      ),
    });
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.16, 0.09, 0.16)));
    this.physicsWorld.addBody(body);

    const mesh = new THREE.Mesh(this.physicsDropGeo, this.physicsDropMat);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.position.set(offsetX, 3.25, offsetZ);
    this.scene.add(mesh);
    this.dynamicBodies.push({ body, mesh });
    this.needsIdleRender = true;
    this.callbacks.onPhysicsCountChange?.(this.dynamicBodies.length);
    if (this.isSoftwareGl || this.prefersReducedMotion) {
      for (let i = 0; i < 45; i++) this.stepPhysics(1 / 60);
      this.requestRender();
    }
  }

  public clearPhysicsBodies() {
    if (!this.physicsWorld) return;
    for (const item of this.dynamicBodies) {
      this.physicsWorld.removeBody(item.body);
      this.scene.remove(item.mesh);
    }
    this.dynamicBodies = [];
    this.needsIdleRender = true;
    this.callbacks.onPhysicsCountChange?.(0);
    if (this.isSoftwareGl) this.requestRender();
  }

  private stepPhysics(delta: number) {
    if (!this.physicsWorld || this.dynamicBodies.length === 0) return;
    this.physicsWorld.step(1 / 60, delta, 3);
    for (const item of this.dynamicBodies) {
      item.mesh.position.set(item.body.position.x, item.body.position.y, item.body.position.z);
      item.mesh.quaternion.set(
        item.body.quaternion.x,
        item.body.quaternion.y,
        item.body.quaternion.z,
        item.body.quaternion.w,
      );
    }
  }

  private updateSignalPulses(elapsed: number) {
    if (this.busShaderMat) {
      this.busShaderMat.uniforms.uTime.value = elapsed;
    }
    if (this.iridescentDieMat) {
      this.iridescentDieMat.uniforms.uTime.value = elapsed;
    }
    if (this.xrayMat) {
      this.xrayMat.uniforms.uTime.value = elapsed;
    }
    this.thermalMats.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
    });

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
      // The data describes the assembled board. Convert to the part's local frame
      // before applying the animated group transform, or the lateral offset doubles.
      SCRATCH_VEC3.set(
        entry.anchor[0] - entry.group.position.x,
        entry.anchor[1] - entry.baseY,
        entry.anchor[2] - entry.group.position.z,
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

  private frameBoard(width: number, height: number) {
    // Preserve a useful horizontal field of view in portrait workbenches.
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(18.5)) * Math.max(1, 1.17 / aspect)),
    );
    this.camera.updateProjectionMatrix();
  }

  public refreshHudAnchors() {
    this.camera?.updateMatrixWorld();
    this.projectAnchorsToHud();
  }

  private applyComponentHighlight() {
    if (this.renderLens !== 'studio') return;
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
          mat.emissive.setHex(0x91d432);
          mat.emissiveIntensity = this.blueprintMode ? 0.72 : 0.42;
        } else if (isHovered) {
          mat.emissive.setHex(0xbbeb84);
          mat.emissiveIntensity = this.blueprintMode ? 0.5 : 0.25;
        } else {
          const isBusActive = id === 'bus';
          const isThermalLoad =
            id === 'vrm' &&
            (this.workloadProfile === 'container-build' ||
              this.workloadProfile === 'gaming-shader');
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

  public setRenderLens(lens: RenderLens) {
    this.renderLens = lens;
    this.componentGroups.forEach((entry, compId) => {
      const showWire = this.blueprintMode || lens === 'xray';
      for (const seg of entry.wireframes) {
        seg.visible = showWire;
      }
      for (const mesh of entry.meshes) {
        if (mesh instanceof THREE.InstancedMesh) continue;
        const orig = this.originalMeshMats.get(mesh);
        if (!orig) continue;
        if (lens === 'thermal') {
          mesh.material = this.thermalMats.get(compId) ?? orig;
        } else if (lens === 'xray') {
          mesh.material = this.xrayMat ?? orig;
        } else {
          mesh.material = orig;
        }
      }
    });
    if (this.busShaderMat) {
      this.busShaderMat.uniforms.uBlueprint.value =
        this.blueprintMode || lens === 'xray' ? 1 : 0;
    }
    if (lens === 'studio') {
      this.applyComponentHighlight();
    }
    this.needsIdleRender = true;
    if (this.isSoftwareGl || this.prefersReducedMotion) this.requestRender();
  }

  public setComponentAlerts(alerts: Record<string, HardwareAlertLevel>) {
    this.componentAlerts = alerts;
    this.applyComponentHighlight();
    if (this.isSoftwareGl || this.prefersReducedMotion) this.requestRender();
  }

  public setWorkloadProfile(profile: WorkloadProfile) {
    this.workloadProfile = profile;
    const heatBoost =
      profile === 'gaming-shader'
        ? 0.95
        : profile === 'container-build'
          ? 0.65
          : profile === 'nousb-toram'
            ? 0.45
            : 0;
    this.thermalMats.forEach((m) => {
      m.uniforms.uWorkloadBoost.value = heatBoost;
    });
    if (this.iridescentDieMat) {
      this.iridescentDieMat.uniforms.uLoad.value = Math.max(0.2, heatBoost);
    }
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
      this.busShaderMat.uniforms.uBlueprint.value =
        enabled || this.renderLens === 'xray' ? 1 : 0;
    }
    this.componentGroups.forEach((entry) => {
      for (const seg of entry.wireframes) {
        seg.visible = enabled || this.renderLens === 'xray';
      }
    });
    if (this.renderLens === 'studio') {
      for (const mesh of this.solidMeshes) {
        if (Array.isArray(mesh.material)) continue;
        const mat = mesh.material;
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.transparent = enabled;
          mat.opacity = enabled ? 0.24 : 1;
          mat.needsUpdate = true;
        }
      }
      this.applyComponentHighlight();
    }
    this.needsIdleRender = true;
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

  /**
   * Smoothly choreographs camera azimuth + board explode from GSAP ScrollTrigger scrub progress [0..1].
   */
  public setScrollChoreography(progress: number) {
    const p = Math.max(0, Math.min(1, progress));
    this.explodedTarget = p;
    this.controls.autoRotate = false;
    const angle = 0.78 + p * 0.65;
    const radius = 8.9 - p * .4;
    const yHeight = 6.55 - p * 1.85;
    this.cameraGoalPos = new THREE.Vector3(Math.cos(angle) * radius, yHeight, Math.sin(angle) * radius);
    this.cameraGoalTarget = new THREE.Vector3(0, 0.44 + p * 0.58, 0);
    this.needsIdleRender = true;
    if (this.isSoftwareGl || this.prefersReducedMotion) {
      this.explodedCurrent = p;
      this.applyExplodedPositions();
      this.camera.position.copy(this.cameraGoalPos);
      this.controls.target.copy(this.cameraGoalTarget);
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.controls.update();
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
      this.cameraGoalPos = new THREE.Vector3(5.25, 6.55, 7.22);
      this.cameraGoalTarget = new THREE.Vector3(0, 0.44, 0);
      if (preset === 'reset') {
        this.setExploded(false);
        this.setBlueprintMode(false);
        this.setRenderLens('studio');
        this.clearPhysicsBodies();
      }
    } else if (preset === 'top') {
      this.cameraGoalPos = new THREE.Vector3(0.01, 7.6, 0.45);
      this.cameraGoalTarget = new THREE.Vector3(0, 0.2, 0);
    } else if (preset === 'side') {
      this.cameraGoalPos = new THREE.Vector3(6.2, 1.85, 0.35);
      this.cameraGoalTarget = new THREE.Vector3(0, 0.65, 0);
    }

    if (
      (this.isSoftwareGl || this.prefersReducedMotion) &&
      this.cameraGoalPos &&
      this.cameraGoalTarget
    ) {
      this.camera.position.copy(this.cameraGoalPos);
      this.controls.target.copy(this.cameraGoalTarget);
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.controls.update();
      this.projectAnchorsToHud();
      this.requestRender();
    }
  }

  /**
   * Explicit non-wheel camera dolly zoom so desktop/Lenis wheel scroll never traps in 3D canvas.
   */
  public zoomByFactor(factor: number) {
    if (!this.controls || !this.camera) return;
    this.cameraGoalPos = null;
    this.cameraGoalTarget = null;
    this.controls.autoRotate = false;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 3.5, 13.5);
    offset.setLength(nextDist);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.needsIdleRender = true;
    this.projectAnchorsToHud();
    if (this.isSoftwareGl || this.prefersReducedMotion) this.requestRender();
  }

  private applyExplodedPositions() {
    this.componentGroups.forEach((entry) => {
      entry.group.position.y = entry.baseY + entry.explodedY * this.explodedCurrent;
    });
    // Lift CPU IHS off the iridescent dies + lift NVMe graphene shield off controller/NAND dies
    if (this.cpuIhsGroup) {
      this.cpuIhsGroup.position.y = this.explodedCurrent * 0.44;
    }
    if (this.nvmeCoverGroup) {
      this.nvmeCoverGroup.position.y = this.explodedCurrent * 0.32;
    }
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
    const nonPcb = hits.find((h) => h.object.userData.componentId !== 'pcb');
    return (nonPcb ?? hits[0]).object.userData.componentId ?? null;
  }

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    this.updatePointer(e);
    if (!this.prefersReducedMotion && !this.isSoftwareGl) {
      this.parallaxTarget.x = THREE.MathUtils.clamp(-this.pointer.y * 0.024, -0.03, 0.03);
      this.parallaxTarget.y = THREE.MathUtils.clamp(this.pointer.x * 0.032, -0.04, 0.04);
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
    if (dist > 6) return;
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
    dom.style.touchAction = 'pan-y';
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
      this.frameBoard(w, h);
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

  public requestRender() {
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
      this.callbacks.onPostRender?.(this.renderer.domElement);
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

      let animating = !this.prefersReducedMotion || this.dynamicBodies.length > 0;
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

      if (this.dynamicBodies.length > 0) {
        animating = true;
        this.stepPhysics(delta);
      }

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
      this.callbacks.onPostRender?.(this.renderer.domElement);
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

    this.clearPhysicsBodies();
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
