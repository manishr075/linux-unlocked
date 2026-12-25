import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Monitor,
  Play,
  Terminal,
} from 'lucide-react';
import { GraphicsLabPanel } from './GraphicsLabPanel';
import { MACHINE_STACK_LAYERS } from '../data/hardware';
import { ATLAS_FEATURED_PREVIEWS } from '../data/atlasFeatured';
import { useShellInput } from './useShellInput';
import { useAppStore } from '../store/AppStoreContext';
import { SpotlightCard } from './MotionPrimitives';

const wallpaper = import.meta.env.BASE_URL + 'machine/mint.png';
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

export function HomeDevView() {
  const { runCommand, cwd } = useAppStore();
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [tracing, setTracing] = useState(false);
  const { input: miniInput, edit: setMiniInput, onKeyDown: handleMiniKeyDown } = useShellInput();
  const [miniLines, setMiniLines] = useState<
    Array<{ cmd: string; cwd: string; out: string[]; error?: boolean }>
  >([
    {
      cmd: 'uname -sr',
      cwd: '/home/learner',
      out: ['Linux 6.12.8-unlocked (simulated)'],
    },
  ]);

  const traceTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (traceTimerRef.current) window.clearInterval(traceTimerRef.current);
    };
  }, []);

  const activeLayer = MACHINE_STACK_LAYERS[activeLayerIdx];

  const handleTraceSignal = () => {
    if (tracing) return;
    setTracing(true);
    setActiveLayerIdx(0);
    let step = 0;
    traceTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= MACHINE_STACK_LAYERS.length) {
        if (traceTimerRef.current) window.clearInterval(traceTimerRef.current);
        traceTimerRef.current = null;
        setTracing(false);
      } else {
        setActiveLayerIdx(step);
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
  };

  return (
    <div data-testid="home-dev-view" className="site-width space-y-16 pt-10 pb-10">
      <section aria-labelledby="hero-heading" className="dev-lead">
        <div>
          <div className="reader-tag">Developer mode / Live lab</div>
          <h1 id="hero-heading">Inside Linux<span className="text-kernel-light">.</span></h1>
          <p className="tool-copy mt-5 max-w-lg">Open a shell on a real Linux kernel. Compare the running processes with the files in <code>/proc</code>, then trace how a program reads a file.</p>
          <div className="hero-actions mt-7">
            <Link className="action primary" to="/try">Try Linux <ArrowRight size={18}/></Link>
            <Link className="action" to="/compatibility#hardware-decoder-heading">Check hardware</Link>
          </div>
        </div>
        <figure>
          <img src={wallpaper} alt="" width="800" height="600"/>
          <figcaption><Terminal size={16}/> Tiny Core Linux 16.2 · x86</figcaption>
        </figure>
      </section>

      {/* INTERACTIVE 7-LAYER KERNEL STACK */}
      <section aria-labelledby="stack-heading" className="space-y-6 pt-12 border-t border-subtle">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono text-kernel-light">02 / Follow a system call</p>
            <h2 id="stack-heading" className="scroll-driven-reveal font-display font-semibold text-2xl sm:text-3xl text-paper">
              What happens when you open a file?
            </h2>
          </div>
          <button
            type="button"
            onClick={handleTraceSignal}
            disabled={tracing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-kernel hover:bg-[#d3ff8f] disabled:opacity-60 text-ink text-xs font-mono font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {tracing ? 'Following the trace…' : 'Trace open()'}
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
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-elevated border-kernel translate-x-1'
                      : 'bg-surface border-subtle hover:border-active'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-muted tabular-nums w-5 shrink-0">
                      L{layer.level}
                    </span>
                    <span className="text-sm font-medium text-paper truncate">{layer.name}</span>
                  </div>
                  <span className="text-[11px] font-mono text-kernel-light whitespace-nowrap shrink-0">
                    {layer.space}
                  </span>
                </button>
              );
            })}
          </div>

          <SpotlightCard className="lg:col-span-6 rounded-lg border border-subtle bg-surface p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-muted">
                <span>Layer {activeLayer.level}/7</span>
                <span className="text-kernel-light">{activeLayer.space}</span>
              </div>
              <h3 className="text-xl font-semibold text-paper">{activeLayer.name}</h3>
              <p className="text-sm text-userspace">{activeLayer.summary}</p>
              <div className="rounded-lg bg-canvas border border-subtle p-3.5 space-y-1">
                <div className="text-[11px] font-mono text-[#34D399]">Illustrative trace</div>
                <p className="text-xs sm:text-sm font-mono text-paper">{activeLayer.traceEvent}</p>
              </div>
              <p className="text-xs sm:text-sm text-userspace leading-relaxed">{activeLayer.detail}</p>
            </div>
            <pre className="rounded-md bg-canvas border border-subtle px-3 py-2 text-xs font-mono text-kernel-light overflow-x-auto">
              $ {activeLayer.command}
            </pre>
          </SpotlightCard>
        </div>
      </section>

      {/* MODERN WEB 3D / GLSL / PHYSICS / MOTION STACK ON LINUX */}
      <GraphicsLabPanel />

      {/* INLINE TERMINAL + ECOSYSTEM MATRIX */}
      <section aria-labelledby="sandbox-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-12 border-t border-subtle">
        <SpotlightCard className="lg:col-span-7 rounded-lg border border-subtle bg-surface p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-mono text-kernel-light">04 / Shell practice</p>
              <h2 id="sandbox-heading" className="font-display font-semibold text-2xl text-paper mt-1">
                Explore a simulated system
              </h2>
            </div>
            <Link
              to="/terminal"
              className="text-xs font-mono text-kernel-light hover:underline whitespace-nowrap"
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
                className="px-2.5 py-1 text-xs font-mono rounded-md bg-elevated hover:bg-subtle border border-subtle text-kernel-light transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          <div
            className="rounded-lg bg-canvas border border-subtle p-4 font-mono text-xs space-y-2.5 min-h-[190px] max-h-[240px] overflow-y-auto"
          >
            {miniLines.map((entry, i) => (
              <div key={`${entry.cmd}-${i}`} className="space-y-1">
                <div className="text-kernel-light">
                  learner@sandbox:<span className="text-userspace-light">{entry.cwd}</span>$ {entry.cmd}
                </div>
                {entry.out.map((line, j) => (
                  <div
                    key={j}
                    className={`whitespace-pre-wrap ${entry.error ? 'text-[#F59E0B]' : 'text-paper'}`}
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
            <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-canvas border border-subtle focus-within:border-kernel">
              <Terminal className="w-3.5 h-3.5 text-kernel-light shrink-0" />
              <input
                type="text"
                value={miniInput}
                onChange={(e) => setMiniInput(e.target.value)}
                onKeyDown={handleMiniKeyDown}
                autoComplete="off"
                spellCheck={false}
                placeholder="fastfetch | lspci -nnk | cat /etc/os-release..."
                aria-label="Run a safe command in the mini terminal"
                className="w-full min-w-0 bg-transparent font-mono text-xs text-paper placeholder-muted focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-elevated hover:bg-subtle border border-active text-xs font-mono text-paper transition-colors whitespace-nowrap"
            >
              Exec
            </button>
          </form>
        </SpotlightCard>

        <SpotlightCard className="lg:col-span-5 rounded-lg border border-subtle bg-surface p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-mono text-kernel-light">05 / Linux ecosystem</p>
            <h3 className="font-display font-semibold text-xl text-paper">
              Parts you can choose
            </h3>
          </div>
          <div className="divide-y divide-subtle border-t border-b border-subtle text-xs">
            {ECOSYSTEM_ROWS.map((row) => (
              <div key={row.layer} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-paper">{row.layer}</div>
                  <div className="font-mono text-[11px] text-muted mt-0.5">{row.examples}</div>
                </div>
                <Link to={row.route} aria-label={row.layer} className="font-mono text-kernel-light hover:underline shrink-0">
                  →
                </Link>
              </div>
            ))}
          </div>
          <Link
            to="/experience"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-elevated hover:bg-subtle border border-active text-paper text-xs font-mono transition-colors"
          >
            <Monitor className="w-4 h-4 text-kernel-light" />
            Compare desktop layouts
          </Link>
        </SpotlightCard>
      </section>

      {/* LINUX ATLAS DIRECTORY */}
      <section aria-labelledby="atlas-preview-heading" className="space-y-6 pt-12 border-t border-subtle">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-kernel-light">06 / Linux Atlas</p>
            <h2 id="atlas-preview-heading" className="font-display font-semibold text-2xl text-paper">
              Explore the Linux Atlas
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/learn/history/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-paper text-canvas text-xs font-semibold"
            >
              <BookOpen className="w-3.5 h-3.5" /> History of Linux
            </Link>
            <Link
              to="/sources"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface border border-subtle text-xs font-mono text-paper"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" /> Citations
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ATLAS_FEATURED_PREVIEWS.map((article) => (
            <SpotlightCard
              key={article.id}
              className="rounded-lg border border-subtle bg-surface hover:border-active"
            >
              <Link
                to={`/learn?article=${article.id}`}
                className="group p-5 h-full flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs font-mono text-muted">
                    {article.category} · {article.readMinutes} min
                  </div>
                  <h3 className="text-base font-semibold text-paper group-hover:text-white">
                    {article.title}
                  </h3>
                  <p className="text-xs text-userspace leading-relaxed">{article.summary}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-kernel-light group-hover:underline">
                  Read article <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </SpotlightCard>
          ))}
        </div>
      </section>
    </div>
  );
}
