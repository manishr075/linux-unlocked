import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  RotateCcw,
  Terminal,
  View,
} from 'lucide-react';
import { HARDWARE_COMPONENTS } from '../data/hardware';
import type {
  CameraPreset,
  MotherboardSceneEngine,
  ProjectedAnchor,
} from '../engines/MotherboardScene';
import { useAppStore } from '../store/AppStoreContext';
import { detectWebGLCapability } from '../utils/webglProbe';
import { SpotlightCard } from './MotionPrimitives';

export interface MotherboardViewerProps {
  externalSelectedId?: string | null;
  externalSignalActive?: boolean;
  externalExplodeAmount?: number | null;
  externalBlueprint?: boolean | null;
  externalFocusCamera?: boolean;
  onUserInteract?: () => void;
}

export const MotherboardViewer: React.FC<MotherboardViewerProps> = ({
  externalSelectedId = null,
  externalSignalActive = false,
  externalExplodeAmount = null,
  externalBlueprint = null,
  externalFocusCamera = false,
  onUserInteract,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MotherboardSceneEngine | null>(null);
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [webglFailed, setWebglFailed] = useState(() => !detectWebGLCapability().available);
  const [engineReady, setEngineReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('cpu');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [blueprint, setBlueprint] = useState(false);
  const [signalBoost, setSignalBoost] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const { askMentor } = useAppStore();

  const displayedSelectedId = externalSelectedId ?? selectedId;
  const displayedExplode = externalExplodeAmount ?? explodeAmount;
  const displayedBlueprint = externalBlueprint ?? blueprint;
  const exploded = displayedExplode > 0.05;

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl || webglFailed) return;

    let cancelled = false;
    let instance: MotherboardSceneEngine | null = null;

    const bootEngine = async () => {
      try {
        const mod = await import('../engines/MotherboardScene');
        if (cancelled || !canvasMountRef.current) return;

        instance = new mod.MotherboardSceneEngine(canvasMountRef.current, {
          onSelectComponent: (id) => setSelectedId(id),
          onHoverComponent: (id) => setHoveredId(id),
          onContextLost: () => setWebglFailed(true),
          onProjectAnchors: (anchors: ProjectedAnchor[]) => {
            for (const a of anchors) {
              const btn = pinRefs.current[a.id];
              if (!btn) continue;
              btn.style.left = `${a.xPercent.toFixed(2)}%`;
              btn.style.top = `${a.yPercent.toFixed(2)}%`;
              btn.style.opacity = a.visible ? '1' : '0';
              btn.style.pointerEvents = a.visible ? 'auto' : 'none';
            }
          },
        });

        const ok = instance.init();
        if (!ok) {
          setWebglFailed(true);
          return;
        }
        engineRef.current = instance;
        setEngineReady(true);
        requestAnimationFrame(() => {
          instance?.refreshHudAnchors();
        });
      } catch {
        if (!cancelled) setWebglFailed(true);
      }
    };

    void bootEngine();

    return () => {
      cancelled = true;
      instance?.dispose();
      engineRef.current = null;
    };
  }, [webglFailed]);

  useEffect(() => {
    if (!engineReady || !externalSelectedId) return;
    engineRef.current?.setSelectedComponent(externalSelectedId, externalFocusCamera);
  }, [engineReady, externalSelectedId, externalFocusCamera]);

  useEffect(() => {
    if (!engineReady) return;
    engineRef.current?.setExplodedAmount(displayedExplode);
  }, [engineReady, displayedExplode]);

  useEffect(() => {
    if (!engineReady) return;
    engineRef.current?.setBlueprintMode(displayedBlueprint);
  }, [engineReady, displayedBlueprint]);

  useEffect(() => {
    engineRef.current?.setSignalBoost(signalBoost || externalSignalActive);
  }, [signalBoost, externalSignalActive]);

  const activeSpec =
    HARDWARE_COMPONENTS.find((c) => c.id === displayedSelectedId) ?? HARDWARE_COMPONENTS[1];
  const hoveredSpec = hoveredId
    ? HARDWARE_COMPONENTS.find((c) => c.id === hoveredId) ?? null
    : null;

  const updateExplode = (value: number) => {
    onUserInteract?.();
    setExplodeAmount(value);
    engineRef.current?.setExplodedAmount(value);
  };

  const handleToggleExploded = () => {
    updateExplode(exploded ? 0 : 1);
  };

  const handleToggleBlueprint = () => {
    onUserInteract?.();
    const next = !displayedBlueprint;
    setBlueprint(next);
    engineRef.current?.setBlueprintMode(next);
  };

  const handleToggleSignal = () => {
    onUserInteract?.();
    setSignalBoost((prev) => !prev);
  };

  const handlePreset = (preset: CameraPreset) => {
    onUserInteract?.();
    if (preset === 'reset') {
      setExplodeAmount(0);
      setBlueprint(false);
    }
    engineRef.current?.setCameraPreset(preset);
  };

  const handleSelectFromToolbar = (id: string, focus = true) => {
    onUserInteract?.();
    setSelectedId(id);
    engineRef.current?.setSelectedComponent(id, focus);
  };

  const runnableCommand = activeSpec.linuxCommand.split('&&')[0].trim();
  const canRunInSandbox = /^(lscpu|lspci|lsblk|free|cat|ls)\b/.test(runnableCommand);

  return (
    <SpotlightCard className="rounded-lg border border-[#27272A] bg-[#101012] overflow-hidden shadow-2xl">
      {/* Main 3D Stage + Telemetry Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* 3D Canvas Viewport */}
        <div
          className="relative lg:col-span-7 min-h-[410px] sm:min-h-[490px] bg-[#09090B] border-b lg:border-b-0 lg:border-r border-[#27272A] overflow-hidden"
          data-testid="motherboard-3d-stage"
          data-exploded={exploded ? 'true' : 'false'}
          data-selected={displayedSelectedId}
        >
          {!webglFailed ? (
            <>
              <div ref={canvasMountRef} className="w-full h-full min-h-[410px] sm:min-h-[490px]" />

              {!engineReady && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 cad-grid-bg text-xs font-mono text-[#71717A]">
                  <div className="w-8 h-8 rounded-full border-2 border-[#3B82F6]/30 border-t-[#60A5FA] animate-spin" />
                  <span>Initializing Three.js Hardware Assembly...</span>
                </div>
              )}

              {/* Live 3D-Projected CAD Callout Pins */}
              {engineReady && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                  {HARDWARE_COMPONENTS.map((comp, idx) => {
                    const isSelected = comp.id === displayedSelectedId;
                    const isHovered = comp.id === hoveredId;
                    return (
                      <button
                        key={comp.id}
                        ref={(el) => {
                          pinRefs.current[comp.id] = el;
                        }}
                        type="button"
                        tabIndex={-1}
                        onClick={() => handleSelectFromToolbar(comp.id, true)}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-mono transition-[background-color,border-color,transform] duration-150 ${
                          isSelected
                            ? 'bg-[#3B82F6] text-white border border-[#93C5FD] shadow-lg scale-105 z-20'
                            : isHovered
                              ? 'bg-[#18181B]/95 text-[#60A5FA] border border-[#60A5FA] z-10'
                              : 'bg-[#09090B]/80 text-[#A1A1AA] border border-[#3F3F46]/80 hover:border-[#60A5FA] hover:text-[#FAFAFA]'
                        }`}
                        style={{ opacity: 0, left: '50%', top: '50%' }}
                      >
                        <span className="tabular-nums font-semibold">0{idx + 1}</span>
                        {(isSelected || isHovered) && (
                          <span className="whitespace-nowrap pr-0.5">{comp.shortLabel}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* Clean 2D Isometric Hardware Fallback when WebGL is unavailable */
            <div className="w-full h-full min-h-[410px] flex flex-col items-center justify-center p-6 cad-grid-bg">
              <svg
                viewBox="0 0 460 320"
                className="w-full max-w-md h-auto"
                role="img"
                aria-label="Isometric schematic diagram of an ATX computer motherboard"
              >
                <polygon
                  points="230,30 420,125 230,220 40,125"
                  fill="#121720"
                  stroke="#3F3F46"
                  strokeWidth="2"
                />
                <polygon
                  points="40,125 230,220 230,235 40,140"
                  fill="#0D1118"
                  stroke="#27272A"
                />
                <polygon
                  points="420,125 230,220 230,235 420,140"
                  fill="#18181B"
                  stroke="#27272A"
                />
                <polygon
                  points="210,88 260,113 210,138 160,113"
                  fill={displayedSelectedId === 'cpu' ? '#3B82F6' : '#CBD5E1'}
                  opacity="0.9"
                />
                <rect
                  x="278"
                  y="75"
                  width="54"
                  height="16"
                  transform="rotate(26 278 75)"
                  fill={displayedSelectedId === 'ram' ? '#60A5FA' : '#263143'}
                  stroke="#3B82F6"
                />
                <polygon
                  points="135,148 285,223 265,244 115,169"
                  fill={displayedSelectedId === 'gpu' ? '#3B82F6' : '#1E293B'}
                  stroke="#60A5FA"
                />
                <polygon
                  points="185,134 255,169 245,179 175,144"
                  fill={displayedSelectedId === 'nvme' ? '#60A5FA' : '#475569'}
                />
              </svg>
              <p className="mt-3 text-xs font-mono text-[#A1A1AA]">
                2D CAD Isometric Fallback active (WebGL unavailable in this environment)
              </p>
            </div>
          )}

          {/* Top HUD Strip (responsive flex, zero overlap at 390px) */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A1A1AA] bg-[#09090B]/90 border border-[#27272A] px-2.5 py-1 rounded-md max-w-full truncate">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  displayedBlueprint ? 'bg-[#38BDF8]' : signalBoost || externalSignalActive ? 'bg-[#10B981]' : 'bg-[#3B82F6]'
                }`}
              />
              <span className="truncate">
                {hoveredSpec ? (
                  hoveredSpec.name
                ) : displayedBlueprint ? (
                  'CAD Blueprint'
                ) : (
                  <>
                    <span className="sm:hidden">Drag to orbit</span>
                    <span className="hidden sm:inline">Drag to orbit · Click pins or hardware</span>
                  </>
                )}
              </span>
            </div>

            {!webglFailed && (
              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleBlueprint}
                  aria-pressed={displayedBlueprint}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                    displayedBlueprint
                      ? 'bg-[#0EA5E9]/20 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#09090B]/90 border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <Box className="w-3 h-3" />
                  Blueprint
                </button>
                <button
                  type="button"
                  onClick={handleToggleSignal}
                  aria-pressed={signalBoost || externalSignalActive}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                    signalBoost || externalSignalActive
                      ? 'bg-[#10B981]/20 border-[#10B981] text-[#34D399]'
                      : 'bg-[#09090B]/90 border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <Activity className="w-3 h-3" />
                  Bus Pulse
                </button>
              </div>
            )}
          </div>

          {/* Collapsible Bottom Control Dock */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[580px] flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              aria-expanded={!dockCollapsed}
              className="mb-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono text-[#A1A1AA] hover:text-[#FAFAFA] bg-[#101012]/95 border border-[#27272A] rounded-md transition-colors whitespace-nowrap"
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
            </button>
            {!dockCollapsed && (
              <div className="w-full flex flex-col gap-2 px-3 py-2.5 rounded-lg bg-[#101012]/95 border border-[#27272A]">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleToggleExploded}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      exploded
                        ? 'bg-[#3B82F6] text-white'
                        : 'bg-[#18181B] text-[#FAFAFA] hover:bg-[#27272A]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {exploded ? 'Assemble' : 'Explode View'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreset('isometric')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors whitespace-nowrap"
                  >
                    <View className="w-3.5 h-3.5" />
                    Isometric
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreset('top')}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors whitespace-nowrap"
                  >
                    Top View
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreset('side')}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors whitespace-nowrap"
                  >
                    Side Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreset('reset')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>

                {!webglFailed && (
                  <div className="flex items-center gap-3 px-1">
                    <label
                      htmlFor="explode-scrub"
                      className="text-[10px] font-mono uppercase text-[#71717A] whitespace-nowrap"
                    >
                      Explode Depth
                    </label>
                    <input
                      id="explode-scrub"
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(displayedExplode * 100)}
                      onChange={(e) => updateExplode(Number(e.target.value) / 100)}
                      className="w-full accent-[#3B82F6] h-1.5 bg-[#18181B] rounded-lg cursor-pointer"
                    />
                    <span className="text-[10px] font-mono text-[#60A5FA] tabular-nums w-8 text-right">
                      {Math.round(displayedExplode * 100)}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Synchronized Hardware Telemetry Inspector */}
        <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5 bg-[#101012]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#71717A]">
              <span>Hardware Telemetry Inspector</span>
              <span className="px-2 py-0.5 rounded bg-[#09090B] border border-[#27272A] text-[#60A5FA]">
                {activeSpec.shortLabel}
              </span>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-[#FAFAFA] leading-snug">
                {activeSpec.name}
              </h3>
              <p className="mt-1 text-xs text-[#A1A1AA]">{activeSpec.subsystem}</p>
            </div>

            <p className="text-sm text-[#A1A1AA] leading-relaxed">{activeSpec.role}</p>

            <dl className="space-y-3 pt-3 border-t border-[#27272A] text-xs">
              <div>
                <dt className="font-mono text-[#71717A]">Linux Kernel Interface</dt>
                <dd className="mt-0.5 text-[#FAFAFA] font-mono">{activeSpec.kernelInterface}</dd>
              </div>
              <div>
                <dt className="font-mono text-[#71717A]">Hardware Bus Path</dt>
                <dd className="mt-0.5 text-[#A1A1AA]">{activeSpec.busPath}</dd>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <dt className="font-mono text-[#71717A]">Inspect on Real Linux</dt>
                  {canRunInSandbox && (
                    <Link
                      to={`/terminal?run=${encodeURIComponent(runnableCommand)}`}
                      className="text-[11px] font-mono text-[#60A5FA] hover:underline"
                    >
                      Run in Sandbox →
                    </Link>
                  )}
                </div>
                <dd className="mt-1 rounded-md bg-[#09090B] border border-[#27272A] px-3 py-2 font-mono text-[#60A5FA] flex items-center justify-between gap-2">
                  <code className="overflow-x-auto whitespace-nowrap">$ {activeSpec.linuxCommand}</code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(activeSpec.linuxCommand).catch(() => undefined);
                      setCopiedCmd(true);
                      window.setTimeout(() => setCopiedCmd(false), 1600);
                    }}
                    aria-label="Copy hardware inspection command"
                    className="p-1 rounded text-[#A1A1AA] hover:text-[#FAFAFA] shrink-0 transition-colors"
                  >
                    {copiedCmd ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-3 border-t border-[#27272A] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                askMentor(
                  `Explain how the Linux kernel communicates with ${activeSpec.name} (${activeSpec.kernelInterface}) and what "${activeSpec.linuxCommand}" reveals.`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#3F3F46] text-[#FAFAFA] hover:border-[#60A5FA] hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
            >
              <Terminal className="w-3.5 h-3.5" />
              Ask Mentor
            </button>
            <span className="text-xs text-[#71717A]">
              Want a deeper breakdown of how Linux drives this hardware?
            </span>
          </div>
        </div>
      </div>

      {/* Accessible Keyboard Component Selector Bar (all 8 components) */}
      <div
        className="border-t border-[#27272A] bg-[#0C0C0F] px-4 py-3"
        role="toolbar"
        aria-label="Inspect motherboard hardware components"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {HARDWARE_COMPONENTS.map((comp, idx) => {
            const active = comp.id === displayedSelectedId;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => handleSelectFromToolbar(comp.id, true)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#3B82F6] text-white shadow-sm'
                    : 'bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A]'
                }`}
              >
                <span className="tabular-nums opacity-70 mr-1">0{idx + 1}</span>
                {comp.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </SpotlightCard>
  );
};
