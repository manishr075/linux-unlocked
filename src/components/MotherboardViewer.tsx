import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  HardDrive,
  Layers,
  Monitor,
  Play,
  RotateCcw,
  ShieldAlert,
  Terminal,
  View,
} from 'lucide-react';
import { HARDWARE_COMPONENTS, MACHINE_STACK_LAYERS } from '../data/hardware';
import type {
  CameraPreset,
  HardwareAlertLevel,
  MotherboardSceneEngine,
  ProjectedAnchor,
  WorkloadProfile,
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
  initialComponent?: string | null;
  initialDriverPreset?: string | null;
  onUserInteract?: () => void;
}

type WorkbenchTab = 'inspect' | 'syscall' | 'drivers' | 'boot';
type GpuProfile = 'amd' | 'nvidia' | 'intel';
type WifiProfile = 'intel-ax' | 'realtek-broadcom';
type StorageProfile = 'ahci-nvme' | 'intel-vmd';
type BootScenario = 'usb' | 'nousb-fat32' | 'fast-startup-lock';

const WORKLOAD_META: Record<
  WorkloadProfile,
  { label: string; temp: string; clock: string; fanRpm: string; power: string }
> = {
  idle: { label: 'Idle', temp: '38°C', clock: '2.1 GHz', fanRpm: '920 RPM', power: '14 W' },
  'container-build': { label: 'Build', temp: '68°C', clock: '4.9 GHz', fanRpm: '1840 RPM', power: '88 W' },
  'gaming-shader': { label: 'Proton 3D', temp: '76°C', clock: '5.1 GHz', fanRpm: '2620 RPM', power: '142 W' },
  'nousb-toram': { label: 'FAT32 toram', temp: '49°C', clock: '4.4 GHz', fanRpm: '1380 RPM', power: '41 W' },
};

const SYSCALL_LAYER_TO_HW: Record<string, string> = {
  apps: 'cpu',
  processes: 'cpu',
  kernel: 'bus',
  drivers: 'bus',
  storage: 'nvme',
  memory: 'ram',
  cpu: 'cpu',
};

const COMPONENT_SANDBOX_PROBES: Record<string, string> = {
  pcb: 'lspci -nnk | head -n 6',
  cpu: 'lscpu',
  vrm: 'uname -a && free -h',
  ram: 'free -h',
  gpu: 'lspci -nnk | grep -A3 -E "VGA|3D"',
  nvme: 'lsblk -f',
  io: 'lsusb',
  bus: 'dmesg | head -n 5',
};

const GPU_META: Record<
  GpuProfile,
  { label: string; driver: string; status: HardwareAlertLevel; note: string }
> = {
  amd: {
    label: 'AMD Radeon',
    driver: 'amdgpu + Mesa RADV (In-Tree)',
    status: 'ok',
    note: 'Plug-and-play mainline kernel driver and Wayland support baked into every ISO.',
  },
  nvidia: {
    label: 'NVIDIA RTX',
    driver: 'nvidia-open / Proprietary (Repo)',
    status: 'caution',
    note: 'Requires Pop!_OS NVIDIA ISO, Ubuntu Additional Drivers, or RPM Fusion on Fedora.',
  },
  intel: {
    label: 'Intel Arc / Iris',
    driver: 'i915 / xe + Mesa ANV (In-Tree)',
    status: 'ok',
    note: 'Open-source upstream support bundled cleanly (use kernel 6.8+ for Arc discrete GPUs).',
  },
};

const WIFI_META: Record<
  WifiProfile,
  { label: string; driver: string; status: HardwareAlertLevel; note: string }
> = {
  'intel-ax': {
    label: 'Intel AX200 / AX210',
    driver: 'iwlwifi + linux-firmware (In-Tree)',
    status: 'ok',
    note: 'Out-of-the-box Wi-Fi 6/6E/Bluetooth support during Live session and after install.',
  },
  'realtek-broadcom': {
    label: 'Realtek / Broadcom OEM',
    driver: 'rtw89 / broadcom-wl (Verify USB ID)',
    status: 'blocker',
    note: 'Some chips lack firmware on default ISOs. Test Live media first and keep USB tethering handy.',
  },
};

const STORAGE_META: Record<
  StorageProfile,
  { label: string; driver: string; status: HardwareAlertLevel; note: string }
> = {
  'ahci-nvme': {
    label: 'AHCI / Direct NVMe',
    driver: 'nvme / ahci mainline',
    status: 'ok',
    note: 'Direct PCIe namespace exposed cleanly; installer sees every internal partition.',
  },
  'intel-vmd': {
    label: 'Intel VMD / RST RAID',
    driver: 'Proprietary Windows RAID Mask',
    status: 'blocker',
    note: 'CRITICAL: Linux installers list 0 internal SSDs until UEFI storage controller switches RST -> AHCI.',
  },
};

export const MotherboardViewer: React.FC<MotherboardViewerProps> = ({
  externalSelectedId = null,
  externalSignalActive = false,
  externalExplodeAmount = null,
  externalBlueprint = null,
  externalFocusCamera = false,
  initialComponent = null,
  initialDriverPreset = null,
  onUserInteract,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MotherboardSceneEngine | null>(null);
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [webglFailed, setWebglFailed] = useState(() => !detectWebGLCapability().available);
  const [force2D, setForce2D] = useState(false);
  const [engineReady, setEngineReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(() =>
    initialComponent && HARDWARE_COMPONENTS.some((c) => c.id === initialComponent)
      ? initialComponent
      : 'cpu',
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [blueprint, setBlueprint] = useState(false);
  const [signalBoost, setSignalBoost] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [workloadProfile, setWorkloadProfile] = useState<WorkloadProfile>('idle');
  const [dockCollapsed, setDockCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  // Integrated multi-feature workbench state (3D + Site features unified)
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>(() =>
    initialDriverPreset ? 'drivers' : 'inspect',
  );
  const [liveProbeOut, setLiveProbeOut] = useState<{
    componentId: string;
    command: string;
    lines: string[];
  } | null>(null);
  const [gpuProfile, setGpuProfile] = useState<GpuProfile>(() =>
    initialDriverPreset === 'nvidia' ? 'nvidia' : 'amd',
  );
  const [wifiProfile, setWifiProfile] = useState<WifiProfile>(() =>
    initialDriverPreset === 'realtek' ? 'realtek-broadcom' : 'intel-ax',
  );
  const [storageProfile, setStorageProfile] = useState<StorageProfile>(() =>
    initialDriverPreset === 'intel-vmd' ? 'intel-vmd' : 'ahci-nvme',
  );
  const [bootScenario, setBootScenario] = useState<BootScenario>('nousb-fat32');
  const [syscallIdx, setSyscallIdx] = useState(0);
  const [tracingSyscall, setTracingSyscall] = useState(false);
  const syscallTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (syscallTimerRef.current) window.clearInterval(syscallTimerRef.current);
    };
  }, []);

  const { askMentor, runCommand } = useAppStore();

  const useFallback2D = webglFailed || force2D;
  const displayedSelectedId = externalSelectedId ?? selectedId;
  const displayedExplode = externalExplodeAmount ?? explodeAmount;
  const displayedBlueprint = externalBlueprint ?? blueprint;
  const exploded = displayedExplode > 0.05;

  const activeAlerts = useMemo((): Record<string, HardwareAlertLevel> => {
    if (workbenchTab === 'syscall') {
      const layer = MACHINE_STACK_LAYERS[syscallIdx];
      const hw = layer ? SYSCALL_LAYER_TO_HW[layer.id] ?? 'cpu' : 'cpu';
      return { [hw]: 'ok', bus: 'ok' };
    }
    if (workbenchTab === 'drivers') {
      return {
        gpu: GPU_META[gpuProfile].status,
        io: WIFI_META[wifiProfile].status,
        nvme: STORAGE_META[storageProfile].status,
      };
    }
    if (workbenchTab === 'boot') {
      if (bootScenario === 'usb') {
        return { io: 'ok', ram: 'ok', cpu: 'ok', nvme: 'normal' };
      }
      if (bootScenario === 'nousb-fat32') {
        return { nvme: 'ok', ram: 'ok', cpu: 'ok' };
      }
      return { nvme: 'blocker', bus: 'caution' };
    }
    return {};
  }, [workbenchTab, syscallIdx, gpuProfile, wifiProfile, storageProfile, bootScenario]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl || useFallback2D) return;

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
      setEngineReady(false);
      instance?.dispose();
      engineRef.current = null;
    };
  }, [useFallback2D]);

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
    engineRef.current?.setSignalBoost(
      signalBoost ||
        externalSignalActive ||
        workbenchTab === 'syscall' ||
        (workbenchTab === 'boot' && bootScenario !== 'fast-startup-lock'),
    );
  }, [signalBoost, externalSignalActive, workbenchTab, bootScenario]);

  useEffect(() => {
    if (!engineReady) return;
    engineRef.current?.setComponentAlerts(activeAlerts);
  }, [engineReady, activeAlerts]);

  useEffect(() => {
    if (!engineReady) return;
    engineRef.current?.setWorkloadProfile(workloadProfile);
  }, [engineReady, workloadProfile]);

  useEffect(() => {
    if (!engineReady || !initialComponent) return;
    engineRef.current?.setSelectedComponent(initialComponent, true);
  }, [engineReady, initialComponent]);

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

  const sandboxProbeCommand = COMPONENT_SANDBOX_PROBES[activeSpec.id] ?? 'lspci -nnk';

  const handleExecuteInlineProbe = () => {
    const res = runCommand(sandboxProbeCommand);
    setLiveProbeOut({
      componentId: activeSpec.id,
      command: sandboxProbeCommand,
      lines: res.output.slice(0, 8),
    });
  };

  const handleTraceSyscallIn3D = () => {
    if (tracingSyscall) return;
    setTracingSyscall(true);
    setSyscallIdx(0);
    handleSelectFromToolbar(SYSCALL_LAYER_TO_HW[MACHINE_STACK_LAYERS[0].id] ?? 'cpu', false);
    let step = 0;
    syscallTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= MACHINE_STACK_LAYERS.length) {
        if (syscallTimerRef.current) window.clearInterval(syscallTimerRef.current);
        syscallTimerRef.current = null;
        setTracingSyscall(false);
      } else {
        setSyscallIdx(step);
        const hw = SYSCALL_LAYER_TO_HW[MACHINE_STACK_LAYERS[step].id] ?? 'cpu';
        handleSelectFromToolbar(hw, false);
      }
    }, 480);
  };

  return (
    <SpotlightCard className="rounded-lg border border-[#27272A] bg-[#101012] overflow-hidden shadow-2xl">
      {/* Main 3D Stage + Multi-Feature Telemetry Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* 3D Canvas Viewport */}
        <div
          className="relative lg:col-span-7 min-h-[380px] sm:min-h-[450px] bg-[#09090B] border-b lg:border-b-0 lg:border-r border-[#27272A] overflow-hidden"
          data-testid="motherboard-3d-stage"
          data-exploded={exploded ? 'true' : 'false'}
          data-selected={displayedSelectedId}
        >
          {!useFallback2D ? (
            <>
              <div ref={canvasMountRef} className="w-full h-full min-h-[380px] sm:min-h-[450px]" />

              {!engineReady && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 cad-grid-bg text-xs font-mono text-[#8F8F99]">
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
                    const alert = activeAlerts[comp.id];
                    const pinTone =
                      alert === 'blocker'
                        ? 'bg-[#EF4444]/90 text-white border-[#FCA5A5] z-20'
                        : alert === 'caution'
                          ? 'bg-[#F59E0B] text-[#09090B] border-[#FDE68A] font-semibold z-20'
                          : alert === 'ok'
                            ? 'bg-[#10B981] text-[#052E16] border-[#6EE7B7] font-semibold z-15'
                            : isSelected
                              ? 'bg-[#3B82F6] text-white border-[#93C5FD] shadow-lg scale-105 z-20'
                              : isHovered
                                ? 'bg-[#18181B]/95 text-[#60A5FA] border-[#60A5FA] z-10'
                                : 'bg-[#09090B]/80 text-[#A1A1AA] border-[#3F3F46]/80 hover:border-[#60A5FA] hover:text-[#FAFAFA]';
                    return (
                      <button
                        key={comp.id}
                        ref={(el) => {
                          pinRefs.current[comp.id] = el;
                        }}
                        type="button"
                        tabIndex={-1}
                        onClick={() => handleSelectFromToolbar(comp.id, true)}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-mono border transition-[background-color,border-color,transform] duration-150 ${pinTone}`}
                        style={{ opacity: 0, left: '50%', top: '50%' }}
                      >
                        <span className="tabular-nums font-semibold">0{idx + 1}</span>
                        {(isSelected || isHovered || Boolean(alert)) && (
                          <span className="whitespace-nowrap pr-0.5">{comp.shortLabel}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* Interactive 2D Isometric Hardware Schematic (WebGL Unavailable OR Battery-Saver Toggle) */
            <div className="w-full h-full min-h-[380px] sm:min-h-[450px] flex flex-col items-center justify-center p-6 cad-grid-bg">
              <svg
                viewBox="0 0 460 320"
                className="w-full max-w-md h-auto"
                role="img"
                aria-label="Interactive 2D isometric schematic of an ATX computer motherboard"
              >
                <polygon
                  points="230,30 420,125 230,220 40,125"
                  fill={displayedSelectedId === 'pcb' ? '#172554' : '#121720'}
                  stroke="#3F3F46"
                  strokeWidth="2"
                  className="cursor-pointer"
                  onClick={() => handleSelectFromToolbar('pcb', false)}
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
                  opacity="0.92"
                  className="cursor-pointer"
                  onClick={() => handleSelectFromToolbar('cpu', false)}
                />
                <rect
                  x="278"
                  y="75"
                  width="54"
                  height="16"
                  transform="rotate(26 278 75)"
                  fill={
                    activeAlerts.ram === 'ok'
                      ? '#10B981'
                      : displayedSelectedId === 'ram'
                        ? '#60A5FA'
                        : '#263143'
                  }
                  stroke="#3B82F6"
                  className="cursor-pointer"
                  onClick={() => handleSelectFromToolbar('ram', false)}
                />
                <polygon
                  points="135,148 285,223 265,244 115,169"
                  fill={
                    activeAlerts.gpu === 'caution'
                      ? '#F59E0B'
                      : activeAlerts.gpu === 'ok'
                        ? '#10B981'
                        : displayedSelectedId === 'gpu'
                          ? '#3B82F6'
                          : '#1E293B'
                  }
                  stroke="#60A5FA"
                  className="cursor-pointer"
                  onClick={() => handleSelectFromToolbar('gpu', false)}
                />
                <polygon
                  points="185,134 255,169 245,179 175,144"
                  fill={
                    activeAlerts.nvme === 'blocker'
                      ? '#EF4444'
                      : activeAlerts.nvme === 'ok'
                        ? '#10B981'
                        : displayedSelectedId === 'nvme'
                          ? '#60A5FA'
                          : '#475569'
                  }
                  className="cursor-pointer"
                  onClick={() => handleSelectFromToolbar('nvme', false)}
                />
              </svg>
              <p className="mt-3 text-xs font-mono text-[#A1A1AA] text-center">
                {webglFailed
                  ? '2D CAD Schematic active (WebGL unavailable in this environment) — click parts to inspect'
                  : 'Low-power 2D CAD Schematic active — click CPU, RAM, GPU, NVMe, or Board'}
              </p>
            </div>
          )}

          {/* Top HUD Strip (responsive flex, zero overlap at 390px) */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A1A1AA] bg-[#09090B]/90 border border-[#27272A] px-2.5 py-1 rounded-md max-w-full truncate">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  useFallback2D
                    ? 'bg-[#A1A1AA]'
                    : displayedBlueprint
                      ? 'bg-[#38BDF8]'
                      : signalBoost || externalSignalActive
                        ? 'bg-[#10B981]'
                        : 'bg-[#3B82F6]'
                }`}
              />
              <span className="truncate">
                {hoveredSpec ? (
                  hoveredSpec.name
                ) : useFallback2D ? (
                  '2D Schematic'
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

            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              {!useFallback2D && (
                <>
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
                </>
              )}
              {!webglFailed && (
                <button
                  type="button"
                  onClick={() => setForce2D((v) => !v)}
                  aria-pressed={force2D}
                  title="Switch between 3D WebGL scene and zero-GPU 2D schematic"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                    force2D
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'bg-[#09090B]/90 border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {force2D ? '3D View' : '2D View'}
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Bottom Control Dock (3D camera & explode controls) */}
          {!useFallback2D && (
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

                  <div className="flex items-center gap-3 px-1">
                    <label
                      htmlFor="explode-scrub"
                      className="text-[10px] font-mono uppercase text-[#8F8F99] whitespace-nowrap"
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
                </div>
              )}
            </div>
          )}
        </div>

        {/* Synchronized Multi-Feature Hardware Workbench */}
        <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[#101012]">
          {/* Workbench Feature Switcher */}
          <div className="space-y-4">
            <div
              className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#09090B] border border-[#27272A] text-[11px] font-mono"
              role="tablist"
              aria-label="3D Hardware Workbench Modes"
            >
              {(
                [
                  { id: 'inspect', label: 'Inspect', icon: Cpu },
                  { id: 'syscall', label: 'Syscall 7L', icon: Activity },
                  { id: 'drivers', label: 'Drivers', icon: ShieldAlert },
                  { id: 'boot', label: 'Boot Path', icon: HardDrive },
                ] as const
              ).map((tab) => {
                const active = workbenchTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setWorkbenchTab(tab.id);
                      if (tab.id === 'syscall') {
                        const layer = MACHINE_STACK_LAYERS[syscallIdx];
                        handleSelectFromToolbar(SYSCALL_LAYER_TO_HW[layer?.id ?? 'apps'] ?? 'cpu', true);
                      } else if (tab.id === 'boot') {
                        handleSelectFromToolbar(bootScenario === 'usb' ? 'io' : 'nvme', true);
                      } else if (tab.id === 'drivers' && storageProfile === 'intel-vmd') {
                        handleSelectFromToolbar('nvme', true);
                      }
                    }}
                    className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded transition-colors ${
                      active
                        ? 'bg-[#18181B] text-[#FAFAFA] border border-[#3F3F46]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    <Icon className="w-3 h-3 text-[#60A5FA] shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* MODE 1B: Live 7-Layer Kernel Syscall Tracer inside 3D Workbench */}
            {workbenchTab === 'syscall' && (
              <div className="space-y-2.5" data-testid="workbench-syscall">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-[#8F8F99]">Ring 3 → Ring 0 → NVMe DMA</span>
                  <button
                    type="button"
                    onClick={handleTraceSyscallIn3D}
                    disabled={tracingSyscall}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-white text-[11px] font-sans font-medium"
                  >
                    <Play className="w-3 h-3" />
                    {tracingSyscall ? 'Tracing...' : 'Trace open()'}
                  </button>
                </div>

                <div className="space-y-1 max-h-[205px] overflow-y-auto pr-0.5">
                  {MACHINE_STACK_LAYERS.map((layer, idx) => {
                    const active = idx === syscallIdx;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => {
                          setSyscallIdx(idx);
                          handleSelectFromToolbar(SYSCALL_LAYER_TO_HW[layer.id] ?? 'cpu', true);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-[#10B981]/10 border-[#10B981] text-[#FAFAFA]'
                            : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        <span className="font-mono truncate">
                          L{layer.level} · {layer.name}
                        </span>
                        <span className="font-mono text-[10px] text-[#60A5FA] shrink-0">
                          {SYSCALL_LAYER_TO_HW[layer.id]?.toUpperCase()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-md bg-[#09090B] border border-[#27272A] p-2.5 text-[11px] font-mono space-y-1">
                  <div className="text-[#34D399]">
                    {MACHINE_STACK_LAYERS[syscallIdx]?.traceEvent}
                  </div>
                  <div className="text-[#8F8F99] truncate">
                    $ {MACHINE_STACK_LAYERS[syscallIdx]?.command}
                  </div>
                </div>
              </div>
            )}

            {/* MODE 1: Inspect + Live Inline CLI Probe */}
            {workbenchTab === 'inspect' && (
              <div className="space-y-3.5" data-testid="workbench-inspect">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#8F8F99]">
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

                <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">{activeSpec.role}</p>

                {/* Dynamic 3D Workload & hwmon Telemetry */}
                <div className="rounded-md bg-[#09090B] border border-[#27272A] p-2.5 space-y-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[#8F8F99]">Simulated Workload (3D Fans / Thermal)</span>
                    <span className="text-[#60A5FA] tabular-nums">
                      {WORKLOAD_META[workloadProfile].temp} · {WORKLOAD_META[workloadProfile].clock} · {WORKLOAD_META[workloadProfile].fanRpm}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1" role="group" aria-label="Select simulated hardware workload">
                    {(['idle', 'container-build', 'gaming-shader', 'nousb-toram'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setWorkloadProfile(mode)}
                        aria-pressed={workloadProfile === mode}
                        className={`px-1.5 py-1 rounded text-[10px] border transition-colors ${
                          workloadProfile === mode
                            ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                            : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {WORKLOAD_META[mode].label}
                      </button>
                    ))}
                  </div>
                </div>

                <dl className="space-y-2.5 pt-3 border-t border-[#27272A] text-xs">
                  <div>
                    <dt className="font-mono text-[#8F8F99]">Linux Kernel Interface</dt>
                    <dd className="mt-0.5 text-[#FAFAFA] font-mono">{activeSpec.kernelInterface}</dd>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="font-mono text-[#8F8F99]">Inspect on Real Linux</dt>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleExecuteInlineProbe}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-[#34D399] hover:underline"
                        >
                          <Play className="w-3 h-3" />
                          Run Probe Here
                        </button>
                        <Link
                          to={`/terminal?run=${encodeURIComponent(sandboxProbeCommand)}`}
                          className="text-[11px] font-mono text-[#60A5FA] hover:underline"
                        >
                          Full Shell →
                        </Link>
                      </div>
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

                {liveProbeOut && liveProbeOut.componentId === activeSpec.id && (
                  <pre
                    data-testid="workbench-inline-cli-output"
                    className="rounded-md bg-[#09090B] border border-[#10B981]/40 p-2.5 text-[11px] font-mono text-[#D4D4D8] max-h-32 overflow-y-auto whitespace-pre-wrap leading-relaxed"
                  >
                    <span className="text-[#34D399]">$ {liveProbeOut.command}</span>
                    {'\n'}
                    {liveProbeOut.lines.join('\n')}
                  </pre>
                )}
              </div>
            )}

            {/* MODE 2: 3D-Linked Driver & Firmware Risk Simulator */}
            {workbenchTab === 'drivers' && (
              <div className="space-y-3.5" data-testid="workbench-drivers">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#8F8F99]">
                  <span>3D Hardware Driver &amp; BIOS Probe</span>
                  <Link to="/compatibility" className="text-[#60A5FA] hover:underline">
                    Decode lspci →
                  </Link>
                </div>

                {/* Storage Firmware */}
                <div className="rounded-md border border-[#27272A] bg-[#09090B] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[#FAFAFA]">NVMe Controller Mode</span>
                    <span
                      className={`font-mono text-[11px] ${
                        STORAGE_META[storageProfile].status === 'blocker' ? 'text-[#FCA5A5]' : 'text-[#34D399]'
                      }`}
                    >
                      {STORAGE_META[storageProfile].driver}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['ahci-nvme', 'intel-vmd'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setStorageProfile(opt);
                          handleSelectFromToolbar('nvme', true);
                        }}
                        className={`px-2 py-1.5 rounded text-[11px] font-mono border transition-colors ${
                          storageProfile === opt
                            ? opt === 'intel-vmd'
                              ? 'bg-[#EF4444]/15 border-[#EF4444] text-[#FCA5A5]'
                              : 'bg-[#10B981]/15 border-[#10B981] text-[#34D399]'
                            : 'bg-[#101012] border-[#27272A] text-[#A1A1AA]'
                        }`}
                      >
                        {STORAGE_META[opt].label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">{STORAGE_META[storageProfile].note}</p>
                </div>

                {/* GPU Stack */}
                <div className="rounded-md border border-[#27272A] bg-[#09090B] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[#FAFAFA]">PCIe x16 GPU Stack</span>
                    <span
                      className={`font-mono text-[11px] ${
                        GPU_META[gpuProfile].status === 'caution' ? 'text-[#F59E0B]' : 'text-[#34D399]'
                      }`}
                    >
                      {GPU_META[gpuProfile].driver}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['amd', 'nvidia', 'intel'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setGpuProfile(opt);
                          handleSelectFromToolbar('gpu', true);
                        }}
                        className={`px-2 py-1.5 rounded text-[11px] font-mono border transition-colors ${
                          gpuProfile === opt
                            ? opt === 'nvidia'
                              ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F59E0B]'
                              : 'bg-[#10B981]/15 border-[#10B981] text-[#34D399]'
                            : 'bg-[#101012] border-[#27272A] text-[#A1A1AA]'
                        }`}
                      >
                        {GPU_META[opt].label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">{GPU_META[gpuProfile].note}</p>
                </div>

                {/* Wi-Fi Chipset */}
                <div className="rounded-md border border-[#27272A] bg-[#09090B] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[#FAFAFA]">Rear I/O &amp; Wireless Card</span>
                    <span
                      className={`font-mono text-[11px] ${
                        WIFI_META[wifiProfile].status === 'blocker' ? 'text-[#FCA5A5]' : 'text-[#34D399]'
                      }`}
                    >
                      {WIFI_META[wifiProfile].driver}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['intel-ax', 'realtek-broadcom'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setWifiProfile(opt);
                          handleSelectFromToolbar('io', true);
                        }}
                        className={`px-2 py-1.5 rounded text-[11px] font-mono border transition-colors ${
                          wifiProfile === opt
                            ? opt === 'realtek-broadcom'
                              ? 'bg-[#EF4444]/15 border-[#EF4444] text-[#FCA5A5]'
                              : 'bg-[#10B981]/15 border-[#10B981] text-[#34D399]'
                            : 'bg-[#101012] border-[#27272A] text-[#A1A1AA]'
                        }`}
                      >
                        {WIFI_META[opt].label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">{WIFI_META[wifiProfile].note}</p>
                </div>
              </div>
            )}

            {/* MODE 3: Interactive 3D Boot Signal Flow (USB vs No-USB Internal FAT32) */}
            {workbenchTab === 'boot' && (
              <div className="space-y-3.5" data-testid="workbench-boot">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#8F8F99]">
                  <span>3D Hardware Boot Data Flow</span>
                  <Link to="/migration#live-usb-lab" className="text-[#60A5FA] hover:underline">
                    Full Boot Simulator →
                  </Link>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      id: 'nousb-fat32' as const,
                      title: 'No-USB Internal FAT32 Partition (toram)',
                      path: 'NVMe (p4 LIVE_ISO) → DDR5 RAM → CPU Ring 0',
                      component: 'nvme',
                      note: 'Zero USB drive needed. UEFI or GRUB2 loopback loads the ISO straight from internal FAT32 into DDR5 RAM at NVMe speed, letting you safely format ONLY target partition p5.',
                    },
                    {
                      id: 'usb' as const,
                      title: 'Standard Live USB Flash Session',
                      path: 'Rear I/O USB → DDR5 RAM → CPU Ring 0',
                      component: 'io',
                      note: 'Boots read-only via xHCI USB controller into RAM; internal NVMe stays unmounted with zero writes.',
                    },
                    {
                      id: 'fast-startup-lock' as const,
                      title: 'Windows Fast Startup Lock Hazard',
                      path: 'NVMe p3 NTFS (hiberfil.sys dirty flag)',
                      component: 'nvme',
                      note: 'Before shrinking Windows for either USB or No-USB dual-boot, run powercfg /h off and suspend BitLocker so NTFS unlocks cleanly.',
                    },
                  ].map((item) => {
                    const active = bootScenario === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setBootScenario(item.id);
                          handleSelectFromToolbar(item.component, true);
                        }}
                        className={`w-full text-left rounded-md border p-3 space-y-1 transition-colors ${
                          active
                            ? item.id === 'fast-startup-lock'
                              ? 'bg-[#EF4444]/10 border-[#EF4444]'
                              : 'bg-[#10B981]/10 border-[#10B981]'
                            : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#FAFAFA]">{item.title}</div>
                        <div className="text-[11px] font-mono text-[#60A5FA]">{item.path}</div>
                        {active && <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">{item.note}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#27272A] flex flex-wrap items-center justify-between gap-2">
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
            <Link
              to="/experience"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
            >
              <Monitor className="w-3.5 h-3.5 text-[#60A5FA]" />
              Desktop Sandbox →
            </Link>
          </div>
        </div>
      </div>

      {/* Accessible Keyboard Component Selector Bar (all 8 components; press 1-8 when focused) */}
      <div
        className="border-t border-[#27272A] bg-[#0C0C0F] px-4 py-3"
        role="toolbar"
        aria-label="Inspect motherboard hardware components"
        onKeyDown={(e) => {
          const num = Number(e.key);
          if (num >= 1 && num <= HARDWARE_COMPONENTS.length) {
            e.preventDefault();
            handleSelectFromToolbar(HARDWARE_COMPONENTS[num - 1].id, true);
          }
        }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {HARDWARE_COMPONENTS.map((comp, idx) => {
            const active = comp.id === displayedSelectedId;
            const alert = activeAlerts[comp.id];
            const btnStyle =
              alert === 'blocker'
                ? 'bg-[#EF4444]/20 border border-[#EF4444] text-[#FCA5A5]'
                : alert === 'caution'
                  ? 'bg-[#F59E0B]/20 border border-[#F59E0B] text-[#F59E0B]'
                  : active
                    ? 'bg-[#3B82F6] text-white shadow-sm border border-[#3B82F6]'
                    : 'bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] border border-transparent';
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => handleSelectFromToolbar(comp.id, true)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-all whitespace-nowrap ${btnStyle}`}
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
