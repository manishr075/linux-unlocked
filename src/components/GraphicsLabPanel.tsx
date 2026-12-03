import React, { useState } from 'react';
import { m } from 'motion/react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Play,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  GRAPHICS_STACK_SPECS,
  type GraphicsCategory,
  type GraphicsTechSpec,
} from '../data/graphicsStack';
import {
  probeBrowserGraphicsCapabilities,
  runInlineWasmSumBench,
  type BrowserGraphicsCapabilityReport,
  type WasmBenchResult,
} from '../engines/browserProbe';
import { spatialAudio } from '../engines/spatialAudio';
import { SpotlightCard } from './MotionPrimitives';

type FilterCat = 'All' | GraphicsCategory;
type StateNode = 'idle' | 'hover' | 'load' | 'fault';

interface GraphicsLabPanelProps {
  onTriggerWorkbenchAction?: (
    action: NonNullable<GraphicsTechSpec['actionHint']>,
  ) => void;
}

const STATE_MACHINE_META: Record<
  StateNode,
  { label: string; rpm: number; ringColor: string; angle: number; note: string }
> = {
  idle: {
    label: 'Idle State',
    rpm: 28,
    ringColor: '#3B82F6',
    angle: 0,
    note: 'Minimal draw calls; GSAP ticker idle between scroll events.',
  },
  hover: {
    label: 'Hover Raycast',
    rpm: 52,
    ringColor: '#60A5FA',
    angle: 90,
    note: '45ms throttled Three.js raycaster updates CAD callout pins.',
  },
  load: {
    label: 'GLSL Shader Stress',
    rpm: 86,
    ringColor: '#F59E0B',
    angle: 215,
    note: 'Ironbow FLIR fragment shader + 2.4x copper trace bus frequency.',
  },
  fault: {
    label: 'Cannon Impact',
    rpm: 98,
    ringColor: '#EF4444',
    angle: 310,
    note: 'Cannon-es steps -9.82 m/s² rigid-body collisions over PCB colliders.',
  },
};

export const GraphicsLabPanel: React.FC<GraphicsLabPanelProps> = ({
  onTriggerWorkbenchAction,
}) => {
  const [filterCat, setFilterCat] = useState<FilterCat>('All');
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [machineState, setMachineState] = useState<StateNode>('idle');
  const [fontWght, setFontWght] = useState(600);
  const [capReport, setCapReport] = useState<BrowserGraphicsCapabilityReport | null>(null);
  const [wasmResult, setWasmResult] = useState<WasmBenchResult | null>(null);
  const [probing, setProbing] = useState(false);

  const filteredSpecs =
    filterCat === 'All'
      ? GRAPHICS_STACK_SPECS
      : GRAPHICS_STACK_SPECS.filter((s) => s.category === filterCat);

  const visibleSpecs =
    filterCat === 'All' && !showAllSpecs ? filteredSpecs.slice(0, 6) : filteredSpecs;

  const activeMachine = STATE_MACHINE_META[machineState];

  const handleRunCapabilityProbe = async () => {
    setProbing(true);
    try {
      const [caps, wasm] = await Promise.all([
        probeBrowserGraphicsCapabilities(),
        runInlineWasmSumBench(50000),
      ]);
      setCapReport(caps);
      setWasmResult(wasm);
    } finally {
      setProbing(false);
    }
  };

  return (
    <section
      aria-labelledby="graphics-lab-heading"
      data-testid="graphics-lab-panel"
      className="space-y-6 pt-12 border-t border-[#27272A]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs font-mono text-[#60A5FA]">
            0x03 // 19-TECH WEBGL2 · WEBGPU · WEBXR · WASM · AUDIO · MOTION STACK ON LINUX
          </div>
          <h2
            id="graphics-lab-heading"
            className="scroll-driven-reveal font-display font-semibold text-2xl sm:text-3xl text-[#FAFAFA]"
          >
            Browser Graphics, Compute &amp; Motion Runtime
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
            Every modern web graphics primitive mapped cleanly to Linux compositors and GPU APIs — from <strong className="text-[#FAFAFA]">Three.js + GLSL + WebGPU + WebXR + Wasm + HRTF Audio</strong> down to native CSS Scroll-Driven compositor threads.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter Web graphics technologies">
          {(
            [
              'All',
              'Motion & Typography',
              '3D & WebXR',
              'GPU & Shaders',
              'Audio, Physics & Wasm',
            ] as const
          ).map((cat) => {
            const active = filterCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 text-[11px] font-mono rounded-md border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-semibold'
                    : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {cat === 'All' ? `All (${GRAPHICS_STACK_SPECS.length})` : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Interactive Sandbox Strip: Hardware Probe + Wasm Bench + Kinetic Variable Type + Rive State */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Live Browser API Probe (WebGPU, WebXR, Wasm, CSS Scroll-Driven, HRTF Audio) */}
        <SpotlightCard className="lg:col-span-6 rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-[#60A5FA] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                Live Browser Capability &amp; Wasm Bench
              </div>
              <p className="text-xs text-[#A1A1AA]">
                Probes WebGPU adapters, WebXR sessions, CSS compositor timelines &amp; compiles a 68-byte inline Wasm module.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunCapabilityProbe}
              disabled={probing}
              data-testid="run-browser-probe-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FAFAFA] hover:bg-[#E4E4E7] disabled:opacity-60 text-[#09090B] text-xs font-mono font-semibold shrink-0 transition-colors"
            >
              <Play className="w-3 h-3" />
              {probing ? 'Probing...' : 'Probe Browser & Wasm'}
            </button>
          </div>

          {capReport && wasmResult ? (
            <div
              data-testid="browser-probe-results"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-mono"
            >
              <div className="rounded bg-[#09090B] border border-[#27272A] p-2.5">
                <div className="text-[#8F8F99]">WebGPU</div>
                <div className={capReport.webgpuSupported ? 'text-[#34D399]' : 'text-[#F59E0B]'}>
                  {capReport.webgpuSupported ? 'Ready' : 'Fallback WebGL2'}
                </div>
              </div>
              <div className="rounded bg-[#09090B] border border-[#27272A] p-2.5">
                <div className="text-[#8F8F99]">WebXR (inline/VR)</div>
                <div className={capReport.webxrInlineSupported ? 'text-[#34D399]' : 'text-[#A1A1AA]'}>
                  {capReport.webxrInlineSupported ? 'inline OK' : 'No XR'} /{' '}
                  {capReport.webxrImmersiveVrSupported ? 'VR' : 'Desktop'}
                </div>
              </div>
              <div className="rounded bg-[#09090B] border border-[#27272A] p-2.5">
                <div className="text-[#8F8F99]">68B Wasm Bench</div>
                <div className="text-[#60A5FA] tabular-nums">
                  {wasmResult.ok ? `${wasmResult.durationUs} µs · sum=${wasmResult.result}` : 'Unsupported'}
                </div>
              </div>
              <div className="rounded bg-[#09090B] border border-[#27272A] p-2.5">
                <div className="text-[#8F8F99]">CSS Scroll-Driven</div>
                <div className={capReport.cssScrollDrivenSupported ? 'text-[#34D399]' : 'text-[#A1A1AA]'}>
                  {capReport.cssScrollDrivenSupported ? 'view() native' : 'GSAP fallback'}
                </div>
              </div>
              <div className="rounded bg-[#09090B] border border-[#27272A] p-2.5">
                <div className="text-[#8F8F99]">Web Audio HRTF</div>
                <div className={capReport.webAudioHrtfSupported ? 'text-[#34D399]' : 'text-[#A1A1AA]'}>
                  {capReport.webAudioHrtfSupported ? '3D Panner OK' : 'Unavailable'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  spatialAudio.setEnabled(true);
                  spatialAudio.playComponentPing('gpu', [-0.6, 0.7, 1.1]);
                }}
                className="rounded bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] p-2.5 text-left transition-colors"
              >
                <div className="text-[#60A5FA] flex items-center gap-1">
                  <Volume2 className="w-3 h-3" /> Test HRTF Ping
                </div>
                <div className="text-[#A1A1AA] text-[10px]">Plays 3D GPU tone</div>
              </button>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-[#27272A] bg-[#09090B] p-3 text-xs font-mono text-[#8F8F99]">
              Click “Probe Browser &amp; Wasm” to inspect WebGPU adapter info, WebXR OpenXR/desktop status, native CSS view() timeline support, and live Wasm JIT execution time.
            </div>
          )}
        </SpotlightCard>

        {/* Right: Variable Kinetic Typography Morph + Rive-style State Machine */}
        <SpotlightCard className="lg:col-span-6 rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-mono text-[#60A5FA] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Variable Font Axis + State Machine Motion
              </div>
              <div
                className="font-display text-2xl text-[#FAFAFA] tracking-tight truncate transition-none"
                style={{ fontVariationSettings: `"wght" ${fontWght}` }}
              >
                Space Grotesk Variable · wght {fontWght}
              </div>
            </div>

            <svg viewBox="0 0 100 100" className="w-16 h-16 shrink-0" aria-hidden="true">
              <circle cx="50" cy="50" r="38" fill="none" stroke="#27272A" strokeWidth="6" />
              <m.circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke={activeMachine.ringColor}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="239"
                animate={{ strokeDashoffset: 239 - (239 * activeMachine.rpm) / 100 }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                transform="rotate(-90 50 50)"
              />
              <m.line
                x1="50"
                y1="50"
                x2="50"
                y2="20"
                stroke="#FAFAFA"
                strokeWidth="2.5"
                strokeLinecap="round"
                style={{ originX: '50px', originY: '50px' }}
                animate={{ rotate: activeMachine.angle }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              />
            </svg>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="var-wght-slider" className="text-[11px] font-mono text-[#8F8F99] shrink-0">
              Font wght:
            </label>
            <input
              id="var-wght-slider"
              type="range"
              min={300}
              max={700}
              step={10}
              value={fontWght}
              onChange={(e) => setFontWght(Number(e.target.value))}
              className="w-full accent-[#3B82F6] h-1.5 bg-[#18181B] rounded-lg cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trigger animation state transition">
            {(['idle', 'hover', 'load', 'fault'] as const).map((st) => {
              const active = machineState === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setMachineState(st);
                    if (st === 'load') onTriggerWorkbenchAction?.('glsl-thermal');
                    if (st === 'fault') onTriggerWorkbenchAction?.('physics');
                    if (st === 'hover') onTriggerWorkbenchAction?.('glsl-xray');
                  }}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors ${
                    active
                      ? 'bg-[#FAFAFA] border-[#FAFAFA] text-[#09090B] font-semibold'
                      : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {STATE_MACHINE_META[st].label}
                </button>
              );
            })}
          </div>
        </SpotlightCard>
      </div>

      {/* Stack Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleSpecs.map((spec) => (
          <SpotlightCard
            key={spec.id}
            className="rounded-lg border border-[#27272A] hover:border-[#3F3F46] bg-[#101012] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#8F8F99]">
                  #{spec.num} · {spec.category}
                </span>
                {spec.liveHere ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#10B981]/15 border border-[#10B981]/50 text-[#34D399]">
                    <Activity className="w-3 h-3" />
                    ACTIVE
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-[#18181B] border border-[#27272A] text-[#8F8F99]">
                    ECOSYSTEM
                  </span>
                )}
              </div>

              <h3 className="kinetic-var text-base font-semibold text-[#FAFAFA]">{spec.name}</h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">{spec.summary}</p>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#27272A] text-[11px]">
              <div className="font-mono text-[#D4D4D8] flex items-start gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#60A5FA] shrink-0 mt-0.5" />
                <span>{spec.linuxStackNote}</span>
              </div>

              {spec.actionHint && onTriggerWorkbenchAction ? (
                <button
                  type="button"
                  onClick={() => onTriggerWorkbenchAction(spec.actionHint!)}
                  className="inline-flex items-center gap-1.5 font-mono text-[#60A5FA] hover:underline"
                >
                  <Play className="w-3 h-3" />
                  Trigger in 3D Stage Above →
                </button>
              ) : (
                <div className="font-mono text-[#8F8F99] flex items-center gap-1.5">
                  <Layers className="w-3 h-3 shrink-0" />
                  <span className="truncate">{spec.rolePattern}</span>
                </div>
              )}
            </div>
          </SpotlightCard>
        ))}
      </div>

      {filterCat === 'All' && filteredSpecs.length > 6 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllSpecs((v) => !v)}
            data-testid="toggle-all-graphics-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#101012] hover:bg-[#18181B] border border-[#27272A] text-xs font-mono text-[#FAFAFA] transition-colors"
          >
            {showAllSpecs ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Collapse to Top 6
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> Show All {filteredSpecs.length} Graphics &amp; Web APIs (#01–#19)
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
