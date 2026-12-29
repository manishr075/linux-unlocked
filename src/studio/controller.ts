import { createRenderer, type Laptop } from './renderer';
import type { Artwork } from './display';
import { poses } from './poses';

export { decodeLaptop } from './renderer';

// Own the render loop outside React. Static, hidden and off-screen views stop requesting frames.
export function attachLaptop(
  canvas: HTMLCanvasElement,
  laptop: Laptop,
  art: Artwork,
  initialPhase: number,
  getReveal: () => number,
  onLoss: () => void,
  onReady: () => void,
) {
  const engine = createRenderer(canvas, laptop, art);
  // Software rasterizers share the CPU with the rest of the page. Start on demand,
  // keeping drag, keyboard and boot steps live. Play opts into continuous motion.
  const gl = canvas.getContext('webgl2')!;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const device = String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  const software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(device);
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  const { signal } = abort;
  let width = 0,
    frame = 0,
    last = 0,
    time = 0;
  let visible = true,
    paused = software,
    phase = initialPhase,
    bootPose = initialPhase || 1;
  let rotation = 0,
    tilt = 0,
    parallax = 0,
    elevation = 0;
  let drag: { pointer: number; x: number; y: number; turn: number; tilt: number } | undefined;
  let [yaw, pitch, roll, lid]: readonly number[] = poses[initialPhase];
  let bob = 0,
    ready = false;
  function invalidate() {
    if (!frame && !document.hidden && visible && width && !signal.aborted)
      frame = requestAnimationFrame(render);
  }
  // A settled boot step can sleep until the next input.
  // Waking it on scroll also covers the transition back into the hero.
  let animateUntil = 0;
  function wake() {
    animateUntil = performance.now() + 1800;
    invalidate();
  }
  function render(now: number) {
    frame = 0;
    if (signal.aborted || !visible || document.hidden || !width) return;
    const still = media.matches || paused;
    const dt = Math.min(0.075, Math.max(0, now - last) / 1000);
    if (!still && !drag && dt < 0.032) return invalidate();
    last = now;
    if (!still) time += dt;
    // Keep the last lid and camera angles when scrolling back from any step.
    const progress = still ? Number(phase > 0) : getReveal();
    const start = poses[0];
    const end = poses[bootPose];
    const turn = start[0] + (end[0] - start[0]) * progress;
    const look = start[1] + (end[1] - start[1]) * progress;
    const bank = start[2] + (end[2] - start[2]) * progress;
    const angle = start[3] + (end[3] - start[3]) * progress;
    const idle = still || drag ? 0 : 1 - progress;
    const targetYaw = turn + rotation + idle * (parallax + Math.sin(time * 0.53) * 0.032);
    const targetTilt = Math.min(0.64, Math.max(0.08, look + tilt + idle * elevation));
    const alpha = still ? 1 : 1 - Math.exp(-(drag ? 24 : 5.8) * dt);
    yaw += (targetYaw - yaw) * alpha;
    pitch += (targetTilt - pitch) * alpha;
    roll += (bank - roll) * alpha;
    lid += (angle - lid) * alpha;
    bob += (idle * Math.sin(time * 1.23) * 0.0026 - bob) * alpha;
    engine.draw(width, yaw, pitch, roll, lid, phase, bob);
    if (!ready) {
      ready = true;
      onReady();
    }
    if (!still && (progress < 1 || now < animateUntil)) invalidate();
  }
  const resize = new ResizeObserver(([entry]) => {
    const w = entry.contentRect.width;
    width = Math.min(software ? 960 : 1320, Math.round(w * Math.min(devicePixelRatio, 1.8)));
    invalidate();
  });
  resize.observe(canvas);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  observer.observe(canvas);
  window.addEventListener(
    'scroll',
    () => {
      if (!paused && !media.matches && visible && getReveal() < 1) wake();
    },
    { signal, passive: true },
  );
  function reset() {
    rotation = tilt = parallax = elevation = 0;
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    wake();
  }
  function nudge(delta: number) {
    rotation += delta;
    wake();
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, turn: rotation, tilt };
      parallax = elevation = 0;
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (drag && e.pointerId === drag.pointer) {
        rotation = drag.turn + ((e.clientX - drag.x) * 5.4) / canvas.clientWidth;
        tilt = Math.max(-0.24, Math.min(0.34, drag.tilt + (e.clientY - drag.y) * 0.0045));
        wake();
      } else if (e.pointerType === 'mouse') {
        parallax = (e.offsetX / canvas.clientWidth - 0.5) * 0.22;
        elevation = (e.offsetY / canvas.clientHeight - 0.5) * 0.127;
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      parallax = elevation = 0;
    },
    { signal },
  );
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      drag = undefined;
      wake();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', wake, { signal });
  media.addEventListener('change', wake, { signal });
  canvas.addEventListener('webglcontextlost', onLoss, { signal });
  return {
    nudge,
    reset,
    initiallyPaused: software,
    setPhase(index: number) {
      if (phase === index) return;
      phase = index;
      if (index) bootPose = index;
      reset();
    },
    pause(value: boolean) {
      paused = value;
      wake();
    },
    destroy() {
      abort.abort();
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      engine.dispose();
    },
  };
}
