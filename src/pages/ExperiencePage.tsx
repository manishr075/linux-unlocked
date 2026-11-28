import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AppWindow,
  Check,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Maximize2,
  Minimize2,
  Package,
  Save,
  Settings,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import type { DesktopPreferences, DesktopWindowState } from '../types';
import { useAppStore } from '../store/AppStoreContext';
import { autocompleteInput, normalizePath, resolveNode } from '../engines/vfs';

const SOFTWARE_CATALOG = [
  { id: 'firefox', name: 'Firefox Web Browser', origin: 'Flathub', size: '94 MB', desc: 'Open-source privacy-focused web browser.' },
  { id: 'libreoffice', name: 'LibreOffice Suite', origin: 'Native Repo', size: '210 MB', desc: 'Writer, Calc, and Impress office applications.' },
  { id: 'vscode', name: 'Visual Studio Code', origin: 'Official Repo', size: '132 MB', desc: 'Extensible code editor for web and systems development.' },
  { id: 'vlc', name: 'VLC Media Player', origin: 'Flathub', size: '52 MB', desc: 'Plays virtually every audio and video format natively.' },
  { id: 'blender', name: 'Blender 3D Studio', origin: 'Flathub', size: '318 MB', desc: 'Open-source 3D modeling, animation, and rendering suite.' },
  { id: 'obs', name: 'OBS Studio', origin: 'Flathub', size: '112 MB', desc: 'Screen recording and streaming with PipeWire capture.' },
];

const SIMULATED_PROCESSES = [
  { pid: 1, name: 'systemd', user: 'root', cpu: '0.2%', mem: '14 MB', role: 'Init & service manager' },
  { pid: 412, name: 'wayland-compositor', user: 'learner', cpu: '2.1%', mem: '128 MB', role: 'Display compositor' },
  { pid: 488, name: 'pipewire', user: 'learner', cpu: '0.4%', mem: '22 MB', role: 'Low-latency audio & video graph' },
  { pid: 615, name: 'NetworkManager', user: 'root', cpu: '0.1%', mem: '19 MB', role: 'Wi-Fi & Ethernet daemon' },
  { pid: 890, name: 'bash', user: 'learner', cpu: '0.1%', mem: '8 MB', role: 'Interactive shell' },
];

const WALLPAPER_STYLES: Record<DesktopPreferences['wallpaper'], string> = {
  'graphite-grid': 'bg-[#0C1018] cad-grid-bg',
  'kernel-slate': 'bg-gradient-to-br from-[#0B1120] via-[#111827] to-[#0A0C10]',
  'alpine-dusk': 'bg-gradient-to-br from-[#131126] via-[#0F172A] to-[#090D16]',
  'blueprint-navy': 'bg-gradient-to-tr from-[#081226] via-[#0F1F3D] to-[#0A0C10]',
};

const ACCENT_CLASSES: Record<DesktopPreferences['accent'], string> = {
  blue: '#3B82F6',
  violet: '#8B5CF6',
  emerald: '#10B981',
  cyan: '#06B6D4',
};

export const ExperiencePage: React.FC = () => {
  const {
    state,
    updateDesktopPrefs,
    toggleSoftwarePackage,
    vfs,
    cwd,
    terminalHistory,
    runCommand,
    saveVfsFile,
    createVfsFolder,
  } = useAppStore();

  const [launcherOpen, setLauncherOpen] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  const launcherRef = useRef<HTMLDivElement | null>(null);
  const [nextZ, setNextZ] = useState(20);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const resizeRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const [cpuLoad, setCpuLoad] = useState(6.4);
  const [activeWorkspace, setActiveWorkspace] = useState<1 | 2>(1);

  const [windows, setWindows] = useState<DesktopWindowState[]>([
    {
      id: 'win-files',
      appId: 'files',
      title: 'Files — /home/learner',
      x: 118,
      y: 20,
      width: 470,
      height: 340,
      minimized: false,
      maximized: false,
      zIndex: 12,
      workspace: 1,
    },
    {
      id: 'win-terminal',
      appId: 'terminal',
      title: 'Terminal — learner@sandbox',
      x: 610,
      y: 96,
      width: 460,
      height: 330,
      minimized: false,
      maximized: false,
      zIndex: 14,
      workspace: 1,
    },
  ]);

  // App-specific state
  const [filesDir, setFilesDir] = useState('/home/learner');
  const [showHidden, setShowHidden] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editorPath, setEditorPath] = useState('/home/learner/welcome.txt');
  const [editorDraft, setEditorDraft] = useState(() => {
    const node = resolveNode(vfs, '/home/learner/welcome.txt');
    return node?.content ?? '';
  });
  const [editorStatus, setEditorStatus] = useState<string | null>(null);
  const [termInput, setTermInput] = useState('');
  const [termHistIdx, setTermHistIdx] = useState<number | null>(null);
  const [termLog, setTermLog] = useState<
    Array<{ cmd: string; cwd: string; out: string[]; error?: boolean }>
  >([{ cmd: 'pwd', cwd: '/home/learner', out: ['/home/learner'] }]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setCpuLoad(Number((4.8 + windows.filter((w) => !w.minimized).length * 1.1 + Math.random() * 1.4).toFixed(1)));
    }, 4500);
    return () => window.clearInterval(t);
  }, [windows]);

  // Close launcher on outside click or Escape
  useEffect(() => {
    if (!launcherOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (launcherRef.current && !launcherRef.current.contains(e.target as Node)) {
        setLauncherOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLauncherOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [launcherOpen]);

  // Dragging & corner resizing logic
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const bounds = workspaceRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const drag = dragRef.current;
      if (drag) {
        const nextX = Math.max(0, Math.min(bounds.width - 220, e.clientX - bounds.left - drag.offsetX));
        const nextY = Math.max(0, Math.min(bounds.height - 90, e.clientY - bounds.top - drag.offsetY));
        setWindows((prev) =>
          prev.map((w) => (w.id === drag.id ? { ...w, x: nextX, y: nextY } : w)),
        );
      }

      const resize = resizeRef.current;
      if (resize) {
        const dx = e.clientX - resize.startX;
        const dy = e.clientY - resize.startY;
        const nextW = Math.max(300, Math.min(bounds.width - 24, resize.origW + dx));
        const nextH = Math.max(220, Math.min(bounds.height - 24, resize.origH + dy));
        setWindows((prev) =>
          prev.map((w) => (w.id === resize.id ? { ...w, width: nextW, height: nextH } : w)),
        );
      }
    };
    const onUp = () => {
      dragRef.current = null;
      resizeRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const focusWindow = (id: string) => {
    const z = nextZ + 1;
    setNextZ(z);
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: false, zIndex: z } : w)),
    );
  };

  const cycleFocusedWindow = () => {
    const wsWindows = windows.filter((w) => (w.workspace ?? 1) === activeWorkspace);
    if (wsWindows.length === 0) return;
    const sorted = [...wsWindows].sort((a, b) => a.zIndex - b.zIndex);
    focusWindow(sorted[0].id);
  };

  // Alt+Tab keyboard window focus cycling inside desktop simulator
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        cycleFocusedWindow();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const openApp = (appId: DesktopWindowState['appId'], filePath?: string) => {
    setLauncherOpen(false);
    if (appId === 'editor' && filePath) {
      const node = resolveNode(vfs, filePath);
      setEditorPath(filePath);
      setEditorDraft(node?.content ?? '');
      setEditorStatus(null);
    }

    const existing = windows.find((w) => w.appId === appId);
    if (existing) {
      const z = nextZ + 1;
      setNextZ(z);
      setActiveWorkspace(existing.workspace ?? 1);
      setWindows((prev) =>
        prev.map((w) =>
          w.id === existing.id
            ? {
                ...w,
                minimized: false,
                zIndex: z,
                title:
                  appId === 'editor' && filePath
                    ? `Text Editor — ${filePath}`
                    : w.title,
              }
            : w,
        ),
      );
      return;
    }

    const z = nextZ + 1;
    setNextZ(z);
    const titles: Record<DesktopWindowState['appId'], string> = {
      files: `Files — ${filesDir}`,
      terminal: 'Terminal — learner@sandbox',
      editor: `Text Editor — ${filePath ?? editorPath}`,
      monitor: 'System Monitor & Kernel Info',
      software: 'Software Center (Flathub & Repo)',
      settings: 'Desktop Settings',
    };
    const offset = (windows.length % 5) * 34;
    const newWin: DesktopWindowState = {
      id: `win-${appId}-${z}`,
      appId,
      title: titles[appId],
      x: 108 + offset,
      y: 28 + offset,
      width: appId === 'monitor' || appId === 'software' ? 540 : 500,
      height: 360,
      minimized: false,
      maximized: false,
      zIndex: z,
      workspace: activeWorkspace,
    };
    setWindows((prev) => [...prev, newWin]);
  };

  const closeWindow = (id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  };

  const toggleMinimize = (id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w)));
  };

  const toggleMaximize = (id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized, minimized: false } : w)),
    );
  };

  const activeDirNode = useMemo(() => resolveNode(vfs, filesDir), [vfs, filesDir]);
  const dirEntries = useMemo(() => {
    if (!activeDirNode || activeDirNode.type !== 'dir' || !activeDirNode.children) return [];
    return Object.values(activeDirNode.children)
      .filter((c) => showHidden || !c.name.startsWith('.'))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  }, [activeDirNode, showHidden]);

  const handleSaveEditor = () => {
    const res = saveVfsFile(editorPath, editorDraft);
    setEditorStatus(res.ok ? `Saved to ${editorPath} in shared VFS.` : res.error ?? 'Save failed.');
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim().replace(/\//g, '');
    if (!name) return;
    const target = normalizePath(filesDir, name);
    const res = createVfsFolder(target);
    if (res.ok) setNewFolderName('');
  };

  const navigateFilesDir = (nextDir: string) => {
    setFilesDir(nextDir);
    setWindows((prev) =>
      prev.map((w) => (w.appId === 'files' ? { ...w, title: `Files — ${nextDir}` } : w)),
    );
  };

  const handleDesktopTermSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = termInput.trim();
    if (!cmd) return;
    const prevCwd = cwd;
    const res = runCommand(cmd);
    if (res.clear) {
      setTermLog([]);
    } else {
      setTermLog((prev) => [...prev.slice(-14), { cmd, cwd: prevCwd, out: res.output, error: res.error }]);
    }
    setTermInput('');
    setTermHistIdx(null);
  };

  const handleDesktopTermKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      setTermInput((curr) => autocompleteInput(curr, vfs, cwd));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (terminalHistory.length === 0) return;
      const nextIdx =
        termHistIdx === null ? terminalHistory.length - 1 : Math.max(0, termHistIdx - 1);
      setTermHistIdx(nextIdx);
      setTermInput(terminalHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (termHistIdx === null) return;
      if (termHistIdx >= terminalHistory.length - 1) {
        setTermHistIdx(null);
        setTermInput('');
      } else {
        const nextIdx = termHistIdx + 1;
        setTermHistIdx(nextIdx);
        setTermInput(terminalHistory[nextIdx]);
      }
    }
  };

  const accentHex = ACCENT_CLASSES[state.desktopPrefs.accent];
  const activePreset = state.desktopPrefs.layoutPreset ?? 'cinnamon';
  const taskbarAtTop =
    activePreset === 'gnome' || state.desktopPrefs.taskbarPosition === 'top';
  const isTiling = activePreset === 'tiling';

  const visibleWorkspaceWindows = useMemo(
    () => windows.filter((w) => !w.minimized && (w.workspace ?? 1) === activeWorkspace),
    [windows, activeWorkspace],
  );

  const installedSoftwareDetails = useMemo(
    () =>
      SOFTWARE_CATALOG.filter((pkg) =>
        state.desktopPrefs.installedPackages.includes(pkg.id),
      ),
    [state.desktopPrefs.installedPackages],
  );

  const liveProcesses = useMemo(() => {
    const appProcs = installedSoftwareDetails.slice(0, 3).map((pkg, i) => ({
      pid: 1024 + i * 37,
      name: pkg.id,
      user: 'learner',
      cpu: `${(0.4 + i * 0.3).toFixed(1)}%`,
      mem: `${Math.round(parseInt(pkg.size, 10) * 0.8)} MB`,
      role: `${pkg.name} (${pkg.origin})`,
    }));
    return [...SIMULATED_PROCESSES, ...appProcs];
  }, [installedSoftwareDetails]);

  const computeTiledStyle = (idx: number, total: number): React.CSSProperties => {
    const padLeft = '106px';
    const gap = 8;
    if (total === 1) {
      return { left: padLeft, top: 10, right: 10, bottom: 10 };
    }
    if (total === 2) {
      return idx === 0
        ? { left: padLeft, top: 10, width: `calc((100% - 116px) / 2 - ${gap / 2}px)`, bottom: 10 }
        : { right: 10, top: 10, width: `calc((100% - 116px) / 2 - ${gap / 2}px)`, bottom: 10 };
    }
    if (total === 3) {
      if (idx === 0) {
        return { left: padLeft, top: 10, width: `calc((100% - 116px) * 0.52)`, bottom: 10 };
      }
      const rightW = `calc((100% - 116px) * 0.48 - ${gap}px)`;
      return idx === 1
        ? { right: 10, top: 10, width: rightW, height: `calc(50% - ${10 + gap / 2}px)` }
        : { right: 10, bottom: 10, width: rightW, height: `calc(50% - ${10 + gap / 2}px)` };
    }
    const cols = 2;
    const rows = Math.ceil(total / cols);
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cellW = `calc((100% - 116px - ${gap}px) / 2)`;
    const cellH = `calc((100% - 20px - ${(rows - 1) * gap}px) / ${rows})`;
    return {
      left: col === 0 ? padLeft : `calc(${padLeft} + ${cellW} + ${gap}px)`,
      top: `calc(10px + ${row} * (${cellH} + ${gap}px))`,
      width: cellW,
      height: cellH,
    };
  };

  const renderTaskbar = () => (
    <div
      ref={launcherRef}
      className={`relative z-30 h-11 px-3 border-y border-[#232B3A] flex items-center justify-between gap-3 ${
        activePreset === 'kde' ? 'bg-[#0A0C10]/85 backdrop-blur-md' : 'bg-[#0A0C10]/95'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setLauncherOpen((o) => !o)}
          aria-expanded={launcherOpen}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          style={{ backgroundColor: accentHex }}
        >
          <AppWindow className="w-3.5 h-3.5" />
          <span>{activePreset === 'gnome' ? 'Activities' : 'Applications'}</span>
        </button>

        {/* Workspace Switcher */}
        <div className="hidden sm:inline-flex items-center rounded border border-[#232B3A] bg-[#11151C] p-0.5 text-[10px] font-mono">
          {([1, 2] as const).map((ws) => (
            <button
              key={ws}
              type="button"
              onClick={() => setActiveWorkspace(ws)}
              className={`px-1.5 py-0.5 rounded transition-colors ${
                activeWorkspace === ws
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              WS{ws}
            </button>
          ))}
        </div>

        {/* Open window tabs */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {windows
            .filter((w) => (w.workspace ?? 1) === activeWorkspace)
            .map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => (w.minimized ? focusWindow(w.id) : toggleMinimize(w.id))}
                className={`px-2.5 py-1 rounded text-xs font-mono truncate max-w-[140px] border transition-colors ${
                  w.minimized
                    ? 'bg-[#11151C] border-[#232B3A] text-[#6B7280]'
                    : 'bg-[#171C26] border-[#354156] text-[#F3F4F6]'
                }`}
              >
                {w.appId}
              </button>
            ))}
        </div>
      </div>

      {/* Centered GNOME Clock */}
      {activePreset === 'gnome' && (
        <span className="hidden md:inline text-xs font-mono text-[#F3F4F6] tabular-nums">
          {clockText}
        </span>
      )}

      {/* System Tray */}
      <div className="flex items-center gap-2.5 text-xs font-mono text-[#9CA3AF] shrink-0">
        {isTiling && (
          <span className="px-1.5 py-0.5 rounded bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#60A5FA] text-[10px]">
            AUTO-TILE
          </span>
        )}
        <button
          type="button"
          onClick={cycleFocusedWindow}
          title="Cycle active window (Alt+Tab)"
          className="hidden sm:inline px-1.5 py-0.5 rounded bg-[#11151C] border border-[#232B3A] hover:border-[#354156] text-[10px] text-[#9CA3AF] hover:text-[#F3F4F6]"
        >
          Alt+Tab
        </button>
        <span className="hidden lg:inline">Wayland Sim</span>
        {activePreset !== 'gnome' && (
          <span className="text-[#F3F4F6] tabular-nums">{clockText}</span>
        )}
      </div>

      {/* Application Launcher Popover */}
      {launcherOpen && (
        <div
          className={`absolute left-3 ${
            taskbarAtTop ? 'top-12' : 'bottom-12'
          } z-40 w-68 rounded-lg border border-[#354156] bg-[#11151C] shadow-2xl p-2 space-y-1`}
        >
          <div className="px-2.5 py-1 text-[11px] font-mono text-[#6B7280]">
            Core System Apps
          </div>
          {[
            { id: 'files', label: 'Files (VFS Browser)', icon: Folder },
            { id: 'terminal', label: 'Terminal (Shared VFS)', icon: TerminalIcon },
            { id: 'editor', label: 'Text Editor', icon: FileText },
            { id: 'monitor', label: 'System Monitor & Info', icon: Activity },
            { id: 'software', label: 'Software Center', icon: Package },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => openApp(app.id as DesktopWindowState['appId'])}
                className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-[#F3F4F6] hover:bg-[#171C26] flex items-center gap-2.5"
              >
                <Icon className="w-4 h-4 text-[#60A5FA]" />
                <span>{app.label}</span>
              </button>
            );
          })}
          {installedSoftwareDetails.length > 0 && (
            <>
              <div className="px-2.5 pt-2 pb-1 text-[11px] font-mono text-[#6B7280] border-t border-[#232B3A]">
                Installed Packages ({installedSoftwareDetails.length})
              </div>
              <div className="grid grid-cols-2 gap-1 px-1 pb-1">
                {installedSoftwareDetails.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() =>
                      openApp(
                        pkg.id === 'vscode' ? 'editor' : 'monitor',
                        pkg.id === 'vscode' ? '/home/learner/projects/hello.sh' : undefined,
                      )
                    }
                    className="text-left px-2 py-1 rounded bg-[#0A0C10] hover:bg-[#171C26] border border-[#232B3A] text-[11px] text-[#9CA3AF] hover:text-[#F3F4F6] truncate"
                  >
                    {pkg.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      {/* Header & Honest Simulation Disclosure */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#6B7280]">
            Goal 02 · Browser Desktop Simulator · Shared In-Memory VFS
          </div>
          <h1 className="font-display font-bold text-3xl text-[#F3F4F6]">
            Experience a Linux desktop safely in your browser
          </h1>
          <p className="text-xs sm:text-sm text-[#9CA3AF]">
            Educational browser simulation (not a real OS or host shell). Files created or edited
            here stay strictly in browser memory and sync live with the Terminal Playground.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/terminal"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-xs font-medium text-[#F3F4F6] whitespace-nowrap"
          >
            <TerminalIcon className="w-3.5 h-3.5 text-[#60A5FA]" />
            Open Dedicated Terminal
          </Link>
          <button
            type="button"
            onClick={() => openApp('editor', '/home/learner/welcome.txt')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-medium text-white whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Open Text Editor
          </button>
        </div>
      </div>

      {/* Quick Desktop Environment Look Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#232B3A] bg-[#11151C] px-3.5 py-2.5">
        <span className="text-xs font-mono text-[#9CA3AF]">Desktop Look Preset:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['cinnamon', 'Cinnamon Classic', 'bottom'],
              ['gnome', 'GNOME Minimal', 'top'],
              ['kde', 'KDE Plasma Glass', 'bottom'],
              ['tiling', 'Tiling / COSMIC', 'top'],
            ] as const
          ).map(([id, label, pos]) => (
            <button
              key={id}
              type="button"
              onClick={() => updateDesktopPrefs({ layoutPreset: id, taskbarPosition: pos })}
              aria-pressed={activePreset === id}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                activePreset === id
                  ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                  : 'bg-[#0A0C10] border-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Frame */}
      <div className="rounded-xl border border-[#354156] overflow-hidden shadow-2xl flex flex-col">
        {taskbarAtTop && renderTaskbar()}

        {/* Desktop Canvas */}
        <div
          ref={workspaceRef}
          className={`relative h-[530px] sm:h-[570px] overflow-hidden select-none ${
            WALLPAPER_STYLES[state.desktopPrefs.wallpaper]
          }`}
          data-testid="desktop-canvas"
        >
          {/* Desktop Shortcut Icons */}
          <div className="absolute top-4 left-4 z-10 grid grid-cols-1 gap-2.5">
            {[
              { id: 'files', label: 'Files', icon: Folder },
              { id: 'terminal', label: 'Terminal', icon: TerminalIcon },
              { id: 'editor', label: 'Text Editor', icon: FileText },
              { id: 'monitor', label: 'Sys Monitor', icon: Activity },
              { id: 'software', label: 'Software', icon: Package },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map((sc) => {
              const Icon = sc.icon;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => openApp(sc.id as DesktopWindowState['appId'])}
                  className="w-20 p-2 rounded-lg bg-[#0A0C10]/65 hover:bg-[#171C26]/90 border border-[#232B3A] flex flex-col items-center gap-1.5 text-center transition-colors"
                >
                  <Icon className="w-5 h-5" style={{ color: accentHex }} />
                  <span className="text-[11px] font-medium text-[#F3F4F6] leading-tight">
                    {sc.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Open Draggable / Tiled Windows */}
          {visibleWorkspaceWindows.map((win, idx) => (
            <section
              key={win.id}
              aria-label={win.title}
              onPointerDown={() => focusWindow(win.id)}
              style={
                win.maximized
                  ? { inset: 8, zIndex: win.zIndex }
                  : isTiling
                    ? { ...computeTiledStyle(idx, visibleWorkspaceWindows.length), zIndex: win.zIndex }
                    : {
                        left: `min(${win.x}px, max(8px, calc(100% - min(${win.width}px, calc(100% - 16px)) - 8px)))`,
                        top: win.y,
                        width: `min(${win.width}px, calc(100% - 16px))`,
                        height: win.height,
                        zIndex: win.zIndex,
                      }
              }
              className={`absolute rounded-lg border bg-[#11151C] shadow-2xl flex flex-col overflow-hidden ${
                isTiling ? 'border-[#3B82F6]/60' : 'border-[#354156]'
              }`}
            >
              {/* Draggable Window Titlebar */}
              <div
                onPointerDown={(e) => {
                  if (win.maximized || isTiling) return;
                  const rect = e.currentTarget.parentElement?.getBoundingClientRect();
                  if (!rect) return;
                  dragRef.current = {
                    id: win.id,
                    offsetX: e.clientX - rect.left,
                    offsetY: e.clientY - rect.top,
                  };
                }}
                className={`h-9 px-3 bg-[#171C26] border-b border-[#232B3A] flex items-center justify-between gap-2 touch-none shrink-0 ${
                  win.maximized || isTiling ? 'cursor-default' : 'cursor-move'
                }`}
              >
                  <span className="text-xs font-mono text-[#F3F4F6] truncate">{win.title}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMinimize(win.id);
                      }}
                      aria-label={`Minimize ${win.title}`}
                      className="p-1 rounded hover:bg-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMaximize(win.id);
                      }}
                      aria-label={`Maximize or restore ${win.title}`}
                      className="p-1 rounded hover:bg-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeWindow(win.id);
                      }}
                      aria-label={`Close ${win.title}`}
                      className="p-1 rounded hover:bg-red-500/20 text-[#9CA3AF] hover:text-red-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Window Content Area */}
                <div className="flex-1 overflow-y-auto p-3.5 select-text text-xs">
                  {/* APP 1: FILES */}
                  {win.appId === 'files' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#232B3A]">
                        <div className="flex flex-wrap items-center gap-1 font-mono">
                          {['/', '/home/learner', '/etc', '/proc'].map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => navigateFilesDir(p)}
                              className={`px-2 py-1 rounded ${
                                filesDir === p
                                  ? 'bg-[#3B82F6] text-white'
                                  : 'bg-[#0A0C10] text-[#9CA3AF] hover:text-[#F3F4F6]'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9CA3AF] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showHidden}
                            onChange={(e) => setShowHidden(e.target.checked)}
                          />
                          Hidden (.dotfiles)
                        </label>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={newFolderName}
                          onChange={(e) => setNewFolderName(e.target.value)}
                          placeholder="New folder name..."
                          aria-label="New folder name"
                          className="flex-1 px-2.5 py-1.5 rounded bg-[#0A0C10] border border-[#232B3A] text-[#F3F4F6]"
                        />
                        <button
                          type="button"
                          onClick={handleCreateFolder}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-[#F3F4F6]"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                          Create
                        </button>
                      </div>

                      <div className="divide-y divide-[#232B3A] border border-[#232B3A] rounded-md bg-[#0A0C10]">
                        {filesDir !== '/' && (
                          <button
                            type="button"
                            onClick={() => navigateFilesDir(normalizePath(filesDir, '..'))}
                            className="w-full text-left px-3 py-2 font-mono text-[#9CA3AF] hover:bg-[#171C26]"
                          >
                            .. (Parent Directory)
                          </button>
                        )}
                        {dirEntries.map((entry) => {
                          const fullPath = normalizePath(filesDir, entry.name);
                          return (
                            <button
                              key={entry.name}
                              type="button"
                              onClick={() => {
                                if (entry.type === 'dir') {
                                  navigateFilesDir(fullPath);
                                } else {
                                  openApp('editor', fullPath);
                                }
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-[#171C26] flex items-center justify-between gap-2"
                            >
                              <span className="flex items-center gap-2 font-mono text-[#F3F4F6]">
                                {entry.type === 'dir' ? (
                                  <Folder className="w-3.5 h-3.5 text-[#60A5FA]" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5 text-[#9CA3AF]" />
                                )}
                                {entry.name}
                              </span>
                              <span className="font-mono text-[11px] text-[#6B7280]">
                                {entry.type === 'dir' ? 'Folder' : 'Edit'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* APP 2: TERMINAL */}
                  {win.appId === 'terminal' && (
                    <div className="h-full flex flex-col justify-between gap-2 font-mono">
                      <div className="flex-1 overflow-y-auto rounded bg-[#0A0C10] border border-[#232B3A] p-3 space-y-2">
                        {termLog.map((item, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <div className="text-[#60A5FA]">
                              learner@sandbox:{item.cwd}$ {item.cmd}
                            </div>
                            {item.out.map((line, j) => (
                              <div
                                key={j}
                                className={`whitespace-pre-wrap ${
                                  item.error ? 'text-[#F59E0B]' : 'text-[#F3F4F6]'
                                }`}
                              >
                                {line}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleDesktopTermSubmit} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={termInput}
                          onChange={(e) => setTermInput(e.target.value)}
                          onKeyDown={handleDesktopTermKeyDown}
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="fastfetch, ls -la, cat /etc/os-release | grep NAME..."
                          aria-label="Desktop terminal command input"
                          className="flex-1 px-2.5 py-1.5 rounded bg-[#0A0C10] border border-[#232B3A] text-[#F3F4F6]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded bg-[#3B82F6] text-white font-sans font-medium"
                        >
                          Run
                        </button>
                      </form>
                    </div>
                  )}

                  {/* APP 3: TEXT EDITOR */}
                  {win.appId === 'editor' && (
                    <div className="h-full flex flex-col gap-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editorPath}
                          onChange={(e) => setEditorPath(e.target.value)}
                          aria-label="Virtual file path to save"
                          className="flex-1 px-2.5 py-1.5 rounded bg-[#0A0C10] border border-[#232B3A] font-mono text-[#F3F4F6]"
                        />
                        <button
                          type="button"
                          onClick={handleSaveEditor}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium whitespace-nowrap"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save File
                        </button>
                      </div>
                      <textarea
                        value={editorDraft}
                        onChange={(e) => setEditorDraft(e.target.value)}
                        aria-label="File content editor"
                        className="flex-1 min-h-[180px] p-3 rounded bg-[#0A0C10] border border-[#232B3A] font-mono text-xs text-[#F3F4F6] resize-none focus:border-[#3B82F6] focus:outline-none"
                      />
                      {editorStatus && (
                        <div className="text-[11px] font-mono text-[#10B981]" role="status">
                          {editorStatus}
                        </div>
                      )}
                    </div>
                  )}

                  {/* APP 4: SYSTEM MONITOR */}
                  {win.appId === 'monitor' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="p-2.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                          <div className="text-[#6B7280] font-mono">Kernel</div>
                          <div className="text-[#F3F4F6] font-mono mt-0.5">6.12.8-unlocked</div>
                        </div>
                        <div className="p-2.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                          <div className="text-[#6B7280] font-mono">CPU Load (Sim)</div>
                          <div className="text-[#60A5FA] font-mono mt-0.5 tabular-nums">{cpuLoad}% · 8 Cores</div>
                        </div>
                        <div className="p-2.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                          <div className="text-[#6B7280] font-mono">RAM Used (Sim)</div>
                          <div className="text-[#10B981] font-mono mt-0.5 tabular-nums">1.2 / 16.0 GiB</div>
                        </div>
                      </div>
                      <table className="w-full text-left font-mono text-[11px] border-collapse">
                        <thead>
                          <tr className="border-b border-[#232B3A] text-[#6B7280]">
                            <th className="py-1.5">PID</th>
                            <th className="py-1.5">Process</th>
                            <th className="py-1.5">CPU</th>
                            <th className="py-1.5">RAM</th>
                            <th className="py-1.5">Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#232B3A]">
                          {liveProcesses.map((p) => (
                            <tr key={p.pid}>
                              <td className="py-1.5 text-[#60A5FA] tabular-nums">{p.pid}</td>
                              <td className="py-1.5 text-[#F3F4F6]">{p.name}</td>
                              <td className="py-1.5 text-[#9CA3AF] tabular-nums">{p.cpu}</td>
                              <td className="py-1.5 text-[#9CA3AF] tabular-nums">{p.mem}</td>
                              <td className="py-1.5 text-[#9CA3AF] font-sans">{p.role}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* APP 5: SOFTWARE CENTER */}
                  {win.appId === 'software' && (
                    <div className="space-y-2.5">
                      <p className="text-[#9CA3AF]">
                        Demonstrates curated repository & Flathub package toggles (saved locally):
                      </p>
                      <div className="divide-y divide-[#232B3A] border border-[#232B3A] rounded-md bg-[#0A0C10]">
                        {SOFTWARE_CATALOG.map((pkg) => {
                          const installed = state.desktopPrefs.installedPackages.includes(pkg.id);
                          return (
                            <div
                              key={pkg.id}
                              className="p-3 flex items-center justify-between gap-3"
                            >
                              <div>
                                <div className="font-medium text-[#F3F4F6]">{pkg.name}</div>
                                <div className="text-[11px] text-[#9CA3AF]">
                                  {pkg.desc} · <span className="font-mono">{pkg.origin} · {pkg.size}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSoftwarePackage(pkg.id)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                                  installed
                                    ? 'bg-[#10B981]/15 border border-[#10B981]/50 text-[#10B981]'
                                    : 'bg-[#3B82F6] text-white'
                                }`}
                              >
                                {installed ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" /> Installed
                                  </>
                                ) : (
                                  'Install'
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* APP 6: SETTINGS */}
                  {win.appId === 'settings' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="font-mono text-[#6B7280]">Wallpaper Theme</div>
                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              ['graphite-grid', 'Graphite CAD Grid'],
                              ['kernel-slate', 'Kernel Slate'],
                              ['alpine-dusk', 'Alpine Dusk'],
                              ['blueprint-navy', 'Blueprint Navy'],
                            ] as const
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => updateDesktopPrefs({ wallpaper: id })}
                              className={`px-3 py-2 rounded border text-left ${
                                state.desktopPrefs.wallpaper === id
                                  ? 'border-[#3B82F6] bg-[#171C26] text-[#F3F4F6]'
                                  : 'border-[#232B3A] bg-[#0A0C10] text-[#9CA3AF]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="font-mono text-[#6B7280]">Accent Color</div>
                        <div className="flex gap-2">
                          {(['blue', 'violet', 'emerald', 'cyan'] as const).map((acc) => (
                            <button
                              key={acc}
                              type="button"
                              onClick={() => updateDesktopPrefs({ accent: acc })}
                              className={`px-3 py-1.5 rounded border capitalize ${
                                state.desktopPrefs.accent === acc
                                  ? 'border-[#F3F4F6] text-[#F3F4F6]'
                                  : 'border-[#232B3A] text-[#9CA3AF]'
                              }`}
                              style={{ backgroundColor: `${ACCENT_CLASSES[acc]}25` }}
                            >
                              {acc}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="font-mono text-[#6B7280]">Desktop Look Preset</div>
                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              ['cinnamon', 'Cinnamon Classic', 'bottom'],
                              ['gnome', 'GNOME Minimal', 'top'],
                              ['kde', 'KDE Plasma Glass', 'bottom'],
                              ['tiling', 'Tiling / COSMIC', 'top'],
                            ] as const
                          ).map(([id, label, panelPos]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() =>
                                updateDesktopPrefs({ layoutPreset: id, taskbarPosition: panelPos })
                              }
                              className={`px-3 py-2 rounded border text-left ${
                                activePreset === id
                                  ? 'border-[#3B82F6] bg-[#171C26] text-[#F3F4F6]'
                                  : 'border-[#232B3A] bg-[#0A0C10] text-[#9CA3AF]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="font-mono text-[#6B7280]">Taskbar Position</div>
                        <div className="flex gap-2">
                          {(['bottom', 'top'] as const).map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => updateDesktopPrefs({ taskbarPosition: pos })}
                              className={`px-3 py-1.5 rounded border capitalize ${
                                state.desktopPrefs.taskbarPosition === pos
                                  ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                                  : 'bg-[#0A0C10] border-[#232B3A] text-[#9CA3AF]'
                              }`}
                            >
                              {pos} Panel
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                {/* Corner Resize Grip */}
                {!win.maximized && !isTiling && (
                  <div
                    role="presentation"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      resizeRef.current = {
                        id: win.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origW: win.width,
                        origH: win.height,
                      };
                    }}
                    className="hidden sm:block absolute bottom-0 right-0 w-4 h-4 cursor-se-resize touch-none"
                    title="Drag to resize window"
                  >
                    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#6B7280] ml-0.5 mt-0.5" fill="none">
                      <path d="M5 14L14 5M9 14L14 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                )}
              </section>
            ))}
        </div>

        {!taskbarAtTop && renderTaskbar()}
      </div>

      {/* Bottom cross-link strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 pb-12 text-xs text-[#9CA3AF]">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-[#60A5FA]" />
          <span>
            Tip: Edit a file in Text Editor and immediately run{' '}
            <code className="text-[#60A5FA]">cat welcome.txt</code> in the Terminal Playground to
            see the shared virtual filesystem in action.
          </span>
        </div>
        <Link to="/distributions" className="text-[#60A5FA] hover:underline font-medium">
          Ready to choose a real distro? Compare all 8 →
        </Link>
      </div>
    </div>
  );
};
