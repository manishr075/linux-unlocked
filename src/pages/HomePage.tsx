import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Cpu,
  Gamepad2,
  Layers,
  LockOpen,
  Monitor,
  PackageCheck,
  Play,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { MotherboardViewer } from '../components/MotherboardViewer';
import { MACHINE_STACK_LAYERS } from '../data/hardware';
import { DISTRIBUTIONS } from '../data/distributions';
import { COMPATIBILITY_ENTRIES } from '../data/compatibility';
import { ATLAS_FEATURED_PREVIEWS } from '../data/atlasFeatured';
import { autocompleteInput } from '../engines/vfs';
import { useAppStore } from '../store/AppStoreContext';
import { DistroEmblem } from '../components/SharedVisuals';
import {
  EASE_EDITORIAL,
  MagneticWrapper,
  RevealBlock,
  SpotlightCard,
} from '../components/MotionPrimitives';

const KNOWLEDGE_GAPS = [
  {
    num: '01',
    barrier: 'Opaque Technical Jargon',
    reality: 'Terms like kernel, Wayland, initramfs, and mount points are rarely explained in plain English.',
    solutionLabel: 'Start with Discover (12 Modules)',
    to: '/discover',
  },
  {
    num: '02',
    barrier: 'The Distro Paradox of Choice',
    reality: 'Dozens of Linux names hide the fact that most belong to just 3 core families.',
    solutionLabel: 'Compare Distributions & Quiz',
    to: '/distributions',
  },
  {
    num: '03',
    barrier: 'Command-Line Intimidation',
    reality: 'Everyday desktop Linux does not require a terminal — and learning basic CLI is safe in a sandbox.',
    solutionLabel: 'Try the Terminal Playground',
    to: '/terminal',
  },
  {
    num: '04',
    barrier: 'Hardware & App Anxiety',
    reality: 'Unsure if Wi-Fi, NVIDIA GPUs, Adobe CC, or favorite games work before switching.',
    solutionLabel: 'Verify Compatibility Evidence',
    to: '/compatibility',
  },
  {
    num: '05',
    barrier: 'Fear of Losing Personal Files',
    reality: 'Partitioning without backups causes avoidable disasters; a Live USB lets you test with zero disk risk.',
    solutionLabel: 'Build an 8-Step Migration Plan',
    to: '/migration',
  },
];

const ECOSYSTEM_ROWS = [
  {
    layer: 'Distributions',
    role: 'Complete, curated OS combining kernel, apps, defaults, and security updates.',
    examples: 'Ubuntu, Fedora Workstation, Linux Mint, Debian, openSUSE, Arch',
    route: '/distributions',
  },
  {
    layer: 'Desktop Environments',
    role: 'Interchangeable graphical shell, taskbar, settings, and window compositor.',
    examples: 'GNOME, KDE Plasma 6, Cinnamon, XFCE, COSMIC',
    route: '/experience',
  },
  {
    layer: 'Package Managers',
    role: 'Cryptographically signed repositories and universal desktop sandboxes.',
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

const QUICK_GOALS = [
  {
    id: 'beginner',
    label: 'Familiar Windows-like Desktop',
    recommended: ['linux-mint', 'zorin-os'],
    reason: 'Classic bottom taskbar, zero-surprise LTS updates, and welcoming onboarding.',
  },
  {
    id: 'developer',
    label: 'Modern Developer Workstation',
    recommended: ['fedora', 'ubuntu'],
    reason: 'Fresh kernels, native Podman/Docker containers, and strong upstream tooling.',
  },
  {
    id: 'gaming',
    label: 'PC Gaming & GPU Ready',
    recommended: ['pop-os', 'fedora'],
    reason: 'Streamlined NVIDIA/AMD graphics setup with up-to-date Mesa/Vulkan stacks.',
  },
  {
    id: 'older',
    label: 'Revive an Older Laptop',
    recommended: ['linux-mint', 'debian'],
    reason: 'Lightweight XFCE desktops that stay responsive on 4–8 GB RAM.',
  },
];

const DESKTOP_LOOKS = [
  {
    id: 'cinnamon',
    label: 'Cinnamon Classic',
    distro: 'Linux Mint',
    note: 'Familiar bottom panel, instant app menu & zero-friction transition from Windows.',
  },
  {
    id: 'gnome',
    label: 'GNOME Minimal',
    distro: 'Fedora / Ubuntu',
    note: 'Clean top bar, trackpad workspace gestures & distraction-free flow.',
  },
  {
    id: 'kde',
    label: 'KDE Plasma',
    distro: 'openSUSE / Kubuntu',
    note: 'Precision customization, HDR/Wayland polish & power-user control panels.',
  },
  {
    id: 'tiling',
    label: 'Tiling / COSMIC',
    distro: 'Pop!_OS / Hyprland',
    note: 'Automatic side-by-side window splits controlled cleanly from your keyboard.',
  },
] as const;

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
    explode: 0.12,
    blueprint: false,
    signal: false,
  },
  {
    id: 'beat-cpu',
    num: '02',
    title: 'CPU Privilege Rings (Ring 0 / Ring 3)',
    detail: 'Apps execute safely in Ring 3 and cross cleanly into the Linux kernel via syscalls.',
    componentId: 'cpu',
    explode: 0.48,
    blueprint: false,
    signal: true,
  },
  {
    id: 'beat-nvme',
    num: '03',
    title: 'NVMe PCIe DMA & Virtual File System',
    detail: 'Storage transfers 4 KiB blocks straight into DDR5 page cache with zero CPU waste.',
    componentId: 'nvme',
    explode: 0.78,
    blueprint: true,
    signal: true,
  },
  {
    id: 'beat-gpu',
    num: '04',
    title: 'DRM/KMS Graphics & Wayland',
    detail: 'Kernel mode-setting pairs with open Mesa Vulkan/OpenGL for tear-free frames.',
    componentId: 'gpu',
    explode: 1.0,
    blueprint: false,
    signal: true,
  },
] as const;

export const HomePage: React.FC = () => {
  const { runCommand, cwd, vfs, terminalHistory, updateDesktopPrefs } = useAppStore();
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [tracing, setTracing] = useState(false);
  const [tracedHwId, setTracedHwId] = useState<string | null>(null);
  const [walkthroughBeatIdx, setWalkthroughBeatIdx] = useState<number | null>(null);
  const [walkthroughExplode, setWalkthroughExplode] = useState<number | null>(null);
  const [walkthroughBlueprint, setWalkthroughBlueprint] = useState<boolean | null>(null);
  const [walkthroughFocusCam, setWalkthroughFocusCam] = useState(false);
  const [scrollTourPaused, setScrollTourPaused] = useState(false);
  const [autoTourActive, setAutoTourActive] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(QUICK_GOALS[0].id);
  const [desktopLook, setDesktopLook] = useState<(typeof DESKTOP_LOOKS)[number]['id']>('cinnamon');
  const [miniInput, setMiniInput] = useState('');
  const [miniHistoryIdx, setMiniHistoryIdx] = useState<number | null>(null);
  const [miniLines, setMiniLines] = useState<
    Array<{ cmd: string; cwd: string; out: string[]; error?: boolean }>
  >([
    {
      cmd: 'uname -sr',
      cwd: '/home/learner',
      out: ['Linux 6.12.8-unlocked (Safe In-Memory Browser Sandbox)'],
    },
  ]);

  const traceTimerRef = useRef<number | null>(null);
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

  // Scroll-choreographed 3D hardware beats (activates only after user scrolls down into beats)
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 140) hasScrolledRef.current = true;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const els = beatRefs.current.filter((e): e is HTMLButtonElement => Boolean(e));
    if (els.length === 0) return () => window.removeEventListener('scroll', onScroll);

    const observer = new IntersectionObserver(
      (entries) => {
        if (!hasScrolledRef.current || scrollTourPaused || autoTourActive) return;
        const hit = entries.find((e) => e.isIntersecting);
        if (!hit) return;
        const idx = Number(hit.target.getAttribute('data-beat-idx'));
        if (!Number.isNaN(idx)) {
          applyWalkthroughBeat(idx, false);
        }
      },
      { rootMargin: '-25% 0px -30% 0px', threshold: 0.45 },
    );

    els.forEach((el) => observer.observe(el));
    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [scrollTourPaused, autoTourActive]);

  // Auto-tour cycle (initial beat applied in click handler to keep effect free of sync setState)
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
  const currentGoal = QUICK_GOALS.find((g) => g.id === selectedGoal) ?? QUICK_GOALS[0];
  const activeLookSpec = DESKTOP_LOOKS.find((l) => l.id === desktopLook) ?? DESKTOP_LOOKS[0];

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

  const statusCounts = {
    verified: COMPATIBILITY_ENTRIES.filter((c) => c.status === 'Verified compatible').length,
    reported: COMPATIBILITY_ENTRIES.filter((c) => c.status === 'Reported compatible').length,
    issues: COMPATIBILITY_ENTRIES.filter((c) => c.status === 'Known issues').length,
    unknown: COMPATIBILITY_ENTRIES.filter((c) => c.status === 'Unknown / insufficient evidence').length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24 pt-10 pb-8">
      {/* SECTION 1: KINETIC HERO + 3D "INSIDE THE MACHINE" VISUALIZER */}
      <section aria-labelledby="hero-heading" className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-5">
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#232B3A] bg-[#11151C] text-xs font-mono text-[#60A5FA]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              <span>Precision Operating Systems Atlas · Interactive 3D Hardware & Sandbox</span>
            </m.div>

            <m.h1
              id="hero-heading"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.06, ease: EASE_EDITORIAL }}
              className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.75rem] leading-[1.04] tracking-tight text-[#F3F4F6]"
            >
              Your computer.{' '}
              <span className="bg-gradient-to-r from-[#60A5FA] via-[#93C5FD] to-[#A78BFA] bg-clip-text text-transparent">
                Your freedom.
              </span>
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: EASE_EDITORIAL }}
              className="text-base sm:text-lg text-[#9CA3AF] leading-relaxed max-w-2xl"
            >
              Understand how your machine works from silicon to desktop. Experience Linux safely in
              your browser, compare distributions with honest trade-offs, and plan a zero-regret
              switch.
            </m.p>
          </div>

          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: EASE_EDITORIAL }}
            className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3"
          >
            <MagneticWrapper>
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-lg shadow-[#3B82F6]/20"
              >
                <span>Explore Linux</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </MagneticWrapper>
            <MagneticWrapper>
              <Link
                to="/experience"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-[#F3F4F6] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Monitor className="w-4 h-4 text-[#60A5FA]" />
                <span>Experience Linux</span>
              </Link>
            </MagneticWrapper>
          </m.div>
        </div>

        <m.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.22, ease: EASE_EDITORIAL }}
          className="space-y-4"
        >
          <div className="lg:sticky lg:top-20 z-20">
            <MotherboardViewer
              externalSelectedId={tracedHwId}
              externalSignalActive={
                tracing ||
                (walkthroughBeatIdx !== null && HARDWARE_WALKTHROUGH_BEATS[walkthroughBeatIdx].signal)
              }
              externalExplodeAmount={walkthroughExplode}
              externalBlueprint={walkthroughBlueprint}
              externalFocusCamera={walkthroughFocusCam}
              onUserInteract={() => {
                setAutoTourActive(false);
                setScrollTourPaused(true);
              }}
            />
          </div>

          {/* Scroll-Choreographed 3D Hardware Walkthrough Strip */}
          <div className="rounded-xl border border-[#232B3A] bg-[#11151C]/90 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono text-[#9CA3AF]">
                <Layers className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>3D Hardware Walkthrough · Click a stage or scroll to scrub</span>
              </div>
              <div className="flex items-center gap-2">
                {scrollTourPaused && (
                  <button
                    type="button"
                    onClick={() => setScrollTourPaused(false)}
                    className="px-2.5 py-1 text-[11px] font-mono rounded bg-[#171C26] border border-[#354156] text-[#9CA3AF] hover:text-[#F3F4F6]"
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
                      : 'bg-[#171C26] border-[#354156] text-[#60A5FA] hover:bg-[#232B3A]'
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
                        ? 'bg-[#171C26] border-[#3B82F6] shadow-md'
                        : 'bg-[#0A0C10] border-[#232B3A] hover:border-[#354156]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#60A5FA]">
                      <span>STAGE {beat.num}</span>
                      <span>{Math.round(beat.explode * 100)}% EXPLODED</span>
                    </div>
                    <div className="text-xs font-semibold text-[#F3F4F6] mt-1">{beat.title}</div>
                    <p className="text-[11px] text-[#9CA3AF] mt-1 leading-relaxed">{beat.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </m.div>
      </section>

      {/* SECTION 1B: WHY PEOPLE LOVE LINUX — INTERACTIVE SPOTLIGHT BENTO */}
      <RevealBlock>
        <section aria-labelledby="love-linux-heading" className="space-y-6 pt-4 border-t border-[#232B3A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono text-[#60A5FA]">00 · Why Switch to Linux</p>
              <h2 id="love-linux-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
                A computer that waits on you — not the other way around
              </h2>
            </div>
            <Link
              to="/distributions#quiz"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              Find Your Match in 6 Questions <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Wide Interactive Desktop Look-Switcher Bento Card */}
            <SpotlightCard
              tilt
              className="md:col-span-7 rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#60A5FA]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Interchangeable Desktop Looks
                  </span>
                  <span className="text-[11px] font-mono text-[#6B7280]">
                    {activeLookSpec.distro}
                  </span>
                </div>
                <h3 className="text-xl font-semibold text-[#F3F4F6]">
                  Choose how your OS feels — from familiar to futuristic
                </h3>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                  Unlike locked-in operating systems, Linux separates the kernel from the graphical
                  shell. Prefer a classic taskbar, minimal Mac-style gestures, or keyboard-driven
                  auto-tiling? Click below to preview.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DESKTOP_LOOKS.map((look) => {
                  const active = look.id === desktopLook;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => setDesktopLook(look.id)}
                      className={`relative px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        active ? 'text-white' : 'text-[#9CA3AF] hover:text-[#F3F4F6] bg-[#0A0C10]'
                      }`}
                    >
                      {active && (
                        <m.span
                          layoutId="home-look-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-md bg-[#3B82F6]"
                        />
                      )}
                      <span className="relative z-10">{look.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Miniature Desktop Mockup */}
              <div className="rounded-lg border border-[#232B3A] bg-[#0A0C10] p-3 h-36 flex flex-col justify-between relative overflow-hidden cad-grid-bg">
                {desktopLook === 'gnome' && (
                  <div className="h-5 px-2.5 rounded bg-[#11151C]/95 border border-[#232B3A] flex items-center justify-between text-[10px] font-mono text-[#9CA3AF]">
                    <span className="text-[#60A5FA]">Activities</span>
                    <span>17:58</span>
                    <span>Wi-Fi · Vol</span>
                  </div>
                )}

                <div className="flex-1 flex items-center justify-center gap-2 py-2">
                  {desktopLook === 'tiling' ? (
                    <>
                      <div className="flex-1 h-full rounded border border-[#3B82F6]/60 bg-[#11151C] p-2 font-mono text-[10px] text-[#60A5FA]">
                        tile 1 · nvim
                      </div>
                      <div className="flex-1 h-full flex flex-col gap-1.5">
                        <div className="flex-1 rounded border border-[#8B5CF6]/60 bg-[#11151C] p-1.5 font-mono text-[10px] text-[#A78BFA]">
                          tile 2 · terminal
                        </div>
                        <div className="flex-1 rounded border border-[#232B3A] bg-[#11151C] p-1.5 font-mono text-[10px] text-[#9CA3AF]">
                          tile 3 · browser
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="w-4/5 h-20 rounded-md border border-[#354156] bg-[#11151C]/95 p-2.5 flex flex-col justify-between shadow-lg">
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#9CA3AF]">
                        <span>{activeLookSpec.label}</span>
                        <span className="text-[#10B981]">Wayland</span>
                      </div>
                      <div className="text-[11px] text-[#D1D5DB]">{activeLookSpec.note}</div>
                    </div>
                  )}
                </div>

                {(desktopLook === 'cinnamon' || desktopLook === 'kde') && (
                  <div className="h-6 px-2.5 rounded bg-[#11151C]/95 border border-[#232B3A] flex items-center justify-between text-[10px] font-mono text-[#9CA3AF]">
                    <span className="text-[#60A5FA]">Menu · Files · Term</span>
                    <span>{desktopLook === 'kde' ? 'Plasma 6 · Tray' : 'Cinnamon · 17:58'}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#9CA3AF]">Try this layout live in the browser</span>
                <Link
                  to="/experience"
                  onClick={() => updateDesktopPrefs({ layoutPreset: desktopLook })}
                  className="inline-flex items-center gap-1 font-medium text-[#60A5FA] hover:underline"
                >
                  Open in Desktop Simulator <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </SpotlightCard>

            {/* Right Stack of 2 High-Impact Cards */}
            <div className="md:col-span-5 grid grid-cols-1 gap-4">
              <SpotlightCard
                tilt
                spotlightColor="rgba(16, 185, 129, 0.14)"
                className="rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#34D399]">
                  <span className="inline-flex items-center gap-1.5">
                    <LockOpen className="w-3.5 h-3.5" />
                    Zero Telemetry & Forced Reboots
                  </span>
                  <span>Ownership</span>
                </div>
                <h3 className="text-lg font-semibold text-[#F3F4F6]">
                  Updates apply cleanly while you keep working
                </h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  No full-screen countdown interruptions, no baked-in start-menu ads, and no forced
                  cloud accounts. You decide when to update and when to reboot.
                </p>
              </SpotlightCard>

              <SpotlightCard
                tilt
                spotlightColor="rgba(139, 92, 246, 0.14)"
                className="rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#A78BFA]">
                  <span className="inline-flex items-center gap-1.5">
                    <PackageCheck className="w-3.5 h-3.5" />
                    Signed Software Repositories
                  </span>
                  <span>Flathub · APT · DNF</span>
                </div>
                <h3 className="text-lg font-semibold text-[#F3F4F6]">
                  Install apps without hunting sketchy web installers
                </h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  One cryptographic package center updates your browser, drivers, audio stack, and
                  developer tools together with verifiable signatures.
                </p>
              </SpotlightCard>
            </div>

            {/* Bottom 3-Column Feature Trio */}
            <SpotlightCard
              tilt
              className="md:col-span-4 rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-5 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA]">
                <Zap className="w-3.5 h-3.5" />
                <span>Revives Aging Laptops</span>
              </div>
              <h3 className="text-base font-semibold text-[#F3F4F6]">
                Lean memory footprint on 4–8 GB RAM
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Lightweight desktops like XFCE and Cinnamon stay fast on 7+ year old laptops
                instead of forcing premature hardware upgrades.
              </p>
            </SpotlightCard>

            <SpotlightCard
              tilt
              className="md:col-span-4 rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-5 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA]">
                <Cpu className="w-3.5 h-3.5" />
                <span>Native Cloud & Dev Parity</span>
              </div>
              <h3 className="text-base font-semibold text-[#F3F4F6]">
                Containers run natively — zero VM tax
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Docker, Podman, compilers, and POSIX shells share the same kernel architecture as
                production cloud servers.
              </p>
            </SpotlightCard>

            <SpotlightCard
              tilt
              className="md:col-span-4 rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-5 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-mono text-[#60A5FA]">
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Steam & Proton Momentum</span>
              </div>
              <h3 className="text-base font-semibold text-[#F3F4F6]">
                Honest gaming clarity before you leap
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Thousands of Steam titles run via Proton — and we explicitly warn you about kernel
                anti-cheat games & Adobe CC upfront.
              </p>
            </SpotlightCard>
          </div>
        </section>
      </RevealBlock>

      {/* SECTION 2: THE KNOWLEDGE GAP (Asymmetrical Editorial Breakdown) */}
      <RevealBlock>
        <section aria-labelledby="gap-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4 border-t border-[#232B3A]">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-mono text-[#6B7280]">01 · Why Linux Feels Harder Than It Is</p>
            <h2 id="gap-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
              Closing the five real barriers to understanding Linux
            </h2>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Most people bounce off Linux not because the system is broken, but because explanations
              skip straight to jargon. Every tool in Linux Unlocked targets one concrete barrier.
            </p>
          </div>
          <div className="lg:col-span-8 divide-y divide-[#232B3A] border-t border-b border-[#232B3A]">
            {KNOWLEDGE_GAPS.map((item) => (
              <div
                key={item.num}
                className="py-4 px-2 -mx-2 rounded-lg hover:bg-[#11151C] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-start gap-4">
                  <span className="font-mono text-xs text-[#60A5FA] pt-1 tabular-nums">{item.num}</span>
                  <div>
                    <h3 className="text-base font-semibold text-[#F3F4F6] group-hover:text-[#60A5FA] transition-colors">
                      {item.barrier}
                    </h3>
                    <p className="text-sm text-[#9CA3AF] mt-0.5">{item.reality}</p>
                  </div>
                </div>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] whitespace-nowrap shrink-0"
                >
                  <span>{item.solutionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      </RevealBlock>

      {/* SECTION 3: WHAT IS LINUX? (Kernel vs Complete Distribution) */}
      <RevealBlock>
        <section aria-labelledby="what-is-linux-heading" className="space-y-6 pt-4 border-t border-[#232B3A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono text-[#6B7280]">02 · Core Mental Model</p>
              <h2 id="what-is-linux-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
                Linux Kernel vs. Linux Distribution
              </h2>
            </div>
            <Link
              to="/discover?module=what-is-linux"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              Read Module 01 <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SpotlightCard className="rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-6 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#60A5FA]">Ring 0 · Privileged Core</span>
                <span className="text-[#6B7280]">kernel.org · GPLv2</span>
              </div>
              <h3 className="text-xl font-semibold text-[#F3F4F6]">The Linux Kernel</h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                One shared core program that talks directly to your CPU, RAM, NVMe drive, Wi-Fi card,
                and GPU. It does not draw windows, taskbars, or web browsers on its own.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs font-mono text-[#F3F4F6]">
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">CPU Scheduler</div>
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">Virtual Memory</div>
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">VFS & ext4 / Btrfs</div>
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">In-Tree Drivers</div>
              </div>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(139, 92, 246, 0.14)"
              className="rounded-xl border border-[#232B3A] hover:border-[#354156] bg-[#11151C] p-6 space-y-4"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#A78BFA]">Ring 3 · Complete System</span>
                <span className="text-[#6B7280]">Ubuntu · Fedora · Mint · Arch</span>
              </div>
              <h3 className="text-xl font-semibold text-[#F3F4F6]">A Linux Distribution</h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                A ready-to-install operating system combining the Linux kernel with user-space utilities,
                a graphical desktop (GNOME, KDE, Cinnamon), an installer, and signed software repositories.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs font-mono text-[#F3F4F6]">
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">Desktop Environment</div>
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">Package Manager</div>
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">systemd & Wayland</div>
                <div className="p-2.5 rounded-md bg-[#0A0C10] border border-[#232B3A]">Pre-tested Defaults</div>
              </div>
            </SpotlightCard>
          </div>
        </section>
      </RevealBlock>

      {/* SECTION 4: INSIDE THE MACHINE — INTERACTIVE 7-LAYER STACK WITH SIGNAL TRACING */}
      <RevealBlock>
        <section aria-labelledby="stack-heading" className="space-y-6 pt-4 border-t border-[#232B3A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#6B7280]">03 · Inside the Machine</p>
              <h2 id="stack-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
                Interactive 7-layer stack: trace open() from Ring 3 to NVMe DMA
              </h2>
            </div>
            <button
              type="button"
              onClick={handleTraceSignal}
              disabled={tracing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <Play className="w-3.5 h-3.5" />
              {tracing ? 'Tracing Signal Across 3D Bus...' : 'Trace open() Syscall'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 space-y-2" role="listbox" aria-label="7-layer operating system stack">
              {MACHINE_STACK_LAYERS.map((layer, idx) => {
                const isSelected = idx === activeLayerIdx;
                const spaceTone =
                  layer.space === 'User Space (Ring 3)'
                    ? 'text-[#A78BFA]'
                    : layer.space === 'Kernel Space (Ring 0)'
                      ? 'text-[#60A5FA]'
                      : 'text-[#10B981]';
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
                        ? 'bg-[#171C26] border-[#3B82F6] translate-x-1'
                        : 'bg-[#11151C] border-[#232B3A] hover:border-[#354156]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums w-5 shrink-0">
                        L{layer.level}
                      </span>
                      <span className="text-sm font-medium text-[#F3F4F6] truncate">{layer.name}</span>
                    </div>
                    <span className={`text-[11px] font-mono whitespace-nowrap shrink-0 ${spaceTone}`}>
                      {layer.space}
                    </span>
                  </button>
                );
              })}
            </div>

            <SpotlightCard className="lg:col-span-6 rounded-xl border border-[#232B3A] bg-[#11151C] p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-[#6B7280]">
                  <span>Layer {activeLayer.level} of 7</span>
                  <span className="text-[#60A5FA]">{activeLayer.space}</span>
                </div>
                <h3 className="text-xl font-semibold text-[#F3F4F6]">{activeLayer.name}</h3>
                <p className="text-sm text-[#9CA3AF] leading-relaxed">{activeLayer.summary}</p>

                <div className="rounded-lg bg-[#0A0C10] border border-[#232B3A] p-4 space-y-1.5">
                  <div className="text-[11px] font-mono text-[#60A5FA]">Active Signal Event</div>
                  <p className="text-sm font-mono text-[#F3F4F6] leading-relaxed">
                    {activeLayer.traceEvent}
                  </p>
                </div>

                <p className="text-sm text-[#9CA3AF] leading-relaxed">{activeLayer.detail}</p>
              </div>

              <div className="pt-4 border-t border-[#232B3A] space-y-1.5">
                <div className="text-[11px] font-mono text-[#6B7280]">Inspect this layer on Linux</div>
                <pre className="rounded-md bg-[#0A0C10] border border-[#232B3A] px-3 py-2 text-xs font-mono text-[#60A5FA] overflow-x-auto">
                  $ {activeLayer.command}
                </pre>
              </div>
            </SpotlightCard>
          </div>
        </section>
      </RevealBlock>

      {/* SECTION 5: DISCOVER THE ECOSYSTEM (Tabular Matrix) */}
      <RevealBlock>
        <section aria-labelledby="ecosystem-heading" className="space-y-5 pt-4 border-t border-[#232B3A]">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#6B7280]">04 · Ecosystem Architecture</p>
            <h2 id="ecosystem-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
              How the pieces of the Linux ecosystem fit together
            </h2>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#232B3A] bg-[#11151C]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#232B3A] text-xs font-mono text-[#6B7280] bg-[#0D1016]">
                  <th className="py-3.5 px-5 font-medium">Layer</th>
                  <th className="py-3.5 px-5 font-medium">Responsibility</th>
                  <th className="py-3.5 px-5 font-medium">Key Examples</th>
                  <th className="py-3.5 px-5 font-medium text-right">Explore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3A]">
                {ECOSYSTEM_ROWS.map((row) => (
                  <tr key={row.layer} className="hover:bg-[#171C26]/60 transition-colors">
                    <td className="py-4 px-5 font-medium text-[#F3F4F6] whitespace-nowrap">{row.layer}</td>
                    <td className="py-4 px-5 text-[#9CA3AF]">{row.role}</td>
                    <td className="py-4 px-5 font-mono text-xs text-[#9CA3AF]">{row.examples}</td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <Link
                        to={row.route}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:underline"
                      >
                        Inspect <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </RevealBlock>

      {/* SECTIONS 6 & 7: EXPERIENCE DESKTOP PREVIEW + LIVE MINI-TERMINAL */}
      <RevealBlock>
        <section aria-labelledby="sandbox-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#232B3A]">
          <SpotlightCard className="lg:col-span-5 rounded-xl border border-[#232B3A] bg-[#11151C] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-mono text-[#6B7280]">05 · Browser Desktop Simulator</p>
              <h2 id="sandbox-heading" className="font-display font-semibold text-2xl text-[#F3F4F6]">
                Experience a Linux desktop without installing anything
              </h2>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Launch a safe educational desktop right in your browser: drag, minimize, and maximize
                windows, switch desktop styles, edit shared virtual files, and inspect processes.
              </p>
            </div>

            <div className="rounded-lg border border-[#232B3A] bg-[#0A0C10] p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280] border-b border-[#232B3A] pb-2">
                <span>Linux Unlocked Desktop Demo</span>
                <span>6 Interactive Apps</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono text-[#9CA3AF]">
                <div className="p-2 rounded bg-[#11151C] border border-[#232B3A]">Files (VFS)</div>
                <div className="p-2 rounded bg-[#11151C] border border-[#232B3A]">Terminal</div>
                <div className="p-2 rounded bg-[#11151C] border border-[#232B3A]">Text Editor</div>
                <div className="p-2 rounded bg-[#11151C] border border-[#232B3A]">Sys Monitor</div>
                <div className="p-2 rounded bg-[#11151C] border border-[#232B3A]">Software</div>
                <div className="p-2 rounded bg-[#11151C] border border-[#232B3A]">Settings</div>
              </div>
            </div>

            <Link
              to="/experience"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold transition-colors"
            >
              <Monitor className="w-4 h-4" />
              Launch Browser Desktop Simulator
            </Link>
          </SpotlightCard>

          <SpotlightCard className="lg:col-span-7 rounded-xl border border-[#232B3A] bg-[#11151C] p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-mono text-[#6B7280]">06 · Live Safe Terminal Preview</p>
                <h2 className="font-display font-semibold text-2xl text-[#F3F4F6] mt-1">
                  Try real Linux commands right now
                </h2>
              </div>
              <Link
                to="/terminal"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:underline whitespace-nowrap"
              >
                Open Full Terminal Playground <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MINI_TERMINAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => executeMini(preset)}
                  className="px-2.5 py-1 text-xs font-mono rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#232B3A] text-[#60A5FA] transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="rounded-lg bg-[#0A0C10] border border-[#232B3A] p-4 font-mono text-xs space-y-2.5 min-h-[190px] max-h-[240px] overflow-y-auto">
              {miniLines.map((entry, i) => (
                <div key={`${entry.cmd}-${i}`} className="space-y-1">
                  <div className="text-[#60A5FA]">
                    learner@sandbox:<span className="text-[#A78BFA]">{entry.cwd}</span>$ {entry.cmd}
                  </div>
                  {entry.out.map((line, j) => (
                    <div
                      key={j}
                      className={`whitespace-pre-wrap ${entry.error ? 'text-[#F59E0B]' : 'text-[#F3F4F6]'}`}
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
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0A0C10] border border-[#232B3A] focus-within:border-[#3B82F6]">
                <Terminal className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                <input
                  type="text"
                  value={miniInput}
                  onChange={(e) => setMiniInput(e.target.value)}
                  onKeyDown={handleMiniKeyDown}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Try fastfetch, cat /etc/os-release | grep NAME, or Tab..."
                  aria-label="Run a safe command in the mini terminal"
                  className="w-full bg-transparent font-mono text-xs text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-xs font-medium text-[#F3F4F6] transition-colors whitespace-nowrap"
              >
                Run
              </button>
            </form>
          </SpotlightCard>
        </section>
      </RevealBlock>

      {/* SECTION 8: FIND YOUR DISTRIBUTION (Quick 4-Goal Matcher) */}
      <RevealBlock>
        <section aria-labelledby="distro-matcher-heading" className="space-y-6 pt-4 border-t border-[#232B3A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#6B7280]">07 · Choose Without Guesswork</p>
              <h2 id="distro-matcher-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
                Quick distribution matcher by goal
              </h2>
            </div>
            <Link
              to="/distributions"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              Compare All 8 & Take Full Quiz <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick distribution goal">
            {QUICK_GOALS.map((g) => {
              const active = selectedGoal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedGoal(g.id)}
                  className={`relative px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#3B82F6] text-white'
                      : 'bg-[#11151C] border-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId="home-goal-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#3B82F6]"
                    />
                  )}
                  <span className="relative z-10">{g.label}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#232B3A] bg-[#11151C] p-6 space-y-5">
            <p className="text-sm text-[#9CA3AF]">{currentGoal.reason}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentGoal.recommended.map((id) => {
                const distro = DISTRIBUTIONS.find((d) => d.id === id);
                if (!distro) return null;
                return (
                  <SpotlightCard
                    key={distro.id}
                    tilt
                    className="p-4 rounded-lg bg-[#0A0C10] border border-[#232B3A] hover:border-[#354156] flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <DistroEmblem id={distro.id} size={36} />
                      <div>
                        <h3 className="text-base font-semibold text-[#F3F4F6]">{distro.name}</h3>
                        <p className="text-xs text-[#9CA3AF] mt-0.5">{distro.tagline}</p>
                        <p className="text-[11px] font-mono text-[#6B7280] mt-2">
                          {distro.difficulty} · {distro.packageManager}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/distributions?inspect=${distro.id}`}
                      className="text-xs font-medium text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                    >
                      Inspect
                    </Link>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </section>
      </RevealBlock>

      {/* SECTIONS 9 & 10: COMPATIBILITY PREVIEW + 4-STAGE MIGRATION ROADMAP */}
      <RevealBlock>
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#232B3A]">
          <SpotlightCard className="lg:col-span-6 rounded-xl border border-[#232B3A] bg-[#11151C] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#6B7280]">08 · Honest Hardware & App Evidence</p>
              <h2 className="font-display font-semibold text-2xl text-[#F3F4F6]">
                Verify compatibility before you switch
              </h2>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Every device and application entry carries an explicit evidence status and clickable
                upstream reference — never fabricated compatibility claims.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-[#0A0C10] border border-[#232B3A]">
                <div className="font-mono text-xl font-semibold text-[#10B981] tabular-nums">
                  {statusCounts.verified}
                </div>
                <div className="text-[#9CA3AF] mt-0.5">Verified compatible</div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#0A0C10] border border-[#232B3A]">
                <div className="font-mono text-xl font-semibold text-[#06B6D4] tabular-nums">
                  {statusCounts.reported}
                </div>
                <div className="text-[#9CA3AF] mt-0.5">Reported compatible</div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#0A0C10] border border-[#232B3A]">
                <div className="font-mono text-xl font-semibold text-[#F59E0B] tabular-nums">
                  {statusCounts.issues}
                </div>
                <div className="text-[#9CA3AF] mt-0.5">Known issues / blockers</div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#0A0C10] border border-[#232B3A]">
                <div className="font-mono text-xl font-semibold text-[#94A3B8] tabular-nums">
                  {statusCounts.unknown}
                </div>
                <div className="text-[#9CA3AF] mt-0.5">Insufficient evidence</div>
              </div>
            </div>

            <Link
              to="/compatibility"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:underline"
            >
              Inspect All 10 Compatibility Categories <ArrowRight className="w-4 h-4" />
            </Link>
          </SpotlightCard>

          <SpotlightCard className="lg:col-span-6 rounded-xl border border-[#232B3A] bg-[#11151C] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#6B7280]">09 · Backup-First Switching</p>
              <h2 className="font-display font-semibold text-2xl text-[#F3F4F6]">
                Four safe stages to migrate with confidence
              </h2>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Never format a drive blindly. Follow our structured 8-step planner with BitLocker
                warnings, blocker checks, and printable Markdown export.
              </p>
            </div>

            <ol className="space-y-3 text-sm">
              {[
                { n: '1', t: 'Audit Daily Software & Blockers', d: 'Identify Adobe CC, VBA, or anti-cheat dependencies early.' },
                { n: '2', t: 'Verify 3-2-1 Backups & Recovery Keys', d: 'Save offline copies and record Windows BitLocker keys.' },
                { n: '3', t: 'Boot via Live USB OR No-USB FAT32 Partition', d: 'Verify Wi-Fi, audio, sleep, and GPU zero-risk—even without a flash drive via a temporary FAT32 partition.' },
                { n: '4', t: 'Choose VM, No-USB Partition, Dual Boot, or Clean Install', d: 'Match partition layout and risk profile to your workflow.' },
              ].map((s) => (
                <li key={s.n} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-md bg-[#171C26] border border-[#232B3A] font-mono text-xs text-[#60A5FA] flex items-center justify-center shrink-0 mt-0.5">
                    {s.n}
                  </span>
                  <div>
                    <div className="font-medium text-[#F3F4F6]">{s.t}</div>
                    <div className="text-xs text-[#9CA3AF]">{s.d}</div>
                  </div>
                </li>
              ))}
            </ol>

            <Link
              to="/migration"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:underline"
            >
              Open 8-Step Migration Planner <ArrowRight className="w-4 h-4" />
            </Link>
          </SpotlightCard>
        </section>
      </RevealBlock>

      {/* SECTION 11: LINUX ATLAS CURATED ENTRY POINTS */}
      <RevealBlock>
        <section aria-labelledby="atlas-preview-heading" className="space-y-6 pt-4 border-t border-[#232B3A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono text-[#6B7280]">10 · Structured Knowledge Library</p>
              <h2 id="atlas-preview-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
                Explore the Linux Atlas across 14 technical domains
              </h2>
            </div>
            <Link
              to="/learn"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              Browse All 14 Categories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {ATLAS_FEATURED_PREVIEWS.map((article) => (
              <SpotlightCard
                key={article.id}
                tilt
                className="rounded-xl border border-[#232B3A] bg-[#11151C] hover:border-[#354156]"
              >
                <Link
                  to={`/learn?article=${article.id}`}
                  className="group p-5 h-full flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-[#6B7280]">
                      {article.category} · {article.readMinutes} min
                    </div>
                    <h3 className="text-base font-semibold text-[#F3F4F6] group-hover:text-[#60A5FA] transition-colors">
                      {article.title}
                    </h3>
                    <p className="text-xs text-[#9CA3AF] leading-relaxed">{article.summary}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA]">
                    Read article <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </SpotlightCard>
            ))}
          </div>
        </section>
      </RevealBlock>

      {/* SECTION 12: FINAL CALL TO ACTION */}
      <RevealBlock>
        <SpotlightCard className="rounded-xl border border-[#232B3A] bg-[#11151C] p-8 sm:p-10">
          <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-3 text-xs font-mono text-[#6B7280]">
                <Compass className="w-4 h-4 text-[#60A5FA]" />
                <span>Begin your self-paced journey</span>
              </div>
              <h2 className="font-display font-semibold text-2xl sm:text-3xl text-[#F3F4F6]">
                Ready to demystify the machine in front of you?
              </h2>
              <p className="text-sm text-[#9CA3AF]">
                Start with our 12-module Discover track, test commands in the safe browser sandbox, or
                inspect every upstream citation in our Source Registry.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <MagneticWrapper>
                <Link
                  to="/discover"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  Start Module 01
                </Link>
              </MagneticWrapper>
              <Link
                to="/sources"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-[#F3F4F6] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                View Source Registry
              </Link>
            </div>
          </section>
        </SpotlightCard>
      </RevealBlock>
    </div>
  );
};
