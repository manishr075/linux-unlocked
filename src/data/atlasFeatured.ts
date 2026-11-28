import type { AtlasCategory } from '../types';

export interface AtlasFeaturedPreview {
  id: string;
  title: string;
  category: AtlasCategory;
  readMinutes: number;
  summary: string;
}

export const ATLAS_FEATURED_PREVIEWS: AtlasFeaturedPreview[] = [
  {
    id: 'atlas-fundamentals-unix-philosophy',
    title: 'Modular Design & The Everything-is-a-File Model',
    category: 'Fundamentals',
    readMinutes: 5,
    summary:
      'Why Linux treats disks, hardware devices, kernel telemetry, and regular documents through one consistent file-oriented interface.',
  },
  {
    id: 'atlas-os-arch-boot-sequence',
    title: 'How a Linux System Boots: UEFI to Desktop',
    category: 'OS Architecture',
    readMinutes: 6,
    summary:
      'Trace the exact handoff from motherboard firmware to bootloader, Linux kernel, initramfs, systemd (PID 1), and your graphical session.',
  },
  {
    id: 'atlas-kernel-subsystems',
    title: 'Kernel Subsystems, System Calls & Ring 0 Isolation',
    category: 'Kernel',
    readMinutes: 7,
    summary:
      'Inside the privileged boundary that arbitrates CPU scheduling, virtual memory, storage drivers, and hardware interrupts.',
  },
  {
    id: 'atlas-filesystem-fhs',
    title: 'The Filesystem Hierarchy Standard (FHS) Explained',
    category: 'Filesystem',
    readMinutes: 5,
    summary:
      'A clear map of /, /home, /etc, /usr, /var, /proc, /sys, and /dev so you always know where files belong.',
  },
];

