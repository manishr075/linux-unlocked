import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  MoveHorizontal,
  Pause,
  Play,
  RotateCcw,
  Box,
  Moon,
  Sunset,
  CircleOff,
  Power,
  Clock3,
  ListChecks,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { attachLaptop } from '../studio/controller';
import laptopUrl from '../studio/framework-13.glb?url';

const sequence = [
  {
    title: 'Firmware',
    tag: 'Power on',
    text: 'On a typical UEFI PC, the firmware sets up memory and finds a boot entry on a drive. Linux hasn’t started yet. The firmware is choosing what to run first.',
    alt: 'The laptop shows a UEFI memory check and looks for boot devices.',
  },
  {
    title: 'Boot loader',
    tag: 'Load the kernel',
    text: 'A boot loader such as GRUB can offer a choice of systems. Pick Linux and it loads the kernel and usually a small starter filesystem, the initramfs, into memory.',
    alt: 'The laptop displays a GRUB menu with Linux selected.',
  },
  {
    title: 'Linux kernel',
    tag: 'Connect the hardware',
    text: 'The kernel takes control of the CPU, manages memory and starts drivers. Early tools in the initramfs help find and mount the real root filesystem.',
    alt: 'The laptop shows the Linux kernel detecting the CPU, loading drivers and mounting the root filesystem.',
  },
  {
    title: 'User space',
    tag: 'Start your session',
    text: 'The first process, often systemd, starts services and a login screen. Sign in and your desktop launches. Your terminal is one of the apps that can now ask the kernel to do work.',
    alt: 'The whoami command in a desktop terminal shows the logged-in user, learner.',
  },
];

const scenes = [
  ['moonrise', 'Moonrise', Moon],
  ['sunset', 'Sunset', Sunset],
  ['plain', 'Plain background', CircleOff],
] as const;

async function loadArt(name: string) {
  const image = new Image();
  image.src = import.meta.env.BASE_URL + name + '.webp';
  await image.decode();
  return image;
}

function saveData() {
  return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}

function SceneSwitch({ scene }: { scene: string }) {
  const { updateDesktopPrefs } = useAppStore();
  return (
    <div role="group" aria-label="Background scene" className="scene-switch">
      {scenes.map(([value, label, Icon]) => (
        <button
          key={value}
          aria-pressed={scene === value}
          aria-label={label}
          title={label}
          onClick={() => updateDesktopPrefs({ scene: value })}
        >
          <Icon size={17} />
        </button>
      ))}
    </div>
  );
}

function Model({ phase, reveal, scene }: { phase: number; reveal: RefObject<number>; scene: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof attachLaptop> | null>(null);
  const [renderer, setMode] = useState<'idle' | 'live' | 'poster'>('idle');
  const [requested, setRequested] = useState(false);
  const mode = requested && renderer === 'idle' ? 'loading' : renderer;
  const focusModel = useRef(false);
  const latestPhase = useRef(phase);
  const enable = () => setRequested(true);
  // A jump to the app checker can skip this entire section. Let the reader
  // settle on a visible boot diagram before starting WebGL automatically.
  useEffect(() => {
    if (
      requested ||
      !phase ||
      !navigator.onLine ||
      saveData() ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const target = canvas.current;
    if (!target || !window.IntersectionObserver) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= 0.25) timer = window.setTimeout(enable, 240);
      },
      { threshold: 0.25 },
    );
    observer.observe(target);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [phase, requested]);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!requested) return;
    const target = canvas.current!;
    const abort = new AbortController();
    const { signal } = abort;
    const fallback = () => {
      if (signal.aborted) return;
      setMode('poster');
      engine.current?.destroy();
      engine.current = null;
    };
    const load = async () => {
      if (!window.WebGL2RenderingContext) return fallback();
      try {
        if (!target.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' }))
          return fallback();
        const [studio, data, wallpaper, penguin] = await Promise.all([
          import('../studio/controller'),
          fetch(laptopUrl, { signal }).then((response) => {
            if (!response.ok) throw new Error('Laptop download failed');
            return response.arrayBuffer();
          }),
          loadArt('sunset'),
          loadArt('penguin'),
        ]);
        if (signal.aborted) return;
        const laptop = await studio.decodeLaptop(data);
        if (signal.aborted) return;
        engine.current = studio.attachLaptop(
          target,
          laptop,
          { wallpaper, penguin },
          latestPhase.current,
          () => reveal.current,
          fallback,
          () => {
            if (signal.aborted) return;
            setPaused(engine.current?.initiallyPaused ?? false);
            setMode('live');
          },
        );
      } catch {
        fallback();
      }
    };
    void load();
    return () => {
      abort.abort();
      engine.current?.destroy();
      engine.current = null;
    };
  }, [reveal, requested]);
  useEffect(() => {
    if (mode === 'live' && focusModel.current) {
      canvas.current?.focus({ preventScroll: true });
      focusModel.current = false;
    }
  }, [mode]);
  useEffect(() => {
    latestPhase.current = phase;
    engine.current?.setPhase(phase);
  }, [phase, mode]);
  useEffect(() => {
    engine.current?.pause(paused);
  }, [paused, mode]);

  const assetRoot = import.meta.env.BASE_URL;
  const live = mode === 'live';
  const description = phase
    ? sequence[phase - 1].alt
    : 'A silver Framework Laptop 13 showing a Linux terminal and a pixel penguin against a sunset.';
  return (
    <div className="studio-model" data-phase={phase} data-renderer={mode}>
      <div className="turntable">
        <div className="studio-halo" aria-hidden="true" />
        <div className="studio-object">
          {!live && (
            <img
              src={assetRoot + (phase ? 'framework-' + phase + '.webp' : 'framework.webp')}
              fetchPriority="high"
              width={phase ? 896 : 1008}
              height={phase ? 800 : 900}
              alt={description}
            />
          )}
          {mode === 'idle' && (
            <button
              type="button"
              tabIndex={-1}
              className="activate-model"
              onClick={enable}
              aria-label="Activate 3D laptop"
            />
          )}
          <canvas
            ref={canvas}
            role="img"
            aria-label={description}
            aria-hidden={!live}
            aria-describedby={live ? 'rotate-help' : undefined}
            tabIndex={live ? 0 : -1}
            onKeyDown={(event) => {
              if (!live || !['ArrowLeft', 'ArrowRight', 'Home'].includes(event.key)) return;
              event.preventDefault();
              if (event.key === 'Home') engine.current?.reset();
              else engine.current?.nudge(event.key === 'ArrowLeft' ? -0.26 : 0.26);
            }}
          />
        </div>
      </div>
      <div className="studio-controls">
        {phase ? (
          <span className="studio-legend">{sequence[phase - 1].tag}</span>
        ) : (
          <SceneSwitch scene={scene} />
        )}
        {mode === 'idle' && (
          <button
            type="button"
            className="load-3d"
            onClick={(e) => {
              focusModel.current = e.detail === 0;
              enable();
            }}
          >
            <Box size={17} /> Explore in 3D
          </button>
        )}
        {mode === 'loading' && <span role="status">Loading 3D…</span>}
        {live ? (
          <>
            <span id="rotate-help">
              <MoveHorizontal size={16} /> Drag to rotate
              <span className="sr-only"> or use the left and right arrow keys. Home resets the view.</span>
            </span>
            <button onClick={() => engine.current?.reset()} aria-label="Reset laptop view" title="Reset view">
              <RotateCcw size={15} />
            </button>
            <button
              className="motion-toggle"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? 'Play animation' : 'Pause animation'}
              title={paused ? 'Play animation' : 'Pause animation'}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          </>
        ) : mode === 'poster' ? (
          <span role="status">Static view · 3D unavailable</span>
        ) : null}
      </div>
    </div>
  );
}

export function BootTour() {
  const { state } = useAppStore();
  const picked = state.desktopPrefs.scene;
  const scene = scenes.find(([v]) => v === picked)?.[0] ?? (saveData() ? 'plain' : 'moonrise');
  const [step, setStep] = useState(0);
  const [tour, setTour] = useState(false);
  const steps = useRef<HTMLElement>(null);
  // Keep per-frame scroll data out of React state. Only the midpoint changes the UI.
  const reveal = useRef(0);
  useEffect(() => {
    let showingSteps = false;
    const update = () => {
      const section = steps.current;
      if (!section) return;
      const top = section.getBoundingClientRect().top;
      const middle = Math.min(window.innerHeight * 0.68, 710, (top + window.scrollY) * 0.73);
      const distance = Math.min(window.innerHeight * 0.36, 280);
      const t = Math.max(0, Math.min(1, 0.5 + (middle - top) / distance));
      reveal.current = t * t * (3 - 2 * t);
      if (showingSteps !== t >= 0.5) {
        showingSteps = t >= 0.5;
        setTour(showingSteps);
      }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div className="studio" data-scene={scene}>
      <div className="horizon" aria-hidden="true">
        {scene !== 'plain' && (
          <img
            key={scene}
            fetchPriority="high"
            src={import.meta.env.BASE_URL + scene + '.webp'}
            width="920"
            height="480"
            alt=""
          />
        )}
      </div>
      <div className="site-width boot-tour">
        <section className="intro-copy" aria-labelledby="hero-heading">
          <div>
            <div className="studio-tag">
              <i /> The interactive Linux guide
            </div>
            <h1 id="hero-heading">
              <span>Linux</span>{' '}
              <span>
                Unlocked<b>.</b>
              </span>
            </h1>
            <p>Boot a real Linux desktop in your browser. Try the terminal and check your everyday apps.</p>
            <div className="hero-actions">
              <Link className="action primary" to="/try">
                <Power size={19} strokeWidth={2.4} /> Try Linux
              </Link>
              <Link className="action" to="/#fit">
                <ListChecks size={19} /> Check my apps
              </Link>
            </div>
            <div className="hero-note">No installation or sign-up required</div>
          </div>
          <div className="intro-links">
            <a className="boot-link" href="#boot">
              <span>
                <ArrowDown size={17} />
              </span>{' '}
              How Linux boots
            </a>
            <Link to="/learn/history/" className="boot-link">
              <span>
                <Clock3 size={17} />
              </span>{' '}
              Linux history
            </Link>
          </div>
        </section>
        <Model phase={tour ? step + 1 : 0} reveal={reveal} scene={scene} />
        <section id="boot" className="boot-steps" ref={steps} aria-labelledby="boot-heading">
          <div className="chapter-label">01 / Boot sequence</div>
          <h2 id="boot-heading">
            From power
            <br /> to pixels<span>.</span>
          </h2>
          <div className="step-list">
            {sequence.map((item, i) => (
              <div key={item.title}>
                <button
                  type="button"
                  aria-expanded={step === i}
                  aria-controls={'phase-' + i}
                  onClick={() => setStep(i)}
                >
                  <span>0{i + 1}</span>
                  {item.title}
                  <ArrowRight size={19} />
                </button>
                <p id={'phase-' + i} hidden={step !== i}>
                  {item.text}
                </p>
              </div>
            ))}
          </div>
          <Link to="/try" className="inline-link">
            Start a live Linux session <ArrowUpRight size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}
