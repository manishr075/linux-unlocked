import type { CompatibilityCategory, CompatibilityEntry, CompatibilityStatus } from '../types';

export const COMPATIBILITY_CATEGORIES: CompatibilityCategory[] = [
  'Laptops',
  'Desktop PCs',
  'Graphics cards',
  'Wi-Fi adapters',
  'Bluetooth',
  'Audio',
  'Printers',
  'Storage',
  'Peripherals',
  'Essential applications',
];

export const COMPATIBILITY_STATUSES: CompatibilityStatus[] = [
  'Verified compatible',
  'Reported compatible',
  'Known issues',
  'Unknown / insufficient evidence',
];

export const COMPATIBILITY_ENTRIES: CompatibilityEntry[] = [
  // Laptops
  {
    id: 'comp-laptop-thinkpad',
    name: 'Lenovo ThinkPad T14 / X1 Carbon Series (Intel & AMD)',
    category: 'Laptops',
    status: 'Verified compatible',
    notes:
      'Officially Linux-certified across multiple generations with UEFI firmware updates delivered natively through LVFS / fwupd.',
    verifiedDate: '2026-02-14',
    sourceLabel: 'LVFS / fwupd Certified Devices',
    sourceUrl: 'https://fwupd.org/',
  },
  {
    id: 'comp-laptop-framework',
    name: 'Framework Laptop 13 & 16 (AMD Ryzen / Intel Core)',
    category: 'Laptops',
    status: 'Verified compatible',
    notes:
      'Officially supports Fedora Workstation and Ubuntu LTS with mainline kernel upstreaming, fingerprint support, and LVFS firmware.',
    verifiedDate: '2026-03-01',
    sourceLabel: 'Linux Vendor Firmware Service',
    sourceUrl: 'https://fwupd.org/',
  },
  {
    id: 'comp-laptop-dell-xps',
    name: 'Dell XPS 13 / Latitude Developer Edition',
    category: 'Laptops',
    status: 'Reported compatible',
    notes:
      'Strong overall Linux compatibility; newer MIPI IPU6 webcams on select 13th/14th-gen Intel models require recent kernel 6.10+ and libcamera.',
    workaround: 'Test webcam & suspend/resume on a Live USB of Fedora or Ubuntu 24.04+ before installing.',
    verifiedDate: '2026-01-20',
    sourceLabel: 'Linux Hardware Database',
    sourceUrl: 'https://linux-hardware.org/',
  },
  {
    id: 'comp-laptop-snapdragon-x',
    name: 'Qualcomm Snapdragon X Elite ARM Windows Laptops',
    category: 'Laptops',
    status: 'Known issues',
    notes:
      'Upstream kernel enablement is actively progressing, but camera ISP, audio DSP, hardware video decode, and power management vary widely by OEM model.',
    workaround: 'Check model-specific kernel Devicetree support before relying on ARM Copilot+ laptops as daily Linux machines.',
    verifiedDate: '2026-03-10',
    sourceLabel: 'Linux Kernel Documentation (ARM64)',
    sourceUrl: 'https://docs.kernel.org/',
  },
  // Desktop PCs
  {
    id: 'comp-desktop-am5',
    name: 'Standard ATX / Micro-ATX AMD AM4 & AM5 Desktop Motherboards',
    category: 'Desktop PCs',
    status: 'Verified compatible',
    notes:
      'PCIe, SATA, NVMe, USB, and UEFI boot work reliably with in-tree drivers. Motherboards with Intel/Realtek 2.5GbE LAN work out of the box on kernel 6.6+.',
    verifiedDate: '2026-02-10',
    sourceLabel: 'Linux Hardware Database',
    sourceUrl: 'https://linux-hardware.org/',
  },
  {
    id: 'comp-desktop-rgb-hubs',
    name: 'Proprietary Windows-Only Motherboard RGB & Fan Control Suites',
    category: 'Desktop PCs',
    status: 'Known issues',
    notes:
      'Vendor suites (Armoury Crate, iCUE, NZXT CAM) do not offer native Linux builds; fan curves should be configured in UEFI BIOS or via CoolerControl/OpenRGB.',
    workaround: 'Configure primary fan curves directly in UEFI firmware and use OpenRGB where chipsets are supported.',
    verifiedDate: '2026-01-28',
    sourceLabel: 'ArchWiki Hardware Sensors',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  // Graphics cards
  {
    id: 'comp-gpu-amd',
    name: 'AMD Radeon RX 6000 / 7000 / 9000 Series & Integrated Radeon',
    category: 'Graphics cards',
    status: 'Verified compatible',
    notes:
      'Open-source amdgpu kernel driver and Mesa RADV Vulkan driver ship pre-installed in every mainstream Linux distribution with seamless Wayland support.',
    verifiedDate: '2026-03-05',
    sourceLabel: 'Linux Kernel DRM/amdgpu Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'comp-gpu-intel',
    name: 'Intel Integrated Graphics & Intel Arc Discrete GPUs',
    category: 'Graphics cards',
    status: 'Verified compatible',
    notes:
      'Open-source i915 and modern xe kernel drivers are built into mainline Linux with strong VA-API video decode and Wayland support (use kernel 6.8+ for Arc).',
    verifiedDate: '2026-02-22',
    sourceLabel: 'Linux Kernel DRM/i915 & xe Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'comp-gpu-nvidia',
    name: 'NVIDIA GeForce RTX 20 / 30 / 40 / 50 Series',
    category: 'Graphics cards',
    status: 'Reported compatible',
    notes:
      'High gaming and CUDA performance via NVIDIA v570+ official open-kernel-module drivers (default for Turing+ RTX 20–50) paired with Wayland Explicit Sync, though Fedora/Debian still require repo setup.',
    workaround: 'Choose Bazzite / Pop!_OS NVIDIA ISOs or enable Ubuntu Additional Drivers / RPM Fusion on Fedora.',
    verifiedDate: '2026-03-04',
    sourceLabel: 'ArchWiki NVIDIA Guide',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  // Wi-Fi adapters
  {
    id: 'comp-wifi-intel',
    name: 'Intel Wi-Fi 6 / 6E / 7 Cards (AX200, AX210, BE200, BE202)',
    category: 'Wi-Fi adapters',
    status: 'Verified compatible',
    notes:
      'Gold standard for Linux laptops and desktops via the upstream in-tree iwlwifi driver and linux-firmware (kernels 6.12+ handle BE200/BE202 cleanly).',
    verifiedDate: '2026-03-08',
    sourceLabel: 'Linux Kernel Wireless Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'comp-wifi-realtek',
    name: 'Realtek Wi-Fi USB Dongles (RTL8922AU, RTL88xx & Generic OEM)',
    category: 'Wi-Fi adapters',
    status: 'Known issues',
    notes:
      'While PCIe Realtek chips (RTL8852BE, RTL8922AE) ship natively inside rtw89 on kernels 6.12+, USB Wi-Fi 7 adapters (RTL8922AU) and budget dongles often need out-of-tree DKMS + usb_modeswitch.',
    workaround: 'Verify the exact USB ID via lsusb before buying, or choose an Intel AX210 / MediaTek MT7921 adapter.',
    verifiedDate: '2026-01-12',
    sourceLabel: 'Linux Hardware Database',
    sourceUrl: 'https://linux-hardware.org/',
  },
  // Bluetooth
  {
    id: 'comp-bt-intel-pipewire',
    name: 'Intel / MediaTek Bluetooth 5.x + PipeWire Audio (AAC / LDAC)',
    category: 'Bluetooth',
    status: 'Verified compatible',
    notes:
      'BlueZ paired with PipeWire supports high-bitrate audio codecs (LDAC, aptX, AAC) and automatic headset microphone profile switching.',
    verifiedDate: '2026-02-19',
    sourceLabel: 'freedesktop.org PipeWire',
    sourceUrl: 'https://www.freedesktop.org/wiki/Specifications/',
  },
  {
    id: 'comp-bt-dualboot-pairing',
    name: 'Bluetooth Peripherals Shared Across Windows + Linux Dual Boot',
    category: 'Bluetooth',
    status: 'Known issues',
    notes:
      'Pairing the same mouse/headphones separately in Windows and Linux overwrites the shared Bluetooth link key unless keys are synchronized.',
    workaround: 'Sync link keys or use a multi-host Bluetooth device (Channel 1 for Linux, Channel 2 for Windows).',
    verifiedDate: '2026-01-15',
    sourceLabel: 'ArchWiki Bluetooth Dual Boot',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  // Audio
  {
    id: 'comp-audio-usb-dac',
    name: 'USB Audio Class 2.0 Interfaces (Focusrite Scarlett, Schiit, Presonus)',
    category: 'Audio',
    status: 'Verified compatible',
    notes:
      'Class-compliant USB DACs, microphones, and studio audio interfaces work plug-and-play via snd-usb-audio and PipeWire low-latency JACK compatibility.',
    verifiedDate: '2026-02-26',
    sourceLabel: 'Linux Kernel Sound Subsystem Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'comp-audio-gaming-dsp',
    name: 'Headsets Relying on Windows-Only Virtual Surround Software',
    category: 'Audio',
    status: 'Reported compatible',
    notes:
      'Stereo audio and microphone input work out of the box over USB/3.5mm, while proprietary Windows spatial-audio apps are unavailable (use EasyEffects on Linux for EQ/DSP).',
    verifiedDate: '2026-02-02',
    sourceLabel: 'ArchWiki PipeWire',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  // Printers
  {
    id: 'comp-printer-ipp',
    name: 'Modern Network Printers Supporting IPP Everywhere / AirPrint (Brother, HP, Canon)',
    category: 'Printers',
    status: 'Verified compatible',
    notes:
      'CUPS discovers and prints to IPP Everywhere / AirPrint network printers driverlessly without downloading vendor driver installers.',
    verifiedDate: '2026-02-25',
    sourceLabel: 'OpenPrinting Driverless Printing',
    sourceUrl: 'https://www.openprinting.org/',
  },
  {
    id: 'comp-printer-legacy-gdi',
    name: 'Older Budget USB-Only GDI Printers Without IPP Support',
    category: 'Printers',
    status: 'Unknown / insufficient evidence',
    notes:
      'Legacy host-based GDI printers vary widely by exact model revision and often lack open-source PPD filters.',
    workaround: 'Look up your exact printer model on OpenPrinting.org before assuming support.',
    verifiedDate: '2026-01-30',
    sourceLabel: 'OpenPrinting Database',
    sourceUrl: 'https://www.openprinting.org/',
  },
  // Storage
  {
    id: 'comp-storage-nvme',
    name: 'Standard PCIe NVMe & SATA SSDs (Samsung, WD, Crucial, SK hynix)',
    category: 'Storage',
    status: 'Verified compatible',
    notes:
      'Supported directly by mainline nvme and ahci drivers with automatic periodic fstrim and SMART health telemetry via smartctl.',
    verifiedDate: '2026-03-01',
    sourceLabel: 'Linux Kernel Block & NVMe Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'comp-storage-intel-rst',
    name: 'Laptops Shipped with Intel RST / VMD RAID Mode Enabled in BIOS',
    category: 'Storage',
    status: 'Known issues',
    notes:
      'Linux installers cannot see internal NVMe drives while Windows-oriented Intel RST/VMD proprietary RAID mode is enabled.',
    workaround: 'Switch storage controller to AHCI mode in UEFI (safely preparing Windows first if dual-booting).',
    verifiedDate: '2026-02-11',
    sourceLabel: 'Ubuntu Official Documentation',
    sourceUrl: 'https://help.ubuntu.com/',
  },
  // Peripherals
  {
    id: 'comp-periph-keyboards',
    name: 'USB / QMK / VIA Keyboards, Mice & Logitech Unifying/Bolt Receivers',
    category: 'Peripherals',
    status: 'Verified compatible',
    notes:
      'Standard HID keyboards and mice work instantly; Solaar and fwupd manage Logitech Bolt/Unifying receivers, DPI, and firmware cleanly on Linux.',
    verifiedDate: '2026-02-20',
    sourceLabel: 'LVFS / fwupd Peripherals',
    sourceUrl: 'https://fwupd.org/',
  },
  {
    id: 'comp-periph-fingerprint',
    name: 'OEM Laptop Fingerprint Readers (Goodix / Synaptics / Elan)',
    category: 'Peripherals',
    status: 'Unknown / insufficient evidence',
    notes:
      'Linux fprintd supports many ThinkPad and Framework sensors, but several proprietary OEM sensors remain undocumented without vendor firmware specs.',
    workaround: 'Check your exact USB device ID against the libfprint supported devices list.',
    verifiedDate: '2026-02-05',
    sourceLabel: 'freedesktop.org libfprint',
    sourceUrl: 'https://www.freedesktop.org/wiki/Specifications/',
  },
  // Essential applications
  {
    id: 'comp-app-dev-browsers',
    name: 'Firefox, Chromium/Brave, VS Code, JetBrains IDEs, Obsidian, Blender, OBS Studio',
    category: 'Essential applications',
    status: 'Verified compatible',
    notes:
      'First-class native Linux builds maintained directly by upstream vendors via official repositories and verified Flathub packages.',
    verifiedDate: '2026-03-06',
    sourceLabel: 'Flathub / Flatpak Documentation',
    sourceUrl: 'https://docs.flatpak.org/',
  },
  {
    id: 'comp-app-steam-proton',
    name: 'Steam Single-Player & Steam Deck Verified Games via Proton',
    category: 'Essential applications',
    status: 'Reported compatible',
    notes:
      'Thousands of Windows titles run near native performance through Steam Play Proton; check individual titles on ProtonDB for launch flags and ratings.',
    verifiedDate: '2026-03-08',
    sourceLabel: 'ProtonDB Reports',
    sourceUrl: 'https://www.protondb.com/',
  },
  {
    id: 'comp-app-adobe-cc',
    name: 'Adobe Creative Cloud (Photoshop, Premiere Pro, After Effects, Illustrator)',
    category: 'Essential applications',
    status: 'Known issues',
    notes:
      'Adobe does not provide native Linux builds and Creative Cloud licensing/GPU pipelines do not run reliably under Wine/Proton.',
    workaround: 'Evaluate DaVinci Resolve (native Linux), Krita, GIMP, Inkscape, Darktable — or keep Windows on a dual-boot / dedicated machine if Adobe is mandatory.',
    verifiedDate: '2026-03-08',
    sourceLabel: 'ArchWiki List of Applications',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  {
    id: 'comp-app-anticheat',
    name: 'Kernel Anti-Cheat Multiplayer Games (Valorant, Fortnite, Destiny 2, LoL Vanguard)',
    category: 'Essential applications',
    status: 'Known issues',
    notes:
      'Games requiring Windows Ring 0 anti-cheat drivers actively block Linux/Proton sessions unless the publisher explicitly enables Linux support.',
    workaround: 'Verify every multiplayer game you play on AreWeAntiCheatYet.com before wiping Windows.',
    verifiedDate: '2026-03-09',
    sourceLabel: 'Are We Anti-Cheat Yet?',
    sourceUrl: 'https://areweanticheatyet.com/',
  },
];

export const SELF_CHECK_STEPS = [
  {
    step: '01',
    title: 'Test Zero-Risk via Live USB or No-USB FAT32 Partition',
    detail:
      'Boot Ubuntu, Linux Mint, or Fedora from a USB stick ("Try without installing") — OR create an 8–12 GB temporary FAT32 partition on your internal drive and extract/loopback the ISO if you have no USB stick. Test Wi-Fi, speakers, trackpad, sleep, and monitors before altering OS volumes.',
    command: 'uname -r && ip -brief addr',
  },
  {
    step: '02',
    title: 'Inspect PCI Devices & Bound Kernel Drivers',
    detail:
      'Inside the Live USB terminal, list every PCI device (GPU, Wi-Fi, NVMe, audio) alongside its numeric PCI ID ([vendor:device]) and active Linux kernel driver.',
    command: 'lspci -nnk | grep -A3 -E "VGA|3D|Network|Audio"',
  },
  {
    step: '03',
    title: 'Inspect USB Peripherals, Webcams & Fingerprint IDs',
    detail:
      'Print exact USB vendor/product IDs so you can cross-check uncertain webcams, printers, or docks against linux-hardware.org and fwupd.org.',
    command: 'lsusb',
  },
  {
    step: '04',
    title: 'Check Hardware IDs Before Switching from Windows',
    detail:
      'Still on Windows? Open Device Manager -> right-click Network Adapter or Display Adapter -> Properties -> Details -> Hardware Ids (e.g., PCI\\VEN_8086&DEV_2725) and search that exact ID on linux-hardware.org.',
    command: 'PowerShell: Get-PnpDevice -PresentOnly | Select Class,FriendlyName,InstanceId',
  },
];
