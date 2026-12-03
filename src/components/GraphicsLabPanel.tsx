import React, { useState } from 'react';
import { m } from 'motion/react';
import { Activity, Cpu, Layers, Play, Sparkles } from 'lucide-react';
import { GRAPHICS_STACK_SPECS, type GraphicsTechSpec } from '../data/graphicsStack';
import { SpotlightCard } from './MotionPrimitives';

type FilterCat = 'All' | GraphicsTechSpec['category'];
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
  const [machineState, setMachineState] = useState<StateNode>('idle');

  const visibleSpecs =
    filterCat === 'All'
      ? GRAPHICS_STACK_SPECS
      : GRAPHICS_STACK_SPECS.filter((s) => s.category === filterCat);

  const activeMachine = STATE_MACHINE_META[machineState];

  return (
    <section
      aria-labelledby="graphics-lab-heading"
      data-testid="graphics-lab-panel"
      className="space-y-6 pt-12 border-t border-[#27272A]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs font-mono text-[#60A5FA]">
            0x03 // WEBGL2 · WEBGPU · GLSL · PHYSICS STACK ON LINUX
          </div>
          <h2
            id="graphics-lab-heading"
            className="font-display font-semibold text-2xl sm:text-3xl text-[#FAFAFA]"
          >
            Modern 3D, Shader &amp; Motion Pipeline
          </h2>
          <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
            How top interactive websites pair <strong className="text-[#FAFAFA]">Three.js + GLSL + GSAP ScrollTrigger + Lenis + Cannon.js</strong> — wired directly into this page’s 3D workbench above, plus where <strong className="text-[#FAFAFA]">PlayCanvas, Babylon.js, Spline, R3F, Rive &amp; Lottie</strong> sit on Linux Mesa/Vulkan/Wayland.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter Web graphics technologies">
          {(['All', 'Motion & Scroll', '3D & Rendering', 'GPU & Shaders', 'Physics'] as const).map(
            (cat) => {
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
                  {cat}
                </button>
              );
            },
          )}
        </div>
      </div>

      {/* Interactive Vector State Machine Simulator + Pipeline Overview */}
      <SpotlightCard className="rounded-lg border border-[#27272A] bg-[#101012] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-5 flex items-center gap-4">
          <div className="relative w-24 h-24 rounded-lg bg-[#09090B] border border-[#27272A] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 100 100" className="w-20 h-20" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="#27272A"
                strokeWidth="5"
              />
              <m.circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke={activeMachine.ringColor}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="239"
                animate={{
                  strokeDashoffset: 239 - (239 * activeMachine.rpm) / 100,
                }}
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
              <circle cx="50" cy="50" r="5" fill={activeMachine.ringColor} />
            </svg>
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="text-[11px] font-mono text-[#60A5FA] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              State-Machine Micro-Motion (Rive / Spring Pattern)
            </div>
            <div className="text-sm font-semibold text-[#FAFAFA]">{activeMachine.label}</div>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">{activeMachine.note}</p>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                  className={`px-3 py-1.5 rounded-md text-xs font-mono border transition-colors ${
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

          <div className="text-[11px] font-mono text-[#8F8F99] shrink-0">
            Linux GPU path: Wayland → ANGLE/Dawn → Mesa
          </div>
        </div>
      </SpotlightCard>

      {/* Stack Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleSpecs.map((spec) => (
          <SpotlightCard
            key={spec.id}
            className="rounded-lg border border-[#27272A] hover:border-[#3F3F46] bg-[#101012] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#8F8F99]">{spec.category}</span>
                {spec.liveHere ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#10B981]/15 border border-[#10B981]/50 text-[#34D399]">
                    <Activity className="w-3 h-3" />
                    ACTIVE IN ENGINE
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-[#18181B] border border-[#27272A] text-[#8F8F99]">
                    ECOSYSTEM ALT
                  </span>
                )}
              </div>

              <h3 className="text-base font-semibold text-[#FAFAFA]">{spec.name}</h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">{spec.summary}</p>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#27272A] text-[11px]">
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
    </section>
  );
};

