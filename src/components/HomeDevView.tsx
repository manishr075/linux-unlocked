import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Monitor,
  Play,
  Terminal,
  User,
} from 'lucide-react';
import { MotherboardViewer, type MotherboardViewerHandle } from './MotherboardViewer';
import { GraphicsLabPanel } from './GraphicsLabPanel';
import { MACHINE_STACK_LAYERS } from '../data/hardware';
import { ATLAS_FEATURED_PREVIEWS } from '../data/atlasFeatured';
import { autocompleteInput } from '../engines/vfs';
import { useAppStore } from '../store/AppStoreContext';
import { SpotlightCard } from './MotionPrimitives';

gsap.registerPlugin(ScrollTrigger);

const ECOSYSTEM_ROWS = [
  {
    layer: 'Distributions',
    role: 'Complete, curated OS combining kernel, apps, defaults, and security updates.',
    examples: 'Ubuntu, Fedora Workstation, Linux Mint, Debian, openSUSE, Arch',
    route: '/distributions',
  },
  {
    layer: 'Desktop Environments',
    role: 'Interchangeable graphical shell, taskbar, settings, and Wayland compositor.',
    examples: 'GNOME, KDE Plasma 6, Cinnamon, XFCE, COSMIC',
    route: '/experience',
  },
  {
    layer: 'Package Managers',
    role: 'Cryptographically signed repositories and universal XDG Portal sandboxes.',
    examples: 'APT (.deb), DNF / Zypper (.rpm), Pacman, Flatpak (Flathub)',
    route: '/discover?module=package-managers',
  },
  {
    layer: 'Open Standards',
    role: 'Shared protocols preventing single-vendor lock-in across desktops and clouds.',
    examples: 'POSIX, Wayland, PipeWire, XDG Portals, OCI Containers, Vulkan',
    route: '/learn?article=atlas-opensource-ecosystem',
  },
];

const MINI_TERMINAL_PRESETS = [
  'fastfetch',
  'ls -la',
  'cat /etc/os-release | grep NAME',
  'lspci -nnk | grep amdgpu',
  'tree',
];

const LAYER_TO_HARDWARE: Record<string, string> = {
  apps: 'cpu',
  processes: 'cpu',
  kernel: 'bus',
  drivers: 'bus',
  storage: 'nvme',
  memory: 'ram',
  cpu: 'cpu',
};

const HARDWARE_WALKTHROUGH_BEATS = [
  {
    id: 'beat-pcb',
    num: '01',
    title: 'ATX Silicon & ACPI Discovery',
    detail: 'Motherboard buses expose every PCIe & USB lane to Linux via ACPI at boot.',
    componentId: 'pcb',
    explode: 0.14,
    blueprint: false,
    signal: false,
  },
  {
    id: 'beat-cpu',
    num: '02',
    title: 'CPU IHS Lift & Ring 0/3',
    detail: 'IHS separates to expose dual iridescent GLSL silicon chiplets + syscall gate.',
    componentId: 'cpu',
    explode: 0.48,
    blueprint: false,
    signal: true,
  },
  {
    id: 'beat-nvme',
    num: '03',
    title: 'NVMe Heatsink Lift & DMA',
    detail: 'Shield separates to reveal Phison controller & NAND dies feeding VFS page cache.',
    componentId: 'nvme',
    explode: 0.78,
    blueprint: true,
    signal: true,
  },
  {
    id: 'beat-gpu',
    num: '04',
    title: 'DRM/KMS Graphics & Wayland',
    detail: 'Kernel mode-setting pairs with Mesa Vulkan/OpenGL and triple-fan thermal load.',
    componentId: 'gpu',
    explode: 1.0,
    blueprint: false,
    signal: true,
  },
] as const;

interface HomeDevViewProps {
  initialComponent: string | null;
  initialDriverPreset: string | null;
}

export const HomeDevView: React.FC<HomeDevViewProps> = ({
  initialComponent,
  initialDriverPreset,
}) => {
  const { setSiteMode, runCommand, cwd, vfs, terminalHistory } = useAppStore();
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [tracing, setTracing] = useState(false);
  const [tracedHwId, setTracedHwId] = useState<string | null>(null);
  const [walkthroughBeatIdx, setWalkthroughBeatIdx] = useState<number | null>(null);
  const [walkthroughExplode, setWalkthroughExplode] = useState<number | null>(null);
  const [walkthroughBlueprint, setWalkthroughBlueprint] = useState<boolean | null>(null);
  const [walkthroughFocusCam, setWalkthroughFocusCam] = useState(false);
  const [scrollProgress, setScrollProgress] = useState<number | null>(null);
  const [scrollTourPaused, setScrollTourPaused] = useState(false);
  const [autoTourActive, setAutoTourActive] = useState(false);
  const [miniInput, setMiniInput] = useState('');
  const [miniHistoryIdx, setMiniHistoryIdx] = useState<number | null>(null);
  const [miniLines, setMiniLines] = useState<
    Array<{ cmd: string; cwd: string; out: string[]; error?: boolean }>
  >([
    {
      cmd: 'uname -sr',
      cwd: '/home/learner',
      out: ['Linux 6.12.8-unlocked (WebGL2 + GSAP ScrollTrigger + Cannon.js Dev Bench)'],
    },
  ]);

  const traceTimerRef = useRef<number | null>(null);
  const workbenchAnchorRef = useRef<HTMLDivElement | null>(null);
  const viewerActionsRef = useRef<MotherboardViewerHandle | null>(null);
  const scrubTrackRef = useRef<HTMLDivElement | null>(null);
  const beatRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasScrolledRef = useRef(false);

  useEffect(() => {
    return () => {
      if (traceTimerRef.current) window.clearInterval(traceTimerRef.current);
    };
  }, []);

  const applyWalkthroughBeat = (idx: number, focusCam = true) => {
    const beat = HARDWARE_WALKTHROUGH_BEATS[idx];
    if (!beat) return;
    setWalkthroughBeatIdx(idx);
    setTracedHwId(beat.componentId);
    setWalkthroughExplode(beat.explode);
    setWalkthroughBlueprint(beat.blueprint);
    setWalkthroughFocusCam(focusCam);
  };

  // Continuous GSAP + ScrollTrigger choreography across the 4 hardware beats
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const track = scrubTrackRef.current;
    if (reduced || !track) return;

    const onScroll = () => {
      if (window.scrollY > 120) hasScrolledRef.current = true;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: track,
        start: 'top 80%',
        end: 'bottom 28%',
        scrub: 0.4,
        onUpdate: (self) => {
          if (!hasScrolledRef.current || scrollTourPaused || autoTourActive) return;
          const p = self.progress;
          setScrollProgress(p);
          const beatIdx = Math.min(
            HARDWARE_WALKTHROUGH_BEATS.length - 1,
            Math.floor(p * HARDWARE_WALKTHROUGH_BEATS.length),
          );
          const beat = HARDWARE_WALKTHROUGH_BEATS[beatIdx];
          if (beat) {
            setWalkthroughBeatIdx(beatIdx);
            setTracedHwId(beat.componentId);
            setWalkthroughExplode(null);
            setWalkthroughBlueprint(beat.blueprint);
            setWalkthroughFocusCam(false);
          }
        },
      });
    }, scrubTrackRef);

    return () => {
      window.removeEventListener('scroll', onScroll);
      ctx.revert();
    };
  }, [scrollTourPaused, autoTourActive]);

  useEffect(() => {
    if (!autoTourActive) return;
    let step = walkthroughBeatIdx ?? 0;
    const id = window.setInterval(() => {
      step = (step + 1) % HARDWARE_WALKTHROUGH_BEATS.length;
      applyWalkthroughBeat(step, true);
    }, 2400);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTourActive]);

  const activeLayer = MACHINE_STACK_LAYERS[activeLayerIdx];

  const handleTraceSignal = () => {
    if (tracing) return;
    setTracing(true);
    setActiveLayerIdx(0);
    setTracedHwId(LAYER_TO_HARDWARE[MACHINE_STACK_LAYERS[0].id] ?? 'cpu');
    let step = 0;
    traceTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= MACHINE_STACK_LAYERS.length) {
        if (traceTimerRef.current) window.clearInterval(traceTimerRef.current);
        traceTimerRef.current = null;
        setTracing(false);
      } else {
        setActiveLayerIdx(step);
        setTracedHwId(LAYER_TO_HARDWARE[MACHINE_STACK_LAYERS[step].id] ?? 'cpu');
      }
    }, 520);
  };

  const executeMini = (cmd: string) => {
    const clean = cmd.trim();
    if (!clean) return;
    const prevCwd = cwd;
    const res = runCommand(clean);
    if (res.clear) {
      setMiniLines([]);
    } else {
      setMiniLines((prev) => [
        ...prev.slice(-4),
        { cmd: clean, cwd: prevCwd, out: res.output, error: res.error },
      ]);
    }
    setMiniInput('');
    setMiniHistoryIdx(null);
  };

  const handleMiniKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      setMiniInput((curr) => autocompleteInput(curr, vfs, cwd));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (terminalHistory.length === 0) return;
      const nextIdx =
        miniHistoryIdx === null ? terminalHistory.length - 1 : Math.max(0, miniHistoryIdx - 1);
      setMiniHistoryIdx(nextIdx);
      setMiniInput(terminalHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (miniHistoryIdx === null) return;
      if (miniHistoryIdx >= terminalHistory.length - 1) {
        setMiniHistoryIdx(null);
        setMiniInput('');
      } else {
        const nextIdx = miniHistoryIdx + 1;
        setMiniHistoryIdx(nextIdx);
        setMiniInput(terminalHistory[nextIdx]);
      }
    }
  };

  const handleGraphicsLabTrigger = (
    action: 'glsl-thermal' | 'glsl-xray' | 'ascii' | 'physics' | 'gsap-tour',
  ) => {
    workbenchAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (action === 'gsap-tour') {
      setScrollTourPaused(false);
      setAutoTourActive(true);
      applyWalkthroughBeat(0, true);
    } else if (action === 'glsl-xray') {
      setAutoTourActive(false);
      setScrollTourPaused(true);
      viewerActionsRef.current?.applyLens('xray');
      setTracedHwId('pcb');
    } else if (action === 'glsl-thermal') {
      setAutoTourActive(false);
      setScrollTourPaused(true);
      viewerActionsRef.current?.applyLens('thermal');
      setTracedHwId('vrm');
    } else if (action === 'ascii') {
      setAutoTourActive(false);
      setScrollTourPaused(true);
      viewerActionsRef.current?.enableAscii(true);
    } else if (action === 'physics') {
      setAutoTourActive(false);
      setScrollTourPaused(true);
      viewerActionsRef.current?.applyLens('studio');
      viewerActionsRef.current?.dropMass();
    }
  };

  return (
    <div
      data-testid="home-dev-view"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 pt-6 pb-10"
    >
      {/* ENGINEER HERO + FULL SILICON & SHADER WORKBENCH */}
      <section aria-labelledby="hero-heading" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#60A5FA]">
              <span className="px-2 py-0.5 rounded bg-[#101012] border border-[#3B82F6]/40">
                MODE::DEV
              </span>
              <span className="text-[#8F8F99]">
                Three.js + GLSL Shaders + Cannon.js Physics + GSAP ScrollTrigger + Lenis
              </span>
            </div>

            <h1
              id="hero-heading"
              className="kinetic-var font-display font-bold text-3xl sm:text-5xl leading-[1.06] tracking-tight text-[#FAFAFA]"
            >
              Silicon to Wayland.{' '}
              <span className="text-[#60A5FA]">Zero-abstraction observability.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#A1A1AA] max-w-2xl leading-relaxed">
              Inspect multi-layer PCB hardware under FLIR GLSL thermography, Fresnel X-Ray, live ASCII post filters, rigid-body gravity calibration drops, Ring 0/3 syscall tracing, and GRUB2 partition boot paths.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2">
            <Link
              to="/terminal"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5" />
              Open Terminal
            </Link>
            <Link
              to="/compatibility"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#101012] hover:bg-[#18181B] border border-[#27272A] text-[#FAFAFA] text-xs font-mono transition-colors whitespace-nowrap"
            >
              Decode lspci
            </Link>
            <button
              type="button"
              onClick={() => setSiteMode('user')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#101012] border border-[#27272A] text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
            >
              <User className="w-3.5 h-3.5" />
              User View
            </button>
          </div>
        </div>

        <div ref={workbenchAnchorRef} id="workbench-stage" className="space-y-4">
          <div className="lg:sticky lg:top-20 z-20">
            <MotherboardViewer
              actionsRef={viewerActionsRef}
              externalSelectedId={tracedHwId}
              externalSignalActive={
                tracing ||
                (walkthroughBeatIdx !== null && HARDWARE_WALKTHROUGH_BEATS[walkthroughBeatIdx].signal)
              }
              externalExplodeAmount={walkthroughExplode}
              externalScrollProgress={scrollTourPaused || autoTourActive ? null : scrollProgress}
              externalBlueprint={walkthroughBlueprint}
              externalFocusCamera={walkthroughFocusCam}
              initialComponent={initialComponent}
              initialDriverPreset={initialDriverPreset}
              onUserInteract={() => {
                setAutoTourActive(false);
                setScrollTourPaused(true);
                setWalkthroughExplode(null);
                setWalkthroughBlueprint(null);
                setTracedHwId(null);
              }}
            />
          </div>

          {/* GSAP ScrollTrigger Continuous Choreography Beats */}
          <div
            ref={scrubTrackRef}
            className="rounded-lg border border-[#27272A] bg-[#101012]/95 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono text-[#A1A1AA]">
                <Layers className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>0x01 // GSAP ScrollTrigger 3D Scrollytelling · Scroll or click stages</span>
              </div>
              <div className="flex items-center gap-2">
                {scrollTourPaused && (
                  <button
                    type="button"
                    onClick={() => setScrollTourPaused(false)}
                    className="px-2.5 py-1 text-[11px] font-mono rounded bg-[#18181B] border border-[#3F3F46] text-[#A1A1AA] hover:text-[#FAFAFA]"
                  >
                    Resume Scroll Sync
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setScrollTourPaused(false);
                    setAutoTourActive((prev) => {
                      const next = !prev;
                      if (next) {
                        applyWalkthroughBeat(walkthroughBeatIdx ?? 0, true);
                      }
                      return next;
                    });
                  }}
                  aria-pressed={autoTourActive}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono rounded border transition-colors ${
                    autoTourActive
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'bg-[#18181B] border-[#3F3F46] text-[#60A5FA] hover:bg-[#27272A]'
                  }`}
                >
                  <Play className="w-3 h-3" />
                  {autoTourActive ? 'Stop 3D Tour' : 'Auto-Tour 3D'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {HARDWARE_WALKTHROUGH_BEATS.map((beat, idx) => {
                const active = walkthroughBeatIdx === idx;
                return (
                  <button
                    key={beat.id}
                    ref={(el) => {
                      beatRefs.current[idx] = el;
                    }}
                    data-beat-idx={idx}
                    type="button"
                    onClick={() => {
                      setAutoTourActive(false);
                      setScrollTourPaused(false);
                      applyWalkthroughBeat(idx, true);
                    }}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      active
                        ? 'bg-[#18181B] border-[#3B82F6] shadow-md'
                        : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#60A5FA]">
                      <span>STAGE {beat.num}</span>
                      <span>{Math.round(beat.explode * 100)}% EXPLODED</span>
                    </div>
                    <div className="text-xs font-semibold text-[#FAFAFA] mt-1">{beat.title}</div>
                    <p className="text-[11px] text-[#A1A1AA] mt-1 leading-relaxed">{beat.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 7-LAYER KERNEL STACK */}
      <section aria-labelledby="stack-heading" className="space-y-6 pt-12 border-t border-[#27272A]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono text-[#60A5FA]">0x02 // KERNEL &amp; USER SPACE SYSCALL TRACE</p>
            <h2 id="stack-heading" className="scroll-driven-reveal font-display font-semibold text-2xl sm:text-3xl text-[#FAFAFA]">
              Trace open() from Ring 3 userspace across NVMe DMA
            </h2>
          </div>
          <button
            type="button"
            onClick={handleTraceSignal}
            disabled={tracing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {tracing ? 'Tracing Bus Signal...' : 'Trace open() Syscall'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 space-y-2" role="listbox" aria-label="7-layer operating system stack">
            {MACHINE_STACK_LAYERS.map((layer, idx) => {
              const isSelected = idx === activeLayerIdx;
              return (
                <button
                  key={layer.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveLayerIdx(idx);
                    setTracedHwId(LAYER_TO_HARDWARE[layer.id] ?? 'cpu');
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#18181B] border-[#3B82F6] translate-x-1'
                      : 'bg-[#101012] border-[#27272A] hover:border-[#3F3F46]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#8F8F99] tabular-nums w-5 shrink-0">
                      L{layer.level}
                    </span>
                    <span className="text-sm font-medium text-[#FAFAFA] truncate">{layer.name}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#60A5FA] whitespace-nowrap shrink-0">
                    {layer.space}
                  </span>
                </button>
              );
            })}
          </div>

          <SpotlightCard className="lg:col-span-6 rounded-lg border border-[#27272A] bg-[#101012] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[#8F8F99]">
                <span>Layer {activeLayer.level}/7</span>
                <span className="text-[#60A5FA]">{activeLayer.space}</span>
              </div>
              <h3 className="text-xl font-semibold text-[#FAFAFA]">{activeLayer.name}</h3>
              <p className="text-sm text-[#A1A1AA]">{activeLayer.summary}</p>
              <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3.5 space-y-1">
                <div className="text-[11px] font-mono text-[#34D399]">Active Trace Event</div>
                <p className="text-xs sm:text-sm font-mono text-[#FAFAFA]">{activeLayer.traceEvent}</p>
              </div>
              <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">{activeLayer.detail}</p>
            </div>
            <pre className="rounded-md bg-[#09090B] border border-[#27272A] px-3 py-2 text-xs font-mono text-[#60A5FA] overflow-x-auto">
              $ {activeLayer.command}
            </pre>
          </SpotlightCard>
        </div>
      </section>

      {/* MODERN WEB 3D / GLSL / PHYSICS / MOTION STACK ON LINUX */}
      <GraphicsLabPanel onTriggerWorkbenchAction={handleGraphicsLabTrigger} />

      {/* INLINE TERMINAL + ECOSYSTEM MATRIX */}
      <section aria-labelledby="sandbox-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-12 border-t border-[#27272A]">
        <SpotlightCard className="lg:col-span-7 rounded-lg border border-[#27272A] bg-[#101012] p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-mono text-[#60A5FA]">0x04 // SANDBOX SHELL</p>
              <h2 id="sandbox-heading" className="font-display font-semibold text-2xl text-[#FAFAFA] mt-1">
                Execute virtual VFS &amp; proc probes inline
              </h2>
            </div>
            <Link
              to="/terminal"
              className="text-xs font-mono text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              Full Playground →
            </Link>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MINI_TERMINAL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => executeMini(preset)}
                className="px-2.5 py-1 text-xs font-mono rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#27272A] text-[#60A5FA] transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          <div
            data-lenis-prevent
            className="rounded-lg bg-[#09090B] border border-[#27272A] p-4 font-mono text-xs space-y-2.5 min-h-[190px] max-h-[240px] overflow-y-auto"
          >
            {miniLines.map((entry, i) => (
              <div key={`${entry.cmd}-${i}`} className="space-y-1">
                <div className="text-[#60A5FA]">
                  learner@sandbox:<span className="text-[#D4D4D8]">{entry.cwd}</span>$ {entry.cmd}
                </div>
                {entry.out.map((line, j) => (
                  <div
                    key={j}
                    className={`whitespace-pre-wrap ${entry.error ? 'text-[#F59E0B]' : 'text-[#FAFAFA]'}`}
                  >
                    {line}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeMini(miniInput);
            }}
            className="flex items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#09090B] border border-[#27272A] focus-within:border-[#3B82F6]">
              <Terminal className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
              <input
                type="text"
                value={miniInput}
                onChange={(e) => setMiniInput(e.target.value)}
                onKeyDown={handleMiniKeyDown}
                autoComplete="off"
                spellCheck={false}
                placeholder="fastfetch | lspci -nnk | cat /etc/os-release..."
                aria-label="Run a safe command in the mini terminal"
                className="w-full bg-transparent font-mono text-xs text-[#FAFAFA] placeholder-[#8F8F99] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-xs font-mono text-[#FAFAFA] transition-colors whitespace-nowrap"
            >
              Exec
            </button>
          </form>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-5 rounded-lg border border-[#27272A] bg-[#101012] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#60A5FA]">0x05 // ECOSYSTEM MATRIX</p>
            <h3 className="font-display font-semibold text-xl text-[#FAFAFA]">
              Architectural Separation of Concerns
            </h3>
          </div>
          <div className="divide-y divide-[#27272A] border-t border-b border-[#27272A] text-xs">
            {ECOSYSTEM_ROWS.map((row) => (
              <div key={row.layer} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#FAFAFA]">{row.layer}</div>
                  <div className="font-mono text-[11px] text-[#8F8F99] mt-0.5">{row.examples}</div>
                </div>
                <Link to={row.route} className="font-mono text-[#60A5FA] hover:underline shrink-0">
                  →
                </Link>
              </div>
            ))}
          </div>
          <Link
            to="/experience"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-[#FAFAFA] text-xs font-mono transition-colors"
          >
            <Monitor className="w-4 h-4 text-[#60A5FA]" />
            Open Wayland Desktop + Flatseal Sim
          </Link>
        </SpotlightCard>
      </section>

      {/* LINUX ATLAS DIRECTORY */}
      <section aria-labelledby="atlas-preview-heading" className="space-y-6 pt-12 border-t border-[#27272A]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#60A5FA]">0x06 // LINUX ATLAS REFERENCE</p>
            <h2 id="atlas-preview-heading" className="font-display font-semibold text-2xl text-[#FAFAFA]">
              14 Technical Domains &amp; Primary Sources
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FAFAFA] text-[#09090B] text-xs font-semibold"
            >
              <BookOpen className="w-3.5 h-3.5" /> 12-Module Track
            </Link>
            <Link
              to="/sources"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#101012] border border-[#27272A] text-xs font-mono text-[#FAFAFA]"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" /> Citations
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ATLAS_FEATURED_PREVIEWS.map((article) => (
            <SpotlightCard
              key={article.id}
              className="rounded-lg border border-[#27272A] bg-[#101012] hover:border-[#3F3F46]"
            >
              <Link
                to={`/learn?article=${article.id}`}
                className="group p-5 h-full flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs font-mono text-[#8F8F99]">
                    {article.category} · {article.readMinutes} min
                  </div>
                  <h3 className="text-base font-semibold text-[#FAFAFA] group-hover:text-white">
                    {article.title}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">{article.summary}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-[#60A5FA] group-hover:underline">
                  Read specs <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </SpotlightCard>
          ))}
        </div>
      </section>
    </div>
  );
};
