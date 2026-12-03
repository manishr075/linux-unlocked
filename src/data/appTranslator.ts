export type TranslatorVerdict = 'Native Linux App' | 'Open Alternative' | 'Blocker / Dual-Boot Recommended';

export interface WindowsToLinuxEntry {
  id: string;
  legacyApp: string;
  category: 'Daily & Utilities' | 'System Tools' | 'Productivity & Dev' | 'Creative & Gaming';
  verdict: TranslatorVerdict;
  linuxEquivalent: string;
  installOrCommand: string;
  runnableInSandbox?: string;
  note: string;
}

export const WINDOWS_TO_LINUX_TRANSLATOR: WindowsToLinuxEntry[] = [
  {
    id: 'task-manager',
    legacyApp: 'Windows Task Manager / Activity Monitor',
    category: 'System Tools',
    verdict: 'Native Linux App',
    linuxEquivalent: 'GNOME System Monitor / KDE Plasma Monitor / btop / ps',
    installOrCommand: 'ps aux --sort=-%cpu | head -n 8',
    runnableInSandbox: 'ps',
    note: 'Instant visibility into per-process CPU, RAM, disk I/O, and page cache without proprietary background bloat.',
  },
  {
    id: 'device-manager',
    legacyApp: 'Device Manager (devmgmt.msc)',
    category: 'System Tools',
    verdict: 'Native Linux App',
    linuxEquivalent: 'lspci -nnk (PCI/GPU/Wi-Fi) + lsusb (Peripherals)',
    installOrCommand: 'lspci -nnk && lsusb',
    runnableInSandbox: 'lspci -nnk',
    note: 'Prints exact [vendor:device] hardware IDs and bound kernel drivers directly—no hunting mystery OEM EXE installers.',
  },
  {
    id: 'disk-mgmt',
    legacyApp: 'Disk Management (diskmgmt.msc)',
    category: 'System Tools',
    verdict: 'Native Linux App',
    linuxEquivalent: 'GParted / GNOME Disks / KDE Partition Manager / lsblk',
    installOrCommand: 'lsblk -f',
    runnableInSandbox: 'lsblk',
    note: 'Inspect GPT partitions, EFI ESP, FAT32 staging slices, ext4/Btrfs targets, and NTFS UUIDs clearly.',
  },
  {
    id: 'notepad-plus',
    legacyApp: 'Notepad++ / Sublime Text',
    category: 'Daily & Utilities',
    verdict: 'Native Linux App',
    linuxEquivalent: 'Kate / GNOME Text Editor / Geany / VS Code / Neovim',
    installOrCommand: 'apt install -y kate && code --version',
    runnableInSandbox: 'apt search vscode',
    note: 'Multi-cursor editing, regex replace, syntax highlighting, and clean Unix line endings out of the box.',
  },
  {
    id: 'winrar',
    legacyApp: '7-Zip / WinRAR',
    category: 'Daily & Utilities',
    verdict: 'Open Alternative',
    linuxEquivalent: 'File Roller / Ark / p7zip (tar, zstd, 7z built-in)',
    installOrCommand: 'tar -xvf archive.tar.zst',
    note: 'Archives extract cleanly right from your file manager context menu with zero license nagging dialogs.',
  },
  {
    id: 'obs-discord-dev',
    legacyApp: 'Docker Desktop / WSL2 / VS Code / OBS / Discord',
    category: 'Productivity & Dev',
    verdict: 'Native Linux App',
    linuxEquivalent: 'Native Docker Engine / Podman / Flatpak OBS & Discord',
    installOrCommand: 'flatpak install flathub com.obsproject.Studio',
    runnableInSandbox: 'apt search obs',
    note: 'Containers and builds run directly on the Linux kernel with zero Hyper-V / WSL2 VM overhead.',
  },
  {
    id: 'ms-office',
    legacyApp: 'Microsoft Word, Excel & PowerPoint',
    category: 'Productivity & Dev',
    verdict: 'Blocker / Dual-Boot Recommended',
    linuxEquivalent: 'OnlyOffice / LibreOffice / Microsoft 365 Web',
    installOrCommand: 'flatpak install flathub org.onlyoffice.desktopeditors',
    runnableInSandbox: 'apt list --installed',
    note: 'Standard .docx/.xlsx files work cleanly in OnlyOffice; heavy Excel VBA macros and strict enterprise templates remain a blocker.',
  },
  {
    id: 'adobe-cc',
    legacyApp: 'Adobe Photoshop & Premiere Pro',
    category: 'Creative & Gaming',
    verdict: 'Blocker / Dual-Boot Recommended',
    linuxEquivalent: 'Krita, GIMP, Darktable, Inkscape, DaVinci Resolve (Linux)',
    installOrCommand: 'flatpak install flathub org.kde.krita',
    note: 'No native Adobe Creative Cloud builds exist and Wine is unreliable. Test replacements or keep Windows dual-boot if Adobe files are mandatory.',
  },
  {
    id: 'steam-gaming',
    legacyApp: 'Steam Single-Player & Indie PC Games',
    category: 'Creative & Gaming',
    verdict: 'Open Alternative',
    linuxEquivalent: 'Native Steam Client + Proton + MangoHud',
    installOrCommand: 'Verify title score at protondb.com',
    note: 'Most single-player and co-op Steam titles run smoothly via Valve Proton with Vulkan shaders.',
  },
  {
    id: 'anticheat',
    legacyApp: 'Valorant, Fortnite, Destiny 2, LoL Vanguard',
    category: 'Creative & Gaming',
    verdict: 'Blocker / Dual-Boot Recommended',
    linuxEquivalent: 'Windows Dual-Boot Partition (Check AreWeAntiCheatYet.com)',
    installOrCommand: 'See Migration Planner Dual-Boot / No-USB Guide',
    note: 'Kernel-level Windows anti-cheat drivers refuse Linux/Proton sessions. Keep a clean Windows partition if required.',
  },
];

export function filterTranslatorEntries(
  query: string,
  category: WindowsToLinuxEntry['category'] | 'All' = 'All',
): WindowsToLinuxEntry[] {
  const clean = query.trim().toLowerCase();
  return WINDOWS_TO_LINUX_TRANSLATOR.filter((entry) => {
    if (category !== 'All' && entry.category !== category) return false;
    if (!clean) return true;
    return (
      entry.legacyApp.toLowerCase().includes(clean) ||
      entry.linuxEquivalent.toLowerCase().includes(clean) ||
      entry.note.toLowerCase().includes(clean)
    );
  });
}

