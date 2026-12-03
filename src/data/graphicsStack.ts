export interface GraphicsTechSpec {
  id: string;
  name: string;
  category: 'Motion & Scroll' | '3D & Rendering' | 'GPU & Shaders' | 'Physics';
  liveHere: boolean;
  summary: string;
  linuxStackNote: string;
  rolePattern: string;
  actionHint?: 'glsl-thermal' | 'glsl-xray' | 'ascii' | 'physics' | 'gsap-tour';
}

export const GRAPHICS_STACK_SPECS: GraphicsTechSpec[] = [
  {
    id: 'three-js',
    name: 'Three.js (WebGL2 + PBR)',
    category: '3D & Rendering',
    liveHere: true,
    summary:
      'Drives our interactive 3D ATX motherboard scene: beveled ExtrudeGeometry PCBs, twin bent TubeGeometry copper heatpipes, brushed metal normal/bump maps, and instanced fin arrays.',
    linuxStackNote: 'Firefox / Chromium -> ANGLE / EGL -> Mesa Vulkan or OpenGL -> DRM/KMS',
    rolePattern: 'Core 3D scene graph, ACES Filmic lighting & raycast component picking',
  },
  {
    id: 'glsl-wgsl',
    name: 'GLSL / WGSL Custom Shaders',
    category: 'GPU & Shaders',
    liveHere: true,
    summary:
      'Vertex + fragment shaders running directly on the GPU. Powers our thin-film iridescent silicon die, FLIR Ironbow Thermal IR lens, Fresnel PCB X-Ray, and traveling PCIe DMA pulses.',
    linuxStackNote: 'Compiled by Mesa NIR / SPIR-V (GLSL 4.60 or WGSL via WebGPU Dawn)',
    rolePattern: 'Iridescent materials, thermal fields, Fresnel edge glow & signal pulses',
    actionHint: 'glsl-thermal',
  },
  {
    id: 'gsap-scrolltrigger',
    name: 'GSAP + ScrollTrigger',
    category: 'Motion & Scroll',
    liveHere: true,
    summary:
      'Choreographs continuous scroll progress directly into 3D camera orbit azimuth/pitch and exploded chassis depth across the 4 hardware walkthrough stages.',
    linuxStackNote: 'VSynced frame loop aligned cleanly with Wayland / Mutter / KWin frame callbacks',
    rolePattern: 'Scroll-scrubbed 3D camera trajectories & multi-stage timelines',
    actionHint: 'gsap-tour',
  },
  {
    id: 'lenis',
    name: 'Lenis Smooth Scroll',
    category: 'Motion & Scroll',
    liveHere: true,
    summary:
      'Normalizes mouse-wheel and trackpad inertia globally across desktop Chromium & Firefox on Linux without hijacking nested terminal or code block scrollbars.',
    linuxStackNote: 'libinput scroll events -> compositor vsync -> GSAP ticker RAF sync',
    rolePattern: 'Damped wheel interpolation synced via lenis.on("scroll", ScrollTrigger.update)',
  },
  {
    id: 'cannon-rapier',
    name: 'Cannon-es / Rapier Physics',
    category: 'Physics',
    liveHere: true,
    summary:
      'Real-time rigid-body gravity, angular velocity, and box/plane collision response. Click "Drop Mass" on the 3D PCB to drop calibration copper weights onto the GPU & VRM surfaces.',
    linuxStackNote: 'Runs deterministically in JS/WASM CPU worker alongside WebGL transforms',
    rolePattern: 'Rigid-body gravity (-9.82 m/s²), restitution & collision manifolds',
    actionHint: 'physics',
  },
  {
    id: 'canvas-ui',
    name: 'Canvas UI / GPU Post Filters',
    category: 'GPU & Shaders',
    liveHere: true,
    summary:
      'Live post-processing passes (ASCII monospace luminance filter, CRT/VHS grain, fluid refractive overlays) composited over WebGL or DOM surfaces.',
    linuxStackNote: 'Canvas2D / WebGL framebuffer blit over compositor layers',
    rolePattern: 'Real-time ASCII glyph quantization & shader post-processing passes',
    actionHint: 'ascii',
  },
  {
    id: 'rive',
    name: 'Rive State Machines',
    category: 'Motion & Scroll',
    liveHere: false,
    summary:
      'Interactive binary state-machine vector runtimes built for responsive hover states, actuator feedback, and micro-telemetry controls without frame drops.',
    linuxStackNote: 'Renders to WebGL2/Canvas via C++/WASM vector tessellation cleanly on Linux browsers',
    rolePattern: 'Button/dial state graphs (Idle -> Hover -> Stress -> Fault)',
  },
  {
    id: 'lottie',
    name: 'Lottie Vector Motion',
    category: 'Motion & Scroll',
    liveHere: false,
    summary:
      'Lightweight JSON/dotLottie vector animations exported from After Effects/Figma for resolution-independent onboarding diagrams.',
    linuxStackNote: 'SVG / Canvas 2D renderer — tiny bundle impact & zero binary driver quirks',
    rolePattern: 'Linear vector iconography & crisp UI explainers',
  },
  {
    id: 'r3f',
    name: 'React Three Fiber',
    category: '3D & Rendering',
    liveHere: false,
    summary:
      'Declarative React reconciler over Three.js allowing component composition, hooks (useFrame), and JSX scene trees for React apps.',
    linuxStackNote: 'Same underlying Three.js WebGL2/WebGPU pipeline as our direct engine',
    rolePattern: 'Declarative React scene tree alternative to imperative Three.js class wrappers',
  },
  {
    id: 'playcanvas',
    name: 'PlayCanvas (WebGPU + WebGL2)',
    category: '3D & Rendering',
    liveHere: false,
    summary:
      'Open-source engine featuring native WebGPU backend, Gaussian Splatting, HDR bloom pipelines, and GPU compute particle systems.',
    linuxStackNote: 'Chromium --enable-unsafe-webgpu on Linux with Mesa RADV/ANV Vulkan >= 1.3',
    rolePattern: 'High-density WebGPU particles, Gaussian Splatting & PBR asset workflows',
  },
  {
    id: 'babylon-js',
    name: 'Babylon.js',
    category: '3D & Rendering',
    liveHere: false,
    summary:
      'Battery-included TypeScript 3D engine bundling node-based material editor, built-in scene inspector, physics plugins, and WebGPU support.',
    linuxStackNote: 'WebGL2 & WebGPU native across Chromium/Firefox on modern Linux distros',
    rolePattern: 'Turnkey 3D inspector tooling, Havok physics bridge & PBR scene graph',
  },
  {
    id: 'spline',
    name: 'Spline 3D',
    category: '3D & Rendering',
    liveHere: false,
    summary:
      'Browser-based visual 3D editor exporting compact runtime scenes with orbit interactions, lighting baked in, and quick React embeds.',
    linuxStackNote: 'Runs in browser via Chromium/Mesa; export scenes to lighter GLB/Three.js in perf-critical builds',
    rolePattern: 'Rapid visual 3D prototyping & interactive product hero scenes',
  },
];

