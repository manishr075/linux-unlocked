import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export interface RouteMetaEntry {
  title: string;
  description: string;
}

const DEFAULT_META: RouteMetaEntry = {
  title: 'Linux Unlocked — Your computer. Your freedom.',
  description:
    'Understand Linux, explore computer architecture in 3D, experience a safe browser desktop and terminal, compare distributions, verify compatibility, and build a backup-first migration plan.',
};

export const ROUTE_META_MAP: Record<string, RouteMetaEntry> = {
  '/': DEFAULT_META,
  '/discover': {
    title: 'Discover Linux Architecture & Fundamentals — Linux Unlocked',
    description:
      '12 structured learning modules explaining kernels, user space, filesystems, packages, Wayland, and booting at Beginner, Practical, and Technical depth.',
  },
  '/learn': {
    title: 'Linux Atlas Encyclopedia (14 Categories) — Linux Unlocked',
    description:
      'Comprehensive vendor-neutral Linux reference covering kernels, permissions, processes, networking, Flatpak/repos, audio/PipeWire, and recovery.',
  },
  '/experience': {
    title: 'Browser Desktop Simulator (Cinnamon, GNOME, KDE, Tiling) — Linux Unlocked',
    description:
      'Try a safe in-browser Linux desktop simulator with multi-workspace auto-tiling, shared VFS files, terminal, text editor, System Monitor, and Software Center.',
  },
  '/terminal': {
    title: 'Interactive Linux Terminal Playground — Linux Unlocked',
    description:
      'Practice Linux shell commands, pipes, grep, package managers, systemctl, and POSIX file permissions safely in an isolated browser virtual filesystem.',
  },
  '/distributions': {
    title: 'Distribution Explorer & 6-Question Matcher — Linux Unlocked',
    description:
      'Compare 8 major Linux distributions objectively across release models, desktops, hardware support, trade-offs, and a transparent weighted fit quiz.',
  },
  '/compatibility': {
    title: 'Hardware & Software Compatibility + Probe Decoder — Linux Unlocked',
    description:
      'Verify laptop Wi-Fi, GPUs, creative tools, and anti-cheat reality, and decode lspci, lsusb, and Windows Hardware IDs offline.',
  },
  '/migration': {
    title: '8-Step Migration Planner & Live USB Boot Lab — Linux Unlocked',
    description:
      'Plan a zero-regret switch with BitLocker/Fast Startup safeguards, disk layout preview, UEFI Live USB boot simulator, Markdown export, and Deep AI Audit.',
  },
  '/about': {
    title: 'About, Neutrality & Local Data Controls — Linux Unlocked',
    description:
      'Vendor-neutral editorial standards, WCAG 2.2 AA accessibility commitment, live localStorage inspection, JSON export/import, and reset.',
  },
  '/sources': {
    title: 'Primary Upstream Source Registry — Linux Unlocked',
    description:
      'Browse upstream technical sources across kernel.org, GNU, ArchWiki, Debian, Fedora, Ubuntu, freedesktop.org, ProtonDB, and LVFS.',
  },
};

export function useDocumentRouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const entry = ROUTE_META_MAP[pathname] ?? DEFAULT_META;
    document.title = entry.title;
    const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descEl) {
      descEl.content = entry.description;
    }
    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.content = entry.title;
    }
  }, [pathname]);
}

