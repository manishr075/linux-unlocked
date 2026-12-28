import type { SourceReference } from '../types';
import { REFERENCES } from './references.ts';

export const SOURCES: SourceReference[] = [
  {
    id: 'kernel-org',
    name: 'The Linux Kernel Archives & Documentation',
    publisher: 'The Linux Kernel Organization',
    domain: 'Kernel & Core',
    url: 'https://docs.kernel.org/',
    scope:
      'Authoritative upstream documentation for kernel subsystems, driver models, sysfs/procfs, filesystems, and hardware enablement.',
  },
  {
    id: 'tldr-pages',
    name: 'tldr-pages',
    publisher: 'tldr-pages team and contributors',
    domain: 'Kernel & Core',
    url: 'https://github.com/tldr-pages/tldr',
    scope: 'Short, community-written command examples. The terminal reference adapts selected examples for the simulated shell under CC BY 4.0.',
  },
  {
    id: 'gnu-org',
    name: 'GNU Coreutils manual pages',
    publisher: 'Debian Manpages',
    domain: 'Kernel & Core',
    url: 'https://manpages.debian.org/trixie/coreutils/',
    scope:
      'Find the options for everyday commands such as ls, cat, wc, chmod and uname.',
  },
  {
    id: 'arch-wiki',
    name: 'ArchWiki',
    publisher: 'Arch Linux Community',
    domain: 'Distributions',
    url: 'https://wiki.archlinux.org/',
    scope:
      'Broad, continuously updated technical reference covering Linux bootloaders, Wayland, PipeWire, partitioning, and troubleshooting.',
  },
  {
    id: 'debian-org',
    name: 'Debian Documentation & Administrator Handbook',
    publisher: 'The Debian Project',
    domain: 'Distributions',
    url: 'https://www.debian.org/doc/',
    scope:
      'Documentation for APT/dpkg packaging, Debian release lifecycles, Social Contract, and system administration.',
  },
  {
    id: 'fedora-docs',
    name: 'Fedora Documentation',
    publisher: 'The Fedora Project',
    domain: 'Distributions',
    url: 'https://docs.fedoraproject.org/',
    scope:
      'Guides covering Fedora Workstation, DNF, SELinux policies, Btrfs defaults, and upstream desktop technologies.',
  },
  {
    id: 'ubuntu-docs',
    name: 'Ubuntu Official Documentation',
    publisher: 'Canonical Ltd.',
    domain: 'Distributions',
    url: 'https://ubuntu.com/desktop/docs/en/latest/',
    scope:
      'Getting started with Ubuntu Desktop, updates, drivers and administration.',
  },
  {
    id: 'freedesktop',
    name: 'freedesktop.org Specifications',
    publisher: 'freedesktop.org',
    domain: 'Desktop & Packaging',
    url: 'https://www.freedesktop.org/wiki/Specifications/',
    scope:
      'Cross-desktop standards including Wayland, XDG Base Directory Specification, D-Bus, Mesa 3D, and PipeWire.',
  },
  {
    id: 'systemd-io',
    name: 'systemd System and Service Manager',
    publisher: 'systemd Project',
    domain: 'Kernel & Core',
    url: 'https://systemd.io/',
    scope:
      'Official documentation for PID 1 initialization, unit files, journald logging, cgroups v2 integration, and boot orchestration.',
  },
  {
    id: 'flatpak-docs',
    name: 'Flatpak Documentation',
    publisher: 'Flatpak / freedesktop.org',
    domain: 'Desktop & Packaging',
    url: 'https://docs.flatpak.org/',
    scope:
      'Cross-distribution sandboxed desktop application packaging, portals, and Flathub runtime architecture.',
  },
  {
    id: 'protondb',
    name: 'ProtonDB Compatibility Reports',
    publisher: 'ProtonDB Community',
    domain: 'Gaming & Compatibility',
    url: 'https://www.protondb.com/',
    scope:
      'Crowdsourced Linux/Steam Play Proton compatibility database for Windows PC games, including anti-cheat status.',
  },
  {
    id: 'areweanticheatyet',
    name: 'Are We Anti-Cheat Yet?',
    publisher: 'Open Community Tracker',
    domain: 'Gaming & Compatibility',
    url: 'https://areweanticheatyet.com/',
    scope:
      'Community reports about anti-cheat support for multiplayer games. The game checker uses a dated snapshot of this project.',
  },
  {
    id: 'fwupd-lvfs',
    name: 'Linux Vendor Firmware Service (LVFS / fwupd)',
    publisher: 'LVFS / fwupd Project',
    domain: 'Hardware & Firmware',
    url: 'https://fwupd.org/',
    scope:
      'Vendor-supported UEFI/BIOS and peripheral firmware updates delivered natively on Linux.',
  },
  {
    id: 'linux-hardware',
    name: 'Linux Hardware Database',
    publisher: 'Linux-Hardware.org',
    domain: 'Hardware & Firmware',
    url: 'https://linux-hardware.org/',
    scope:
      'Community hardware probe database mapping PCI/USB vendor IDs to kernel driver support status.',
  },
  {
    id: 'openprinting',
    name: 'OpenPrinting & CUPS Database',
    publisher: 'Linux Foundation OpenPrinting',
    domain: 'Hardware & Firmware',
    url: 'https://www.openprinting.org/',
    scope:
      'Driverless IPP Everywhere / AirPrint and CUPS printer compatibility directory for Linux.',
  },
  {
    id: 'top500',
    name: 'TOP500 Supercomputer Operating System Share',
    publisher: 'TOP500.org',
    domain: 'Ecosystem & Standards',
    url: 'https://www.top500.org/statistics/list/',
    scope:
      'Biannual census of the world’s 500 fastest supercomputers, documenting Linux adoption in high-performance computing.',
  },
  {
    id: 'opensource-org',
    name: 'The Open Source Definition & Licenses',
    publisher: 'Open Source Initiative (OSI)',
    domain: 'Ecosystem & Standards',
    url: 'https://opensource.org/osd',
    scope:
      'Formal definition of open-source software licensing (GPL, MIT, Apache 2.0, BSD) and governance standards.',
  },
  ...REFERENCES,
];

export const SOURCE_BY_ID: Record<string, SourceReference> = Object.fromEntries(
  SOURCES.map((s) => [s.id, s]),
);
