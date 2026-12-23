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
  Terminal,
} from 'lucide-react';
import { DISCOVER_MODULES } from '../data/discover';
import { useAppStore } from '../store/AppStoreContext';
import type { attachWorkstation } from '../studio/controller';

const sequence = [
  {
    title: 'Firmware',
    tag: 'Power on',
    text: 'On a typical UEFI PC, the firmware sets up memory and finds a boot entry on a drive. Linux hasn’t started yet. The firmware is choosing what to run first.',
    alt: 'The case opens to reveal the mainboard. The display shows the UEFI memory check.',
  },
  {
    title: 'Boot loader',
    tag: 'Load the kernel',
    text: 'A boot loader such as GRUB can offer a choice of systems. Pick Linux and it loads the kernel and usually a small starter filesystem, the initramfs, into memory.',
    alt: 'The monitor displays a boot menu with Linux selected.',
  },
  {
    title: 'Linux kernel',
    tag: 'Connect the hardware',
    text: 'The kernel takes control of the CPU, manages memory and starts drivers. Early tools in the initramfs help find and mount the real root filesystem.',
    alt: 'The processor and memory are visible as Linux detects devices and mounts the root filesystem.',
  },
  {
    title: 'User space',
    tag: 'Start your session',
    text: 'The first process, often systemd, starts services and a login screen. Sign in and your desktop launches. Your terminal is one of the apps that can now ask the kernel to do work.',
    alt: 'The computer is assembled. A terminal on the desktop shows the logged-in user.',
  },
];

function Model({ phase, reveal }: { phase: number; reveal: RefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof attachWorkstation> | null>(null);
  const [mode, setMode] = useState<'loading' | 'live' | 'poster'>('loading');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const target = canvas.current!;
    let cancelled = false;
    const fallback = () => {
      if (cancelled) return;
      setMode('poster');
      engine.current?.destroy();
      engine.current = null;
    };
    const net = navigator as Navigator & { connection?: { saveData?: boolean } };
    const load = async () => {
      if (net.connection?.saveData || !window.WebGL2RenderingContext) return fallback();
      try {
        if (!target.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' }))
          return fallback();
        const { attachWorkstation } = await import('../studio/controller');
        if (cancelled) return;
        engine.current = attachWorkstation(
          target,
          () => reveal.current,
          fallback,
          () => {
            if (cancelled) return;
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
      cancelled = true;
      engine.current?.destroy();
      engine.current = null;
    };
  }, [reveal]);
  useEffect(() => {
    engine.current?.setPhase(phase);
  }, [phase, mode]);
  useEffect(() => {
    engine.current?.pause(paused);
  }, [paused, mode]);

  const assetRoot = import.meta.env.BASE_URL;
  const live = mode === 'live';
  const description = phase
    ? sequence[phase - 1].alt
    : 'An ivory computer with a glowing green pixel penguin on a curved CRT and a mechanical keyboard.';
  return (
    <div className="studio-model" data-phase={phase} data-renderer={mode}>
      <div className="turntable">
        <div className="studio-halo" aria-hidden="true" />
        <div className="studio-object">
          {!live && (
            <img
              src={assetRoot + 'workstation-' + phase + '.webp'}
              fetchPriority="high"
              width="1392"
              height="1243"
              alt={description}
            />
          )}
          <canvas
            ref={canvas}
            role="img"
            aria-label={description}
            aria-hidden={!live}
            aria-describedby="rotate-help"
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
        <span className="studio-legend">{phase ? sequence[phase - 1].tag : 'LU–01'}</span>
        {live ? (
          <>
            <span id="rotate-help">
              <MoveHorizontal size={16} /> Drag to rotate
              <span className="sr-only"> or use the left and right arrow keys. Home resets the view.</span>
            </span>
            <button
              onClick={() => engine.current?.reset()}
              aria-label="Reset workstation view"
              title="Reset view"
            >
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
        ) : (
          <span>{phase ? 'Boot sequence' : 'Linux workstation'}</span>
        )}
      </div>
    </div>
  );
}

export function BootTour() {
  const { state } = useAppStore();
  const next = DISCOVER_MODULES.find((m) => !state.completedDiscoverIds.includes(m.id));
  const [step, setStep] = useState(0);
  const [tour, setTour] = useState(false);
  const steps = useRef<HTMLElement>(null);
  // Keep per-frame scroll data out of React state. Only the midpoint changes the UI.
  const reveal = useRef(0);
  useEffect(() => {
    const update = () => {
      const section = steps.current;
      if (!section) return;
      const top = section.getBoundingClientRect().top;
      const middle = Math.min(window.innerHeight * 0.68, 710, (top + window.scrollY) * 0.73);
      const distance = Math.min(window.innerHeight * 0.36, 280);
      const t = Math.max(0, Math.min(1, 0.5 + (middle - top) / distance));
      reveal.current = t * t * (3 - 2 * t);
      setTour(t >= 0.5);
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
    <div className="studio">
      <div className="site-width boot-tour">
        <section className="intro-copy" aria-labelledby="hero-heading">
          <div>
            <div className="studio-tag">
              <i /> Interactive Linux lab
            </div>
            <h1 id="hero-heading">
              <span>Linux</span>{' '}
              <span>
                Unlocked<b>.</b>
              </span>
            </h1>
            <p>
              Take a computer apart, run your first commands and explore a Linux desktop. Right in your
              browser.
            </p>
            <div className="hero-actions">
              <Link className="action primary" to={next ? '/discover?module=' + next.id : '/discover'}>
                {!next
                  ? 'Review lessons'
                  : state.completedDiscoverIds.length
                    ? 'Resume lessons'
                    : 'Start learning'}
                <ArrowUpRight size={20} />
              </Link>
              <Link className="action" to="/terminal">
                <Terminal size={19} /> Try terminal
              </Link>
            </div>
          </div>
          <a className="boot-link" href="#boot">
            <span>
              <ArrowDown size={17} />
            </span>{' '}
            Scroll to boot
          </a>
        </section>
        <Model phase={tour ? step + 1 : 0} reveal={reveal} />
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
          <Link to="/experience" className="inline-link">
            Open the desktop simulator <ArrowUpRight size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}
