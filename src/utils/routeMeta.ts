import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export interface RouteMetaEntry {
  title: string;
  description: string;
}

const DEFAULT_META: RouteMetaEntry = {
  title: 'Linux Unlocked — Learn Linux by doing',
  description:
    'Run a real Linux desktop in your browser. Check your apps, try commands and compare distributions before changing your computer.',
};

export const ROUTE_META_MAP: Record<string, RouteMetaEntry> = {
  '/': DEFAULT_META,
  '/try': {title: 'Try Linux in your browser — Linux Unlocked', description: 'Start a Tiny Core Linux virtual machine. Edit a file, try the shell and explore a real Linux desktop in your browser.'},
  '/discover': {
    title: 'Discover Linux Architecture & Fundamentals — Linux Unlocked',
    description:
      'Explore 12 Linux lessons with diagrams, short scenarios and working command examples. Switch between beginner, practical and technical explanations.',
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
      'Compare Linux distributions across release models, desktops, hardware support, trade-offs, and a transparent weighted fit quiz.',
  },
  '/compatibility': {
    title: 'Hardware & Software Compatibility + Probe Decoder — Linux Unlocked',
    description:
      'Verify laptop Wi-Fi, GPUs, creative tools, and anti-cheat reality, and decode lspci, lsusb, and Windows Hardware IDs offline.',
  },
  '/migration': {
    title: '8-Step Migration Planner & Live USB Boot Lab — Linux Unlocked',
    description:
      'Plan a backup, review your apps, practise booting a live USB and export a personal checklist.',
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
    const entry = ROUTE_META_MAP[pathname.replace(/\/$/, '') || '/'] ?? DEFAULT_META;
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

