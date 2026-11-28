import type { MigrationPlanState } from '../types';
import { DISTRIBUTIONS } from './distributions';

export interface SoftwareTradeoffItem {
  id: string;
  name: string;
  category: string;
  linuxStatus: 'Native on Linux' | 'Strong Alternative' | 'Blocker / Trade-off';
  alternative: string;
  honestNote: string;
}

export const MIGRATION_SOFTWARE_CATALOG: SoftwareTradeoffItem[] = [
  {
    id: 'browser',
    name: 'Web Browsers (Chrome / Firefox / Brave)',
    category: 'Daily Essentials',
    linuxStatus: 'Native on Linux',
    alternative: 'Native Firefox, Chromium, Chrome, or Brave',
    honestNote: 'Works identically; sync bookmarks and passwords before migrating.',
  },
  {
    id: 'ms-office',
    name: 'Microsoft Office (Word / Excel / PowerPoint)',
    category: 'Productivity',
    linuxStatus: 'Blocker / Trade-off',
    alternative: 'LibreOffice, OnlyOffice, or Microsoft 365 Web',
    honestNote:
      'Standard .docx/.xlsx files work well in OnlyOffice and LibreOffice, but complex Excel VBA macros, Power Query, and strict corporate desktop formatting remain real blockers.',
  },
  {
    id: 'adobe-cc',
    name: 'Adobe Creative Cloud (Photoshop / Premiere / Illustrator)',
    category: 'Creative',
    linuxStatus: 'Blocker / Trade-off',
    alternative: 'DaVinci Resolve (video), Krita, GIMP, Inkscape, Darktable',
    honestNote:
      'No native Linux support and Wine is unreliable. If client workflows mandate Adobe CC files daily, keep a Windows dual-boot or dedicated workstation.',
  },
  {
    id: 'anticheat-games',
    name: 'Competitive Anti-Cheat Games (Valorant, Fortnite, LoL, Destiny 2)',
    category: 'Gaming',
    linuxStatus: 'Blocker / Trade-off',
    alternative: 'Dual-boot Windows or verify alternatives on AreWeAntiCheatYet.com',
    honestNote:
      'Kernel-level anti-cheat actively refuses to run on Linux/Proton. No workaround exists without publisher opt-in.',
  },
  {
    id: 'steam-games',
    name: 'Steam Single-Player & Indie Library',
    category: 'Gaming',
    linuxStatus: 'Strong Alternative',
    alternative: 'Native Steam client + Steam Play Proton',
    honestNote:
      'Most single-player and co-op games work smoothly via Proton. Check specific titles on ProtonDB.com.',
  },
  {
    id: 'dev-tools',
    name: 'VS Code, Git, Docker, Python, Node.js, Rust',
    category: 'Development',
    linuxStatus: 'Native on Linux',
    alternative: 'Native Linux binaries + native Docker / Podman',
    honestNote:
      'Usually faster and cleaner on Linux than Windows/macOS because containers run natively without a VM.',
  },
  {
    id: 'comms',
    name: 'Slack, Discord, Zoom, Signal, Thunderbird',
    category: 'Communication',
    linuxStatus: 'Native on Linux',
    alternative: 'Official Flatpak or native packages',
    honestNote:
      'Full Wayland screen sharing works cleanly via PipeWire on current Discord, Zoom, and browser clients.',
  },
  {
    id: 'video-audio',
    name: 'OBS Studio, Audacity, Blender, VLC, Spotify',
    category: 'Media & 3D',
    linuxStatus: 'Native on Linux',
    alternative: 'Official Linux releases & verified Flathub packages',
    honestNote: 'First-class native support with hardware-accelerated encoding and PipeWire audio routing.',
  },
];

export const BACKUP_CHECKLIST_ITEMS = [
  {
    id: 'backup-321',
    title: 'Follow the 3-2-1 Backup Rule for Personal Files',
    detail:
      'Keep 3 copies of irreplaceable documents/photos across 2 different storage media (e.g., external USB SSD + encrypted cloud backup), with at least 1 offline copy disconnected during OS installation.',
    critical: true,
  },
  {
    id: 'backup-bitlocker',
    title: 'Record Your Windows BitLocker Recovery Key (Critical for Dual Boot)',
    detail:
      'Changing UEFI boot entries or resizing partitions frequently triggers a BitLocker recovery screen on Windows 11 laptops. Save the 48-digit recovery key from account.microsoft.com/devices/recoverykey BEFORE changing anything.',
    critical: true,
  },
  {
    id: 'backup-auth',
    title: 'Export SSH Keys, Password Manager Vaults & 2FA Recovery Codes',
    detail:
      'Back up ~/.ssh keys, GPG keys, password database exports, browser bookmarks, and authenticator recovery codes to encrypted offline storage.',
    critical: true,
  },
  {
    id: 'backup-verify',
    title: 'Verify Your Backup Can Actually Be Read',
    detail:
      'An untested backup is not a backup. Plug the external drive into another device or open sample files to verify integrity before formatting any partition.',
    critical: false,
  },
  {
    id: 'backup-windows-usb',
    title: 'Create a Windows/macOS Recovery Media (Optional Safety Net)',
    detail:
      'Having a spare USB recovery drive guarantees you can return to your previous OS cleanly anytime if a work or hardware requirement changes.',
    critical: false,
  },
];

export interface InstallOptionSpec {
  id: MigrationPlanState['installMethod'];
  title: string;
  riskLevel: 'Zero Disk Risk' | 'Low Risk' | 'Moderate Risk' | 'High Data-Loss Risk Without Backup';
  bestFor: string;
  pros: string[];
  cons: string[];
}

export const INSTALL_OPTIONS: InstallOptionSpec[] = [
  {
    id: 'Live USB',
    title: 'Live USB Session (Try Without Installing)',
    riskLevel: 'Zero Disk Risk',
    bestFor: 'First-time hardware check (Wi-Fi, audio, sleep, display) with zero changes to your drive.',
    pros: [
      'Touches zero partitions on your internal SSD.',
      'Tests real hardware drivers (lspci, lsusb, Wi-Fi, speakers) in 5 minutes.',
    ],
    cons: [
      'Runs slower from USB flash speed and resets changes on reboot.',
      'Not intended for long-term daily work.',
    ],
  },
  {
    id: 'Virtual Machine',
    title: 'Virtual Machine (VirtualBox / VMware / UTM)',
    riskLevel: 'Low Risk',
    bestFor: 'Learning the desktop, package managers, and terminal safely inside your current OS.',
    pros: [
      'Instant snapshots and zero partitioning risk.',
      'Run Linux side-by-side with existing Windows/macOS apps.',
    ],
    cons: [
      'No direct GPU passthrough for gaming and does not test your laptop’s real Wi-Fi/power hardware.',
    ],
  },
  {
    id: 'No-USB Partition Install',
    title: 'No-USB Partition Install (Internal FAT32 Staging Partition — No Flash Drive)',
    riskLevel: 'Moderate Risk',
    bestFor:
      'Installing or dual-booting without a USB stick by shrinking space for a temporary FAT32 installer partition plus a separate Linux root partition.',
    pros: [
      'Requires zero physical USB drive — copies/extracts the ISO onto an internal FAT32 partition at NVMe SSD speed.',
      'Formats ONLY the dedicated target Linux partition (ext4/Btrfs) while keeping your source OS and EFI partition.',
      'Reclaim or delete the temporary 8–12 GB FAT32 installer partition once Linux boots cleanly.',
    ],
    cons: [
      'Must save BitLocker keys and disable Windows Fast Startup before shrinking NTFS.',
      'CRITICAL: Never format the active FAT32 staging partition during live installation; UEFI firmware lacking "Boot From File" needs Grub2Win, EasyUEFI, or existing GRUB.',
    ],
  },
  {
    id: 'Dual Boot',
    title: 'Dual Boot Alongside Windows (Separate Partition or Second SSD)',
    riskLevel: 'Moderate Risk',
    bestFor: 'Keeping Windows available for Adobe CC or anti-cheat games while using Linux daily.',
    pros: [
      'Full bare-metal performance on both operating systems.',
      'Best safety balance when installed onto a dedicated second physical SSD.',
    ],
    cons: [
      'Requires disabling Windows Fast Startup, recording BitLocker keys, and occasionally repairing EFI boot order after major Windows updates.',
    ],
  },
  {
    id: 'Full Clean Install',
    title: 'Full Clean Linux Install (Dedicated Disk)',
    riskLevel: 'High Data-Loss Risk Without Backup',
    bestFor: 'Users with verified backups who have confirmed all hardware and software needs on Live USB.',
    pros: [
      'Simplest partitioning layout, optional LUKS full-disk encryption, and zero Windows update interference.',
    ],
    cons: [
      'Erases the target drive completely — verified offline backups are strictly mandatory first.',
    ],
  },
];

export const READINESS_CHECKLIST_ITEMS = [
  {
    id: 'ready-live-usb',
    label:
      'Verified ISO SHA-256 checksum AND prepared boot media (flashed a Live USB OR formatted an 8–12 GB internal FAT32 staging partition for No-USB boot)',
  },
  {
    id: 'ready-hardware-test',
    label:
      'Booted Live Session (from USB or internal FAT32 partition) and verified Wi-Fi, audio, webcam, brightness, suspend/resume, and external monitors',
  },
  {
    id: 'ready-backups-unplugged',
    label: 'Completed verified backups AND physically unplugged external backup drives before launching the installer',
  },
  {
    id: 'ready-bios-settings',
    label: 'Disabled Windows Fast Startup, checked AHCI (not Intel RST), and saved BitLocker recovery key if dual-booting',
  },
  {
    id: 'ready-blockers-reviewed',
    label: 'Confirmed plan for any Adobe CC, Excel VBA macro, or anti-cheat multiplayer blockers',
  },
];

export const DEFAULT_MIGRATION_STATE: MigrationPlanState = {
  currentStep: 1,
  currentOs: 'Windows 11',
  primaryWorkflow: 'Software Development',
  hardwareFormFactor: 'Laptop',
  gpuVendor: 'AMD Radeon',
  wifiChipset: 'Intel AX / BE',
  selectedSoftware: ['browser', 'dev-tools', 'comms', 'steam-games'],
  targetDistroId: 'fedora',
  backupChecklist: {
    'backup-321': false,
    'backup-bitlocker': false,
    'backup-auth': false,
    'backup-verify': false,
    'backup-windows-usb': false,
  },
  installMethod: 'Live USB',
  readinessChecklist: {
    'ready-live-usb': false,
    'ready-hardware-test': false,
    'ready-backups-unplugged': false,
    'ready-bios-settings': false,
    'ready-blockers-reviewed': false,
  },
};

export function generateMigrationMarkdown(plan: MigrationPlanState): string {
  const distro = DISTRIBUTIONS.find((d) => d.id === plan.targetDistroId) ?? DISTRIBUTIONS[0];
  const selectedApps = MIGRATION_SOFTWARE_CATALOG.filter((item) =>
    plan.selectedSoftware.includes(item.id),
  );
  const blockers = selectedApps.filter((item) => item.linuxStatus === 'Blocker / Trade-off');

  const lines: string[] = [
    '# Linux Unlocked — Personal Migration Plan',
    '',
    '> **Safety Notice:** Partitioning or installing any operating system carries data-loss risk. Verify offline backups and test hardware on a Live USB before modifying internal drives.',
    '',
    '## 1. Profile & Target System',
    `- **Current OS:** ${plan.currentOs}`,
    `- **Primary Workflow:** ${plan.primaryWorkflow}`,
    `- **Hardware:** ${plan.hardwareFormFactor} | GPU: ${plan.gpuVendor} | Wi-Fi: ${plan.wifiChipset}`,
    `- **Target Distribution:** ${distro.name} (${distro.releaseModel})`,
    `- **Chosen Installation Path:** ${plan.installMethod}`,
    '',
    '## 2. Software & Honest Trade-Off Review',
    ...selectedApps.map(
      (app) => `- **${app.name}** [${app.linuxStatus}] -> ${app.alternative}. _${app.honestNote}_`,
    ),
    '',
    blockers.length > 0
      ? `### Blockers Flagged (${blockers.length})\n${blockers
          .map((b) => `- **${b.name}**: ${b.honestNote}`)
          .join('\n')}`
      : '### Blockers Flagged\n- No hard software blockers selected in your current software profile.',
    '',
    '## 3. Backup Checklist',
    ...BACKUP_CHECKLIST_ITEMS.map(
      (item) => `- [${plan.backupChecklist[item.id] ? 'x' : ' '}] **${item.title}** — ${item.detail}`,
    ),
    '',
    '## 4. Pre-Install Readiness Checklist',
    ...READINESS_CHECKLIST_ITEMS.map(
      (item) => `- [${plan.readinessChecklist[item.id] ? 'x' : ' '}] ${item.label}`,
    ),
    '',
    '## 5. Recommended Live Session Verification Commands',
    '```bash',
    'uname -a',
    'lspci -nnk | grep -A3 -E "VGA|3D|Network|Audio"',
    'lsusb',
    'ip -brief addr',
    '```',
  ];

  if (plan.installMethod === 'No-USB Partition Install') {
    lines.push(
      '',
      '## 6. No-USB Disk Partition & Formatting Notes',
      '- Shrink existing storage to carve out an **8–12 GB temporary FAT32** installer partition (`LIVE_ISO`) + separate **50+ GB Linux target** space (`ext4` / `Btrfs`).',
      '- Verify ISO SHA-256 first, then extract ISO files to `LIVE_ISO` (note FAT32 `4 GiB` file ceiling) or add a GRUB loopback menu entry (`Grub2Win` / `/etc/grub.d/40_custom`).',
      '- Boot the FAT32 EFI path (`\\EFI\\BOOT\\BOOTX64.EFI`), install Linux ONLY onto the separate target partition (leaving Windows/source OS and `LIVE_ISO` untouched during install), then reclaim `LIVE_ISO` afterward.',
    );
  }

  return lines.join('\n');
}
