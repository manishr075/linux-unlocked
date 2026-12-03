import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Flame,
  HardDrive,
  Layers,
  Monitor,
  Play,
  RotateCcw,
  ShieldAlert,
  Terminal,
  View,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { HARDWARE_COMPONENTS, MACHINE_STACK_LAYERS } from '../data/hardware';
import type {
  CameraPreset,
  HardwareAlertLevel,
  MotherboardSceneEngine,
  ProjectedAnchor,
  RenderLens,
  WorkloadProfile,
} from '../engines/MotherboardScene';
import { spatialAudio } from '../engines/spatialAudio';
import { useAppStore } from '../store/AppStoreContext';
import { detectWebGLCapability } from '../utils/webglProbe';
import { SpotlightCard } from './MotionPrimitives';

export interface MotherboardViewerHandle {
  applyLens: (lens: RenderLens) => void;
  enableAscii: (enabled: boolean) => void;
  dropMass: () => void;
}

export interface MotherboardViewerProps {
  externalSelectedId?: string | null;
  externalSignalActive?: boolean;
  externalExplodeAmount?: number | null;
  externalBlueprint?: boolean | null;
  externalFocusCamera?: boolean;
  externalScrollProgress?: number | null;
  initialComponent?: string | null;
  initialDriverPreset?: string | null;
  actionsRef?: React.RefObject<MotherboardViewerHandle | null>;
  onUserInteract?: () => void;
}

type WorkbenchTab = 'inspect' | 'syscall' | 'drivers' | 'boot';
type GpuProfile = 'amd' | 'nvidia' | 'intel';
type WifiProfile = 'intel-ax' | 'realtek-broadcom';
type StorageProfile = 'ahci-nvme' | 'intel-vmd';
type BootScenario = 'usb' | 'nousb-fat32' | 'fast-startup-lock';

const WORKLOAD_META: Record<
  WorkloadProfile,
  { label: string; userLabel: string; temp: string; clock: string; fanRpm: string; power: string }
> = {
  idle: { label: 'Idle', userLabel: 'Quiet', temp: '38°C', clock: '2.1 GHz', fanRpm: '920 RPM', power: '14 W' },
  'container-build': { label: 'Build', userLabel: 'Work', temp: '68°C', clock: '4.9 GHz', fanRpm: '1840 RPM', power: '88 W' },
  'gaming-shader': { label: 'Proton 3D', userLabel: 'Gaming', temp: '76°C', clock: '5.1 GHz', fanRpm: '2620 RPM', power: '142 W' },
  'nousb-toram': { label: 'FAT32 toram', userLabel: 'No-USB Boot', temp: '49°C', clock: '4.4 GHz', fanRpm: '1380 RPM', power: '41 W' },
};

const USER_PLAIN_GUIDE: Record<
  string,
  { plainTitle: string; analogy: string; safetyNote: string; worksOutOfBox: string }
> = {
  pcb: {
    plainTitle: 'The Motherboard (Your PC’s Road Network)',
    analogy: 'Every cable, slot, and data lane on this dark fiberglass board links your storage, memory, CPU, and graphics together.',
    safetyNote: 'Switching to Linux never physically alters your motherboard firmware — you can keep Windows dual-booted or switch back anytime.',
    worksOutOfBox: 'Automatically detected on modern laptops & desktops.',
  },
  cpu: {
    plainTitle: 'Processor (The Brain Behind Every Click)',
    analogy: 'Executes every app you open. Notice when you click "Peek Inside", the protective metal lid lifts to reveal the multi-chiplet silicon dies.',
    safetyNote: 'Both AMD Ryzen and Intel Core processors run natively on Linux, often with cleaner background CPU usage.',
    worksOutOfBox: '100% plug-and-play across AMD & Intel PCs.',
  },
  vrm: {
    plainTitle: 'Copper Heatpipes & Cooling Fins',
    analogy: 'Draws heat out of power regulators so your processor stays fast and quiet instead of throttling or running loud fans.',
    safetyNote: 'Switch between Quiet and Gaming below to watch fan airflow and heatpipe load react cleanly.',
    worksOutOfBox: 'Automatic hardware fan curves managed seamlessly.',
  },
  ram: {
    plainTitle: 'Memory Sticks (DDR5 Short-Term Desk)',
    analogy: 'Holds open browser tabs, documents, and apps in instant reach. Linux also uses free RAM to speed up loading your files.',
    safetyNote: 'Even older laptops with 4–8 GB RAM feel noticeably snappier on Linux Mint XFCE or Debian.',
    worksOutOfBox: 'No setup needed — faster idle footprint than Windows.',
  },
  gpu: {
    plainTitle: 'Graphics Card (3D Gaming, Video & Crisp Displays)',
    analogy: 'Handles your monitor, 4K playback, video editing, and PC games via Proton/Steam.',
    safetyNote: 'AMD & Intel graphics work instantly from USB/ISO. NVIDIA RTX works cleanly on Pop!_OS NVIDIA ISO or Ubuntu Additional Drivers.',
    worksOutOfBox: 'AMD & Intel ready instantly · NVIDIA takes 1 click in setup.',
  },
  nvme: {
    plainTitle: 'M.2 Solid-State Drive (Where Your Photos & OS Live)',
    analogy: 'Click "Peek Inside" to lift the silver thermal shield and see the controller & NAND memory chips inside.',
    safetyNote: 'CRITICAL: Before shrinking Windows, turn off BitLocker encryption / Fast Startup and consider our No-USB temporary FAT32 method if you do not have a USB stick.',
    worksOutOfBox: 'Requires AHCI mode (not Intel RST RAID) in UEFI settings.',
  },
  io: {
    plainTitle: 'Rear Ports, USB-C, Ethernet & Wi-Fi',
    analogy: 'Plugged in a mouse, printer, headphones, or Wi-Fi adapter? It passes through these controllers.',
    safetyNote: 'Intel AX Wi-Fi and standard USB work immediately. Verify Realtek/Broadcom laptop Wi-Fi in a Live test before wiping Windows.',
    worksOutOfBox: 'Always test Wi-Fi & audio in the Live preview first.',
  },
  bus: {
    plainTitle: 'High-Speed Data Highways',
    analogy: 'Shows real-time signals moving files from your SSD into RAM and onto your screen at gigabytes per second.',
    safetyNote: 'Modern NVMe + RAM direct transfers make loading Linux from a temporary FAT32 RAM partition surprisingly quick.',
    worksOutOfBox: 'Built into hardware.',
  },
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
    driver: 'nvidia-open v570+ / Explicit Sync (Repo)',
    status: 'caution',
    note: 'Open-kernel modules (default Turing+ RTX 20–50) with Wayland Explicit Sync cleanly resolve flicker, enabled via Pop!_OS/Bazzite NVIDIA ISOs, Ubuntu Additional Drivers, or RPM Fusion.',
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
    label: 'Intel AX200 / BE200',
    driver: 'iwlwifi + linux-firmware (In-Tree)',
    status: 'ok',
    note: 'Mainline Wi-Fi 6/6E/7 (BE200/BE202 on kernel 6.5–6.14+) & Bluetooth work cleanly during Live session.',
  },
  'realtek-broadcom': {
    label: 'Realtek / Broadcom OEM',
    driver: 'rtw89 / RTL8922AU DKMS (Verify ID)',
    status: 'blocker',
    note: 'PCIe RTL8922AE/8852BE ships native in kernels 6.12+, whereas USB Wi-Fi 7 dongles (RTL8922AU) & Broadcom often need DKMS drivers. Keep USB tethering handy.',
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

const ASCII_CHARS = ' .:-=+*#%@';

export const MotherboardViewer: React.FC<MotherboardViewerProps> = ({
  externalSelectedId = null,
  externalSignalActive = false,
  externalExplodeAmount = null,
  externalBlueprint = null,
  externalFocusCamera = false,
  externalScrollProgress = null,
  initialComponent = null,
  initialDriverPreset = null,
  actionsRef,
  onUserInteract,
}) => {
  const { state, askMentor, runCommand } = useAppStore();
  const isDev = state.siteMode === 'dev' || Boolean(initialDriverPreset);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const asciiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const asciiScratchRef = useRef<HTMLCanvasElement | null>(null);
  const asciiEnabledRef = useRef(false);
  const lastAsciiTimeRef = useRef(0);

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
  const [renderLens, setRenderLens] = useState<RenderLens>('studio');
  const [asciiEnabled, setAsciiEnabled] = useState(false);
  const [physicsCount, setPhysicsCount] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [signalBoost, setSignalBoost] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [workloadProfile, setWorkloadProfile] = useState<WorkloadProfile>('idle');
  const [dockCollapsed, setDockCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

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

  const drawAsciiPass = useCallback((glCanvas: HTMLCanvasElement) => {
    if (!asciiEnabledRef.current || !asciiCanvasRef.current) return;
    const now = performance.now();
    if (now - lastAsciiTimeRef.current < 48) return;
    lastAsciiTimeRef.current = now;

    const target = asciiCanvasRef.current;
    const rect = glCanvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    if (target.width !== Math.floor(rect.width) || target.height !== Math.floor(rect.height)) {
      target.width = Math.floor(rect.width);
      target.height = Math.floor(rect.height);
    }

    const cols = 78;
    const rows = 44;
    if (!asciiScratchRef.current) {
      asciiScratchRef.current = document.createElement('canvas');
      asciiScratchRef.current.width = cols;
      asciiScratchRef.current.height = rows;
    }
    const scratch = asciiScratchRef.current;
    const sCtx = scratch.getContext('2d', { willReadFrequently: true });
    const tCtx = target.getContext('2d');
    if (!sCtx || !tCtx) return;

    sCtx.drawImage(glCanvas, 0, 0, cols, rows);
    const img = sCtx.getImageData(0, 0, cols, rows).data;

    tCtx.fillStyle = '#09090B';
    tCtx.fillRect(0, 0, target.width, target.height);

    const cellW = target.width / cols;
    const cellH = target.height / rows;
    tCtx.font = `600 ${Math.max(8, Math.floor(cellH * 0.92))}px "JetBrains Mono", monospace`;
    tCtx.textBaseline = 'top';

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const r = img[i];
        const g = img[i + 1];
        const b = img[i + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        if (lum < 0.05) continue;
        const charIdx = Math.min(ASCII_CHARS.length - 1, Math.floor(lum * ASCII_CHARS.length));
        const ch = ASCII_CHARS[charIdx];
        tCtx.fillStyle =
          b > r + 24
            ? `rgba(96, 165, 250, ${Math.min(1, lum * 1.45)})`
            : `rgba(228, 228, 231, ${Math.min(1, lum * 1.3)})`;
        tCtx.fillText(ch, x * cellW, y * cellH);
      }
    }
  }, []);

  const useFallback2D = webglFailed || force2D;
  const displayedSelectedId = externalSelectedId ?? selectedId;
  const displayedExplode =
    externalExplodeAmount ?? (externalScrollProgress !== null ? externalScrollProgress : explodeAmount);
  const displayedBlueprint = isDev ? (externalBlueprint ?? blueprint) : false;
  const effectiveLens: RenderLens = isDev ? renderLens : 'studio';
  const effectiveAscii = isDev && asciiEnabled && !useFallback2D;
  const exploded = displayedExplode > 0.05;

  useEffect(() => {
    asciiEnabledRef.current = effectiveAscii;
    if (effectiveAscii && engineReady) {
      engineRef.current?.requestRender();
    }
  }, [effectiveAscii, engineReady]);

  const activeAlerts = useMemo((): Record<string, HardwareAlertLevel> => {
    if (!isDev) return {};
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
  }, [isDev, workbenchTab, syscallIdx, gpuProfile, wifiProfile, storageProfile, bootScenario]);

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
          onSelectComponent: (id) => {
            setSelectedId(id);
            const comp = HARDWARE_COMPONENTS.find((c) => c.id === id);
            if (comp) spatialAudio.playComponentPing(id, comp.anchor);
          },
          onHoverComponent: (id) => setHoveredId(id),
          onContextLost: () => setWebglFailed(true),
          onPostRender: drawAsciiPass,
          onPhysicsCountChange: (count) => setPhysicsCount(count),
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
  }, [useFallback2D, drawAsciiPass]);

  useEffect(() => {
    if (!engineReady || !externalSelectedId) return;
    engineRef.current?.setSelectedComponent(externalSelectedId, externalFocusCamera);
  }, [engineReady, externalSelectedId, externalFocusCamera]);

  useEffect(() => {
    if (!engineReady) return;
    if (externalScrollProgress !== null && externalExplodeAmount === null) {
      engineRef.current?.setScrollChoreography(externalScrollProgress);
    } else {
      engineRef.current?.setExplodedAmount(displayedExplode);
    }
  }, [engineReady, displayedExplode, externalScrollProgress, externalExplodeAmount]);

  useEffect(() => {
    if (!engineReady) return;
    engineRef.current?.setBlueprintMode(displayedBlueprint);
  }, [engineReady, displayedBlueprint]);

  useEffect(() => {
    if (!engineReady) return;
    engineRef.current?.setRenderLens(effectiveLens);
  }, [engineReady, effectiveLens]);

  useEffect(() => {
    engineRef.current?.setSignalBoost(
      signalBoost ||
        externalSignalActive ||
        (isDev && workbenchTab === 'syscall') ||
        (isDev && workbenchTab === 'boot' && bootScenario !== 'fast-startup-lock'),
    );
  }, [signalBoost, externalSignalActive, isDev, workbenchTab, bootScenario]);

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

  useEffect(() => {
    if (!actionsRef) return;
    actionsRef.current = {
      applyLens: (lens) => {
        setAsciiEnabled(false);
        setRenderLens(lens);
      },
      enableAscii: (enabled) => {
        setAsciiEnabled(enabled);
      },
      dropMass: () => {
        engineRef.current?.dropCalibrationMass();
      },
    };
    return () => {
      actionsRef.current = null;
    };
  }, [actionsRef]);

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

  const handleSelectLens = (lens: RenderLens) => {
    onUserInteract?.();
    setAsciiEnabled(false);
    setRenderLens(lens);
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
      setRenderLens('studio');
      setAsciiEnabled(false);
    }
    engineRef.current?.setCameraPreset(preset);
  };

  const handleSelectFromToolbar = (id: string, focus = true) => {
    onUserInteract?.();
    setSelectedId(id);
    engineRef.current?.setSelectedComponent(id, focus);
    const comp = HARDWARE_COMPONENTS.find((c) => c.id === id);
    if (comp) spatialAudio.playComponentPing(id, comp.anchor);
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

  const plainGuide = USER_PLAIN_GUIDE[activeSpec.id] ?? USER_PLAIN_GUIDE.cpu;

  return (
    <SpotlightCard className="rounded-lg border border-[#27272A] bg-[#101012] overflow-hidden shadow-2xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* 3D Canvas Viewport */}
        <div
          className="relative lg:col-span-7 min-h-[380px] sm:min-h-[460px] bg-[#09090B] border-b lg:border-b-0 lg:border-r border-[#27272A] overflow-hidden"
          data-testid="motherboard-3d-stage"
          data-exploded={exploded ? 'true' : 'false'}
          data-selected={displayedSelectedId}
          data-lens={effectiveAscii ? 'ascii' : effectiveLens}
        >
          {!useFallback2D ? (
            <>
              <div ref={canvasMountRef} className="w-full h-full min-h-[380px] sm:min-h-[460px]" />

              {effectiveAscii && (
                <canvas
                  ref={asciiCanvasRef}
                  data-testid="ascii-shader-canvas"
                  aria-label="Live ASCII luminance shader view of 3D motherboard"
                  className="pointer-events-none absolute inset-0 w-full h-full z-10 bg-[#09090B]"
                />
              )}

              {!engineReady && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 cad-grid-bg text-xs font-mono text-[#8F8F99]">
                  <div className="w-8 h-8 rounded-full border-2 border-[#3B82F6]/30 border-t-[#60A5FA] animate-spin" />
                  <span>
                    {isDev
                      ? 'Initializing WebGL2 Silicon & Cannon Physics...'
                      : 'Loading 3D Interactive PC Anatomy...'}
                  </span>
                </div>
              )}

              {/* Live 3D-Projected CAD Callout Pins */}
              {engineReady && !effectiveAscii && (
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
            <div className="w-full h-full min-h-[380px] sm:min-h-[460px] flex flex-col items-center justify-center p-6 cad-grid-bg">
              <svg
                viewBox="0 0 460 320"
                className="w-full max-w-md h-auto"
                role="img"
                aria-label="Interactive 2D isometric schematic of an ATX computer motherboard"
              >
                <polygon
                  points="230,30 420,125 230,220 40,125"
                  fill={displayedSelectedId === 'pcb' ? '#172554' : '#0C1017'}
                  stroke="#3F3F46"
                  strokeWidth="2"
                  className="cursor-pointer"
                  onClick={() => handleSelectFromToolbar('pcb', false)}
                />
                <polygon points="40,125 230,220 230,235 40,140" fill="#090B10" stroke="#27272A" />
                <polygon points="420,125 230,220 230,235 420,140" fill="#18181B" stroke="#27272A" />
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
                  ? '2D CAD Schematic active — click CPU, RAM, GPU, NVMe, or Motherboard'
                  : 'Low-power 2D Schematic active — click parts to inspect'}
              </p>
            </div>
          )}

          {/* Top HUD Strip */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A1A1AA] bg-[#09090B]/90 border border-[#27272A] px-2.5 py-1 rounded-md max-w-full truncate">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  useFallback2D
                    ? 'bg-[#A1A1AA]'
                    : effectiveLens === 'thermal'
                      ? 'bg-[#F59E0B]'
                      : displayedBlueprint || effectiveLens === 'xray'
                        ? 'bg-[#38BDF8]'
                        : signalBoost || externalSignalActive
                          ? 'bg-[#10B981]'
                          : 'bg-[#3B82F6]'
                }`}
              />
              <span className="truncate">
                {hoveredSpec
                  ? hoveredSpec.name
                  : useFallback2D
                    ? '2D Schematic'
                    : effectiveAscii
                      ? 'ASCII GPU Luminance Shader'
                      : effectiveLens === 'thermal'
                        ? 'FLIR Thermal IR GLSL Shader'
                        : effectiveLens === 'xray' || displayedBlueprint
                          ? 'Fresnel PCB X-Ray Shader'
                          : isDev
                            ? 'Drag to orbit · Click pins or silicon'
                            : 'Drag to rotate · Tap any PC part'}
              </span>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1 shrink-0">
              {!useFallback2D && isDev && (
                <>
                  <div
                    role="group"
                    aria-label="GLSL shader inspection lens"
                    className="inline-flex items-center p-0.5 rounded-md bg-[#09090B]/92 border border-[#27272A] text-[10px] font-mono"
                  >
                    {(
                      [
                        { id: 'studio', label: 'PBR' },
                        { id: 'thermal', label: 'Thermal IR' },
                        { id: 'xray', label: 'X-Ray' },
                      ] as const
                    ).map((l) => {
                      const active = !asciiEnabled && renderLens === l.id;
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => handleSelectLens(l.id)}
                          aria-pressed={active}
                          className={`px-2 py-0.5 rounded transition-colors ${
                            active
                              ? l.id === 'thermal'
                                ? 'bg-[#F59E0B] text-[#09090B] font-semibold'
                                : 'bg-[#3B82F6] text-white font-semibold'
                              : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                          }`}
                        >
                          {l.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        onUserInteract?.();
                        setAsciiEnabled((v) => !v);
                      }}
                      aria-pressed={asciiEnabled}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        asciiEnabled
                          ? 'bg-[#10B981] text-[#052E16] font-semibold'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      ASCII
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleBlueprint}
                    aria-pressed={displayedBlueprint}
                    className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono rounded-md border transition-colors ${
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
                    className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono rounded-md border transition-colors ${
                      signalBoost || externalSignalActive
                        ? 'bg-[#10B981]/20 border-[#10B981] text-[#34D399]'
                        : 'bg-[#09090B]/90 border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    <Activity className="w-3 h-3" />
                    Bus Pulse
                  </button>

                  {spatialAudio.isSupported() && (
                    <button
                      type="button"
                      onClick={() => {
                        const active = spatialAudio.setEnabled(!audioEnabled);
                        setAudioEnabled(active);
                      }}
                      aria-pressed={audioEnabled}
                      title="Web Audio API 3D HRTF spatial cues on component clicks"
                      className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono rounded-md border transition-colors ${
                        audioEnabled
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#93C5FD]'
                          : 'bg-[#09090B]/90 border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {audioEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                      {audioEnabled ? 'HRTF On' : 'HRTF'}
                    </button>
                  )}
                </>
              )}

              {!useFallback2D && !isDev && (
                <button
                  type="button"
                  onClick={handleToggleExploded}
                  aria-pressed={exploded}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                    exploded
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'bg-[#09090B]/90 border-[#27272A] text-[#FAFAFA] hover:border-[#3F3F46]'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  {exploded ? 'Close Lid' : 'Peek Inside'}
                </button>
              )}

              {!webglFailed && (
                <button
                  type="button"
                  onClick={() => setForce2D((v) => !v)}
                  aria-pressed={force2D}
                  title="Switch between 3D WebGL scene and zero-GPU 2D schematic"
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono rounded-md border transition-colors ${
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

          {/* Bottom Control Dock */}
          {!useFallback2D && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[600px] flex flex-col items-center z-20">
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
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        exploded
                          ? 'bg-[#3B82F6] text-white'
                          : 'bg-[#18181B] text-[#FAFAFA] hover:bg-[#27272A]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {exploded ? 'Assemble' : 'Explode View'}
                    </button>

                    {isDev && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onUserInteract?.();
                            engineRef.current?.dropCalibrationMass();
                            spatialAudio.playMassDropImpact();
                          }}
                          data-testid="physics-drop-btn"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#F59E0B]/15 border border-[#F59E0B]/60 text-[#FCD34D] hover:bg-[#F59E0B]/25 transition-colors whitespace-nowrap"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          Drop Mass ({physicsCount})
                        </button>
                        {physicsCount > 0 && (
                          <button
                            type="button"
                            onClick={() => engineRef.current?.clearPhysicsBodies()}
                            className="px-2 py-1.5 text-[11px] font-mono rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]"
                          >
                            Clear
                          </button>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handlePreset('isometric')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors whitespace-nowrap"
                    >
                      <View className="w-3.5 h-3.5" />
                      Isometric
                    </button>
                    {isDev && (
                      <>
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
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handlePreset('reset')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                    <div className="inline-flex items-center rounded-md bg-[#18181B] border border-[#27272A] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => {
                          onUserInteract?.();
                          engineRef.current?.zoomByFactor(0.84);
                        }}
                        aria-label="Zoom in 3D motherboard"
                        className="p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUserInteract?.();
                          engineRef.current?.zoomByFactor(1.18);
                        }}
                        aria-label="Zoom out 3D motherboard"
                        className="p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] transition-colors border-l border-[#27272A]"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isDev && (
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
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Telemetry Panel: Completely Separate Experience in User vs Dev Mode */}
        {!isDev ? (
          <div
            data-testid="user-hw-explainer"
            className="lg:col-span-5 p-6 flex flex-col justify-between gap-5 bg-[#101012]"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#8F8F99]">
                <span>Interactive PC Inside Guide</span>
                <span className="px-2 py-0.5 rounded-full bg-[#18181B] border border-[#27272A] text-[#FAFAFA]">
                  {activeSpec.shortLabel}
                </span>
              </div>

              <div>
                <h3 className="text-xl font-display font-semibold text-[#FAFAFA] leading-snug">
                  {plainGuide.plainTitle}
                </h3>
                <p className="mt-2 text-sm text-[#D4D4D8] leading-relaxed">{plainGuide.analogy}</p>
              </div>

              <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-4 space-y-2.5 text-xs">
                <div className="font-semibold text-[#60A5FA]">What changes when switching to Linux?</div>
                <p className="text-[#A1A1AA] leading-relaxed">{plainGuide.safetyNote}</p>
                <div className="pt-2 border-t border-[#27272A] flex items-center justify-between text-[11px]">
                  <span className="text-[#8F8F99]">Compatibility Status</span>
                  <span className="text-[#10B981] font-medium">{plainGuide.worksOutOfBox}</span>
                </div>
              </div>

              <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#A1A1AA]">Fan & Cooling Behavior</span>
                  <span className="font-mono text-[#60A5FA] tabular-nums">
                    {WORKLOAD_META[workloadProfile].temp} · {WORKLOAD_META[workloadProfile].fanRpm}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['idle', 'container-build', 'gaming-shader'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWorkloadProfile(m)}
                      className={`py-1.5 px-2 rounded-md text-xs font-medium border transition-colors ${
                        workloadProfile === m
                          ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                          : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {WORKLOAD_META[m].userLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#27272A] flex flex-wrap items-center justify-between gap-2">
              <Link
                to="/compatibility"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#09090B] transition-colors"
              >
                Check My PC Hardware →
              </Link>
              <button
                type="button"
                onClick={() =>
                  askMentor(`In plain beginner-friendly language, how does ${plainGuide.plainTitle} behave on Linux?`)
                }
                className="text-xs font-medium text-[#60A5FA] hover:underline"
              >
                Ask Linux Mentor
              </button>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[#101012]">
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
                    <div className="text-[#34D399]">{MACHINE_STACK_LAYERS[syscallIdx]?.traceEvent}</div>
                    <div className="text-[#8F8F99] truncate">$ {MACHINE_STACK_LAYERS[syscallIdx]?.command}</div>
                  </div>
                </div>
              )}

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

                  <div className="rounded-md bg-[#09090B] border border-[#27272A] p-2.5 space-y-2 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#8F8F99]">Simulated Workload (Fans / Thermal Shader)</span>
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

              {workbenchTab === 'drivers' && (
                <div className="space-y-3.5" data-testid="workbench-drivers">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#8F8F99]">
                    <span>3D Hardware Driver &amp; BIOS Probe</span>
                    <Link to="/compatibility" className="text-[#60A5FA] hover:underline">
                      Decode lspci →
                    </Link>
                  </div>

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
        )}
      </div>

      {/* Component Selector Bar */}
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
