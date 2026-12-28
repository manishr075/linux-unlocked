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
  '/try': {
    title: 'Try Linux in your browser — Linux Unlocked',
    description:
      'Start a Tiny Core Linux virtual machine. Edit a file, try the shell and explore a real Linux desktop in your browser.',
  },
  '/discover': {
    title: 'Discover Linux Architecture & Fundamentals — Linux Unlocked',
    description:
      'Explore 12 Linux lessons with diagrams, short scenarios and working command examples. Switch between beginner, practical and technical explanations.',
  },
  '/learn': {
    title: 'Linux Atlas — Linux Unlocked',
    description:
      'A searchable Linux encyclopedia with a timeline, achievements, technical guides and original sources.',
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
  '/games': {
    title: 'Game compatibility on Linux — Linux Unlocked',
    description: 'Look up community anti-cheat reports by game, compare online modes and save your shortlist before switching to Linux.',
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
    title: 'Sources and documentation — Linux Unlocked',
    description: 'Books, manuals, historical archives, project documentation and community help.',
  },
};

export function useDocumentRouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    let stale = false;
    const apply = (entry: RouteMetaEntry) => {
      if (stale) return;
      document.title = entry.title;
      document.querySelector('meta[name="description"]')?.setAttribute('content', entry.description);
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', entry.description);
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', entry.title);
    };
    if (pathname.startsWith('/learn/')) {
      void import('../data/library').then(({ atlasMeta }) =>
        apply(atlasMeta(pathname.split('/')[2] || 'overview')),
      );
    } else apply(ROUTE_META_MAP[pathname.replace(/\/$/, '') || '/'] ?? DEFAULT_META);
    return () => {
      stale = true;
    };
  }, [pathname]);
}
