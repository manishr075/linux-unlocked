import React, { useState } from 'react';
import { m } from 'motion/react';
import { Zap } from 'lucide-react';
import type { DiscoverModule, ExplanationDepth } from '../types';
import { postJsonOrSse } from '../utils/aiStream';
import { SafeMarkdown } from './SafeMarkdown';

export const DepthSwitcher: React.FC<{
  value: ExplanationDepth;
  onChange: (depth: ExplanationDepth) => void;
}> = ({ value, onChange }) => {
  const levels: Array<{ id: ExplanationDepth; label: string }> = [
    { id: 'beginner', label: 'Beginner' },
    { id: 'practical', label: 'Practical' },
    { id: 'technical', label: 'Technical' },
  ];

  return (
    <div
      role="group"
      aria-label="Explanation depth level"
      className="inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-lg bg-[#09090B] border border-[#27272A]"
    >
      {levels.map((lvl) => {
        const active = value === lvl.id;
        return (
          <button
            key={lvl.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(lvl.id)}
            className={`relative flex-1 px-1 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              active ? 'text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            {active && (
              <m.span
                layoutId="depth-switcher-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`absolute inset-0 rounded-md ${
                  lvl.id === 'technical' ? 'bg-[#7943cf]' : 'bg-kernel'
                }`}
              />
            )}
            <span className="relative z-10">{lvl.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export const QuickAiExplainButton: React.FC<{
  topic: string;
  depth?: ExplanationDepth;
  label?: string;
}> = ({ topic, depth = 'practical', label = 'Quick AI Summary' }) => {
  const targetKey = `${topic}::${depth}`;
  const [explainState, setExplainState] = useState<{
    key: string;
    loading: boolean;
    answer: string | null;
    model: string | null;
    error: string | null;
  }>({ key: targetKey, loading: false, answer: null, model: null, error: null });

  const isCurrent = explainState.key === targetKey;
  const loading = isCurrent && explainState.loading;
  const answer = isCurrent ? explainState.answer : null;
  const modelLabel = isCurrent ? explainState.model : null;
  const error = isCurrent ? explainState.error : null;

  const handleExplain = async () => {
    const reqKey = targetKey;
    setExplainState({ key: reqKey, loading: true, answer: null, model: null, error: null });
    try {
      const { text, model } = await postJsonOrSse(
        '/api/ai/explain',
        { topic, depth },
        {
          onDelta: (accumulated, meta) => {
            setExplainState({
              key: reqKey,
              loading: false,
              answer: accumulated,
              model: meta?.model ?? null,
              error: null,
            });
          },
        },
      );
      setExplainState({
        key: reqKey,
        loading: false,
        answer: text,
        model: model ?? null,
        error: null,
      });
    } catch (err) {
      setExplainState({
        key: reqKey,
        loading: false,
        answer: null,
        model: null,
        error: err instanceof Error ? err.message : 'Unable to reach quick explainer.',
      });
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => void handleExplain()}
        disabled={loading}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] hover:border-[#60A5FA]/60 text-[#FAFAFA] transition-colors whitespace-nowrap"
      >
        <Zap className="w-3.5 h-3.5 text-[#60A5FA]" />
        {loading ? 'Explaining...' : label}
      </button>
      {answer && (
        <div className="p-3.5 rounded-lg bg-[#09090B] border border-[#3F3F46] text-xs text-[#FAFAFA] leading-relaxed">
          <div className="font-mono text-[10px] text-[#60A5FA] mb-1.5">
            {modelLabel
              ? modelLabel.includes('Offline')
                ? `${modelLabel} · Local Reference`
                : `Fast Explainer · ${modelLabel}`
              : 'Fast Explainer · gemini-3.1-flash-lite'}
          </div>
          <SafeMarkdown content={answer} />
        </div>
      )}
      {error && (
        <div
          role="status"
          className="p-3 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-xs text-[#F59E0B]"
        >
          {error}
        </div>
      )}
    </div>
  );
};

export const DistroEmblem: React.FC<{ id: string; size?: number }> = ({ id, size = 36 }) => {
  switch (id) {
    case 'ubuntu':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#F97316" strokeWidth="1.25" />
          <circle cx="18" cy="18" r="8" stroke="#F97316" strokeWidth="2.4" />
          <circle cx="18" cy="8.5" r="2.5" fill="#F97316" />
          <circle cx="10" cy="23" r="2.5" fill="#F97316" />
          <circle cx="26" cy="23" r="2.5" fill="#F97316" />
        </svg>
      );
    case 'fedora':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#3B82F6" strokeWidth="1.25" />
          <path
            d="M21 10.5C18.5 10.5 17 12.2 17 15V22C17 24.5 15.2 26 13 26C11.2 26 10 24.8 10 23.2C10 21.5 11.4 20.5 13.5 20.5H23"
            stroke="#60A5FA"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="23" cy="13" r="2.5" stroke="#3B82F6" strokeWidth="2" />
        </svg>
      );
    case 'linux-mint':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#10B981" strokeWidth="1.25" />
          <path
            d="M9 11V22C9 24.8 11.2 27 14 27H25V16C25 13.2 22.8 11 20 11H9Z"
            stroke="#10B981"
            strokeWidth="2"
          />
          <path d="M14 22V16M14 18C14 16.5 15.5 16 17 16C18.5 16 19.5 17 19.5 18.5V22" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'debian':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#EC4899" strokeWidth="1.25" />
          <path
            d="M22 25C16 26.5 11 22.5 11 17C11 12 15 9 19.5 9.5C23.5 10 26 13 25.5 16.8C25 20 22 21.8 19 21.2C16.5 20.7 15.3 18.5 16.2 16.3C17 14.5 19.2 14.2 20.5 15.5"
            stroke="#F472B6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'arch-linux':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#8B5CF6" strokeWidth="1.25" />
          <path d="M18 8L27 27L21.5 24.5C20.5 22 19.5 21 18 21C16.5 21 15.5 22 14.5 24.5L9 27L18 8Z" stroke="#A78BFA" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'opensuse':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#22C55E" strokeWidth="1.25" />
          <path d="M10 21C12 14 20 11 26 14.5C23.5 18 20 20 15 20.5" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="21" cy="15.5" r="1.8" fill="#4ADE80" />
          <path d="M11 24H25" stroke="#22C55E" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'pop-os':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#06B6D4" strokeWidth="1.25" />
          <circle cx="15" cy="16" r="5" stroke="#06B6D4" strokeWidth="2.2" />
          <line x1="23.5" y1="11" x2="23.5" y2="20" stroke="#22D3EE" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="23.5" cy="24" r="1.6" fill="#22D3EE" />
        </svg>
      );
    case 'bazzite':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#A855F7" strokeWidth="1.25" />
          <path d="M12 12L24 18L12 24V12Z" stroke="#C084FC" strokeWidth="2.1" strokeLinejoin="round" />
          <circle cx="24.5" cy="12" r="2" fill="#34D399" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect width="36" height="36" rx="8" fill="#18181B" stroke="#60A5FA" strokeWidth="1.25" />
          <path d="M10 12H26L11 24H26" stroke="#60A5FA" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const DiscoverDiagram: React.FC<{ type: DiscoverModule['diagramType'] }> = ({ type }) => {
  const diagramMap: Record<
    DiscoverModule['diagramType'],
    { caption: string; nodes: Array<{ label: string; sub: string; accent: string }> }
  > = {
    'kernel-vs-distro': {
      caption: 'Architectural distinction: Linux Kernel core vs Complete Distribution',
      nodes: [
        { label: 'Desktop & User Apps', sub: 'GNOME / KDE · Firefox · VS Code', accent: '#A78BFA' },
        { label: 'System Services & Packages', sub: 'systemd · Wayland · APT / DNF / Flatpak', accent: '#60A5FA' },
        { label: 'Linux Kernel Core', sub: 'Scheduler · Memory · VFS · Drivers', accent: '#3B82F6' },
        { label: 'Physical Hardware', sub: 'CPU · DDR5 RAM · NVMe · GPU · NIC', accent: '#94A3B8' },
      ],
    },
    'os-layers': {
      caption: 'Four core resource arbitration roles of any modern OS',
      nodes: [
        { label: 'Process Scheduler', sub: 'Time-slices CPU cores fairly', accent: '#60A5FA' },
        { label: 'Virtual Memory Manager', sub: 'Isolates RAM per process via MMU', accent: '#A78BFA' },
        { label: 'Virtual File System', sub: 'Maps files & permissions to blocks', accent: '#10B981' },
        { label: 'Device I/O & Interrupts', sub: 'Abstracts NVMe, USB, Wi-Fi & GPU', accent: '#F59E0B' },
      ],
    },
    'kernel-rings': {
      caption: 'Hardware privilege separation (Ring 3 User Space vs Ring 0 Kernel Space)',
      nodes: [
        { label: 'Ring 3 — User Applications', sub: 'Unprivileged · isolated virtual memory', accent: '#A78BFA' },
        { label: 'System Call Boundary', sub: 'openat() · read() · clone() · socket()', accent: '#60A5FA' },
        { label: 'Ring 0 — Linux Kernel', sub: 'Direct hardware, page tables & IRQs', accent: '#3B82F6' },
      ],
    },
    'os-comparison': {
      caption: 'Platform trade-off dimensions across desktop operating systems',
      nodes: [
        { label: 'Linux Distributions', sub: 'Open source · native containers · modular UI', accent: '#3B82F6' },
        { label: 'Windows', sub: 'Broadest legacy Adobe/anti-cheat compatibility', accent: '#94A3B8' },
        { label: 'macOS', sub: 'Tight Apple Silicon integration · POSIX shell', accent: '#A78BFA' },
      ],
    },
    'distro-lineage': {
      caption: 'Three primary upstream families behind mainstream Linux distributions',
      nodes: [
        { label: 'Debian Lineage (.deb / APT)', sub: 'Debian -> Ubuntu -> Linux Mint / Pop!_OS / Zorin', accent: '#10B981' },
        { label: 'Fedora / RPM Lineage (.rpm)', sub: 'Fedora Workstation · openSUSE (Zypper)', accent: '#3B82F6' },
        { label: 'Independent Rolling Lineage', sub: 'Arch Linux (Pacman) · custom user-built stacks', accent: '#8B5CF6' },
      ],
    },
    'desktop-stack': {
      caption: 'Modern Linux graphical and multimedia stack',
      nodes: [
        { label: 'Desktop Shell & Toolkits', sub: 'GNOME (GTK4) · KDE Plasma (Qt6) · Cinnamon · XFCE', accent: '#A78BFA' },
        { label: 'Wayland Compositor & PipeWire', sub: 'Tear-free frames · XDG Portals · low-latency audio', accent: '#60A5FA' },
        { label: 'Mesa Vulkan/OpenGL + DRM/KMS', sub: 'Hardware GPU acceleration & display scanout', accent: '#3B82F6' },
      ],
    },
    'fhs-tree': {
      caption: 'Unified Filesystem Hierarchy Standard rooted at /',
      nodes: [
        { label: '/home/<user>', sub: 'Personal files, Documents, .bashrc dotfiles', accent: '#10B981' },
        { label: '/etc & /var', sub: 'Plain-text host configs (/etc) & logs (/var/log)', accent: '#60A5FA' },
        { label: '/usr & /boot', sub: 'Installed binaries, libraries & signed kernels', accent: '#A78BFA' },
        { label: '/proc & /sys & /dev', sub: 'Virtual live kernel telemetry & hardware nodes', accent: '#F59E0B' },
      ],
    },
    'package-flow': {
      caption: 'Cryptographically signed package verification flow',
      nodes: [
        { label: 'Upstream Source & Distro Repo', sub: 'Signed GPG metadata & SHA-256 checksums', accent: '#3B82F6' },
        { label: 'APT / DNF / Pacman / Flatpak', sub: 'Resolves dependency graph & verifies signatures', accent: '#10B981' },
        { label: 'Unified Atomic Update', sub: 'Patches OS, kernel drivers & desktop apps together', accent: '#A78BFA' },
      ],
    },
    'foss-model': {
      caption: 'Open-source governance & license ecosystem',
      nodes: [
        { label: 'Copyleft (GPLv2 / GPLv3)', sub: 'Linux kernel & GNU — reciprocal source sharing', accent: '#3B82F6' },
        { label: 'Permissive (MIT / Apache / BSD)', sub: 'Mesa, Wayland, LLVM — broad commercial reuse', accent: '#10B981' },
        { label: 'Open Standards', sub: 'POSIX · XDG · OCI · Vulkan — zero lock-in', accent: '#A78BFA' },
      ],
    },
    'cloud-containers': {
      caption: 'Native Linux container isolation on a shared host kernel',
      nodes: [
        { label: 'Isolated App Containers', sub: 'App A + App B with private PID/NET/MNT views', accent: '#A78BFA' },
        { label: 'Namespaces + cgroups v2 + OverlayFS', sub: 'Kernel isolation, CPU/RAM quotas & CoW layers', accent: '#60A5FA' },
        { label: 'Shared Host Linux Kernel', sub: 'Millisecond startup · zero guest VM overhead', accent: '#3B82F6' },
      ],
    },
    'embedded-stack': {
      caption: 'Staged embedded Linux boot sequence (ARM64 / RISC-V)',
      nodes: [
        { label: 'BootROM -> U-Boot', sub: 'Initializes DDR memory & loads Device Tree (.dtb)', accent: '#F59E0B' },
        { label: 'Tailored Linux Kernel', sub: 'Minimal drivers + optional PREEMPT_RT', accent: '#3B82F6' },
        { label: 'BusyBox / Read-Only A/B Rootfs', sub: 'Resilient atomic firmware updates & watchdogs', accent: '#10B981' },
      ],
    },
    'dev-toolchain': {
      caption: 'Local-to-production parity for software engineering',
      nodes: [
        { label: 'Editor + POSIX Shell Pipes', sub: 'VS Code / Neovim · Git · ripgrep · Bash/Zsh', accent: '#A78BFA' },
        { label: 'Native Containers & Toolbx', sub: 'Docker / Rootless Podman without hypervisor tax', accent: '#60A5FA' },
        { label: 'Kernel Observability', sub: 'strace · perf · eBPF · identical to cloud servers', accent: '#3B82F6' },
      ],
    },
  };

  const spec = diagramMap[type];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const clampedIdx = Math.min(selectedIdx, spec.nodes.length - 1);
  const activeNode = spec.nodes[clampedIdx];

  return (
    <figure className="rounded-lg border border-[#27272A] bg-[#09090B] p-4 sm:p-5 space-y-3" data-testid="discover-diagram">
      <div className="space-y-2.5" role="listbox" aria-label="Interactive architecture diagram layers">
        {spec.nodes.map((node, idx) => {
          const active = idx === clampedIdx;
          return (
            <m.button
              key={node.label}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => setSelectedIdx(idx)}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.05 }}
              className="w-full text-left flex items-stretch gap-3 group"
            >
              <div className="flex flex-col items-center w-6 shrink-0 pt-2">
                <span
                  className={`w-2.5 h-2.5 rounded-sm shrink-0 transition-transform duration-200 ${
                    active ? 'scale-125 ring-2 ring-[#FAFAFA]/40' : 'group-hover:scale-125'
                  }`}
                  style={{ backgroundColor: node.accent }}
                  aria-hidden="true"
                />
                {idx < spec.nodes.length - 1 && (
                  <span className="w-px flex-1 bg-[#27272A] mt-1.5" aria-hidden="true" />
                )}
              </div>
              <div
                className={`flex-1 rounded-md border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 transition-colors ${
                  active
                    ? 'border-kernel bg-[#18181B]'
                    : 'border-[#27272A] group-hover:border-[#3F3F46] bg-[#101012]'
                }`}
              >
                <span className="text-sm font-medium text-[#FAFAFA]">{node.label}</span>
                <span className="text-xs font-mono text-[#A1A1AA]">{node.sub}</span>
              </div>
            </m.button>
          );
        })}
      </div>

      {activeNode && (
        <div
          data-testid="discover-diagram-detail"
          className="rounded-md border border-[#27272A] bg-[#101012] px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div>
            <span className="font-mono text-[#60A5FA] mr-2">
              Layer {clampedIdx + 1}/{spec.nodes.length}:
            </span>
            <span className="text-[#FAFAFA] font-medium">{activeNode.label}</span>
          </div>
          <code className="font-mono text-[11px] text-[#34D399]">{activeNode.sub}</code>
        </div>
      )}

      <figcaption className="text-xs font-mono text-[#8F8F99]">
        {spec.caption} · Click any tier above to inspect
      </figcaption>
    </figure>
  );
};
