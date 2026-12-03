export type GraphicsCategory =
  | 'Motion & Typography'
  | '3D & WebXR'
  | 'GPU & Shaders'
  | 'Audio, Physics & Wasm';

export interface GraphicsTechSpec {
  id: string;
  num: string;
  name: string;
  category: GraphicsCategory;
  liveHere: boolean;
  summary: string;
  linuxStackNote: string;
  rolePattern: string;
  actionHint?: 'glsl-thermal' | 'glsl-xray' | 'ascii' | 'physics' | 'gsap-tour';
}

export const GRAPHICS_STACK_SPECS: GraphicsTechSpec[] = [
  {
    id: 'three-js',
    num: '01',
    name: 'Three.js (WebGL2 + PBR)',
    category: '3D & WebXR',
    liveHere: true,
    summary:
      'Drives our interactive 3D ATX motherboard scene: beveled ExtrudeGeometry PCBs, twin bent copper heatpipes, brushed metal bump maps, and instanced fin arrays.',
    linuxStackNote: 'Firefox / Chromium -> ANGLE / EGL -> Mesa Vulkan or OpenGL -> DRM/KMS',
    rolePattern: 'Core 3D scene graph, ACES Filmic lighting & raycast component picking',
  },
  {
    id: 'glsl-wgsl',
    num: '02',
    name: 'GLSL / WGSL Custom Shaders',
    category: 'GPU & Shaders',
    liveHere: true,
    summary:
      'Custom vertex & fragment shaders running directly on the GPU. Powers our iridescent silicon chiplets, FLIR Ironbow Thermal IR lens, Fresnel X-Ray, and DMA pulses.',
    linuxStackNote: 'Compiled by Mesa NIR / SPIR-V (GLSL 4.60 or WGSL via WebGPU Dawn)',
    rolePattern: 'Iridescent materials, thermal fields, Fresnel edge glow & signal pulses',
    actionHint: 'glsl-thermal',
  },
  {
    id: 'gsap-scrolltrigger',
    num: '03',
    name: 'GSAP + ScrollTrigger',
    category: 'Motion & Typography',
    liveHere: true,
    summary:
      'Maps continuous scroll position straight into 3D camera orbit azimuth/pitch and exploded chassis depth across the 4 hardware walkthrough stages.',
    linuxStackNote: 'VSynced frame loop aligned cleanly with Wayland / Mutter / KWin frame callbacks',
    rolePattern: 'Scroll-scrubbed 3D camera trajectories & multi-stage timelines',
    actionHint: 'gsap-tour',
  },
  {
    id: 'lenis',
    num: '04',
    name: 'Lenis Smooth Scroll',
    category: 'Motion & Typography',
    liveHere: true,
    summary:
      'Normalizes mouse-wheel and trackpad inertia globally on Linux desktop browsers while leaving nested terminal and code block scroll containers unaffected.',
    linuxStackNote: 'libinput scroll events -> compositor vsync -> GSAP ticker RAF sync',
    rolePattern: 'Damped wheel interpolation synced via lenis.on("scroll", ScrollTrigger.update)',
  },
  {
    id: 'cannon-rapier',
    num: '05',
    name: 'Cannon-es / Rapier Physics',
    category: 'Audio, Physics & Wasm',
    liveHere: true,
    summary:
      'Rigid-body gravity, angular velocity, and box/plane collision response. Click "Drop Mass" on the 3D PCB to drop calibration copper weights onto the GPU & VRM surfaces.',
    linuxStackNote: 'Runs deterministically in JS/WASM CPU worker alongside WebGL transforms',
    rolePattern: 'Rigid-body gravity (-9.82 m/s²), restitution & collision manifolds',
    actionHint: 'physics',
  },
  {
    id: 'canvas-ui',
    num: '06',
    name: 'Canvas UI / GPU Post Filters',
    category: 'GPU & Shaders',
    liveHere: true,
    summary:
      'Real-time post-processing passes (ASCII monospace luminance filter, fluid refraction, grain, heatmaps) composited cleanly over WebGL/DOM surfaces.',
    linuxStackNote: 'Canvas2D / WebGL framebuffer blit over compositor layers',
    rolePattern: 'Real-time ASCII glyph quantization & shader post-processing passes',
    actionHint: 'ascii',
  },
  {
    id: 'webgpu',
    num: '07',
    name: 'WebGPU (Compute + Render)',
    category: 'GPU & Shaders',
    liveHere: true,
    summary:
      'Modern low-overhead GPU API supporting WGSL compute shaders, indirect drawing, and Three.js r171+ WebGPURenderer one-line drop-in backends.',
    linuxStackNote: 'Chromium Dawn / Firefox WGPU over Vulkan (Mesa RADV, Intel ANV, NVK/nvidia)',
    rolePattern: 'Hardware adapter telemetry & WGSL GPU compute pipelines',
  },
  {
    id: 'web-audio-hrtf',
    num: '08',
    name: 'Web Audio API (3D HRTF)',
    category: 'Audio, Physics & Wasm',
    liveHere: true,
    summary:
      'Spatial 3D audio synthesizer using PannerNode HRTF ear filtering anchored to PCB component XYZ coordinates and rigid-body mass drop impacts (opt-in toggle).',
    linuxStackNote: 'Routes through PipeWire / PulseAudio low-latency graph in Linux browsers',
    rolePattern: 'Opt-in HRTF 3D coordinate panning & procedural envelope synthesis',
  },
  {
    id: 'wasm',
    num: '09',
    name: 'WebAssembly (Wasm)',
    category: 'Audio, Physics & Wasm',
    liveHere: true,
    summary:
      'Binary portable bytecode executing complex math, codecs, and physics simulations at near-native speed cleanly inside browser sandboxes.',
    linuxStackNote: 'Compiled straight to x86_64/ARM64 machine code by SpiderMonkey / V8 TurboFan',
    rolePattern: '68-byte inline checksum Wasm benchmark & WASM physics acceleration',
  },
  {
    id: 'css-scroll-driven',
    num: '10',
    name: 'CSS Scroll-Driven Animations',
    category: 'Motion & Typography',
    liveHere: true,
    summary:
      'Native browser animation-timeline: view() rules running strictly on the GPU compositor thread without JS frame listeners or main-thread jank.',
    linuxStackNote: 'Composited directly in Chromium viz / Firefox WebRender layers',
    rolePattern: 'Zero-JS compositor heading reveals paired cleanly with reduced-motion guards',
  },
  {
    id: 'variable-fonts',
    num: '11',
    name: 'Variable Fonts + Kinetic Typography',
    category: 'Motion & Typography',
    liveHere: true,
    summary:
      'Bundled offline Space Grotesk Variable (.woff2) morphing weight seamlessly (300..700 wght axis) on scroll and interactive hover without external network requests.',
    linuxStackNote: 'FreeType + HarfBuzz variable axis rasterization inside Linux browser engines',
    rolePattern: 'Continuous font-variation-settings "wght" morphing & optical tracking',
  },
  {
    id: 'webxr',
    num: '12',
    name: 'WebXR (Inline, VR & AR)',
    category: '3D & WebXR',
    liveHere: true,
    summary:
      'Browser-native spatial sessions (inline, immersive-vr, immersive-ar) probed live via navigator.xr.isSessionSupported across desktop, Quest, and Vision Pro.',
    linuxStackNote: 'OpenXR runtime on Linux via Monado / SteamVR + Chromium WebXR flag',
    rolePattern: 'Live XR session capability probing without forcing headset lock-in',
  },
  {
    id: 'rive',
    num: '13',
    name: 'Rive State Machines',
    category: 'Motion & Typography',
    liveHere: false,
    summary:
      'Interactive state-machine vector runtimes built for responsive hover states, dial feedback, and micro-telemetry controls without frame drops.',
    linuxStackNote: 'Renders to WebGL2/Canvas via C++/Wasm vector tessellation cleanly on Linux',
    rolePattern: 'Interactive state graphs (Idle -> Hover -> Stress -> Fault)',
  },
  {
    id: 'lottie',
    num: '14',
    name: 'Lottie Vector Motion',
    category: 'Motion & Typography',
    liveHere: false,
    summary:
      'Lightweight JSON/dotLottie vector animations exported from After Effects/Figma for crisp resolution-independent technical diagrams.',
    linuxStackNote: 'SVG / Canvas 2D renderer — tiny bundle impact & zero driver quirks',
    rolePattern: 'Linear vector iconography & crisp UI explainers',
  },
  {
    id: 'r3f',
    num: '15',
    name: 'React Three Fiber',
    category: '3D & WebXR',
    liveHere: false,
    summary:
      'Declarative React reconciler over Three.js allowing component composition, hooks (useFrame), and JSX scene trees for React apps.',
    linuxStackNote: 'Same underlying Three.js WebGL2/WebGPU pipeline as our direct engine',
    rolePattern: 'Declarative React scene tree alternative to imperative Three.js class wrappers',
  },
  {
    id: 'playcanvas',
    num: '16',
    name: 'PlayCanvas (WebGPU + WebGL2)',
    category: '3D & WebXR',
    liveHere: false,
    summary:
      'Open-source engine featuring native WebGPU backend, Gaussian Splatting, HDR post-processing, and GPU particle systems.',
    linuxStackNote: 'Chromium WebGPU on Linux with Mesa RADV/ANV Vulkan >= 1.3',
    rolePattern: 'High-density WebGPU particles, Gaussian Splatting & PBR asset workflows',
  },
  {
    id: 'babylon-webgpu',
    num: '17',
    name: 'Babylon.js + WebGPU Compute',
    category: 'GPU & Shaders',
    liveHere: false,
    summary:
      'Battery-included TypeScript 3D engine featuring native WebGPU compute shaders for browser ocean surfaces, cloth, and large-scale environments.',
    linuxStackNote: 'WebGL2 & WebGPU native across modern Linux Mesa Vulkan / NVIDIA stacks',
    rolePattern: 'Node material editor, scene inspector & WebGPU compute simulations',
  },
  {
    id: 'spline',
    num: '18',
    name: 'Spline 3D',
    category: '3D & WebXR',
    liveHere: false,
    summary:
      'Browser-based visual 3D editor exporting interactive scenes directly into websites with baked lighting and orbit controls.',
    linuxStackNote: 'Runs in browser via Chromium/Mesa; export scenes to lighter GLB in strict builds',
    rolePattern: 'Rapid visual 3D prototyping & interactive product hero scenes',
  },
  {
    id: 'unicorn-studio',
    num: '19',
    name: 'Unicorn Studio',
    category: 'GPU & Shaders',
    liveHere: false,
    summary:
      'No-code WebGL effect studio generating liquid distortion, particle fields, and magnetic cursor layers without authoring raw GLSL.',
    linuxStackNote: 'Compiles down to standard WebGL fragment passes on Linux Chromium & Firefox',
    rolePattern: 'No-code shader background & refractive UI effect authoring',
  },
];
