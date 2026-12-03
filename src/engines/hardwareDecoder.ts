import type { CompatibilityStatus } from '../types';

export interface DecodedHardwareItem {
  id: string;
  rawLine: string;
  deviceLabel: string;
  subsystem: string;
  busType?: 'pci' | 'usb';
  vendorId?: string;
  deviceId?: string;
  probeLookupUrl?: string;
  kernelDriver: string;
  status: CompatibilityStatus;
  guidance: string;
  sourceLabel: string;
  sourceUrl: string;
}

export const SAMPLE_LSPCI_AMD_INTEL = `01:00.0 Non-Volatile memory controller [0108]: Samsung Electronics NVMe SSD Controller PM9A1 [144d:a80a]
        Kernel driver in use: nvme
03:00.0 VGA compatible controller [0300]: Advanced Micro Devices, Inc. [AMD/ATI] Radeon 780M [1002:15bf]
        Kernel driver in use: amdgpu
04:00.0 Network controller [0280]: Intel Corporation Wi-Fi 6 AX210/AX211 [8086:2725]
        Kernel driver in use: iwlwifi
Bus 001 Device 004: ID 27c6:550a Shenzhen Goodix Technology Co.,Ltd. FingerPrint`;

export const SAMPLE_LSPCI_NVIDIA_REALTEK = `01:00.0 VGA compatible controller [0300]: NVIDIA Corporation AD107 [GeForce RTX 4060] [10de:2882]
02:00.0 Network controller [0280]: Realtek Semiconductor Co., Ltd. RTL8852BE PCIe 802.11ax [10ec:b852]
00:0e.0 RAID bus controller [0104]: Intel Corporation Volume Management Device NVMe RAID Controller [8086:a77f]
Bus 003 Device 002: ID 1235:8211 Focusrite-Novation Scarlett 2i2 3rd Gen`;

interface RuleSpec {
  id: string;
  test: (line: string, lower: string, ven?: string) => boolean;
  subsystem: string;
  kernelDriver: string;
  status: CompatibilityStatus;
  guidance: string;
  sourceLabel: string;
  sourceUrl: string;
}

const RULES: RuleSpec[] = [
  {
    id: 'intel-vmd-rst',
    test: (_l, lower, ven) =>
      /\b(vmd|rst|volume management device|raid bus controller)\b/.test(lower) &&
      (ven === '8086' || lower.includes('intel')),
    subsystem: 'Storage Controller (Intel VMD / RST)',
    kernelDriver: 'vmd / ahci (BIOS setting check)',
    status: 'Known issues',
    guidance:
      'Linux installers often cannot detect internal NVMe SSDs while Intel RST/VMD RAID mode is enabled. Switch storage to AHCI mode in UEFI (safely preparing Windows Safe Mode first if dual-booting).',
    sourceLabel: 'Ubuntu Official Docs',
    sourceUrl: 'https://help.ubuntu.com/',
  },
  {
    id: 'nvidia-gpu',
    test: (_l, lower, ven) =>
      ven === '10de' || /\b(nvidia|geforce|rtx|gtx|quadro)\b/.test(lower),
    subsystem: 'Graphics Card (NVIDIA)',
    kernelDriver: 'nvidia-open v570+ / nvidia proprietary (via distro repo)',
    status: 'Reported compatible',
    guidance:
      'NVIDIA open-kernel modules (v570+ default for Turing RTX 20–50) paired with Wayland Explicit Sync deliver strong Vulkan/CUDA performance, though not baked into every generic ISO. Use Pop!_OS/Bazzite NVIDIA ISOs, Ubuntu Additional Drivers, or RPM Fusion.',
    sourceLabel: 'ArchWiki NVIDIA Guide',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  {
    id: 'amd-gpu',
    test: (_l, lower, ven) =>
      (ven === '1002' || /\b(amd\/ati|radeon|amdgpu|rx \d|vega)\b/.test(lower)) &&
      !/\b(audio|hda|hdmi audio)\b/.test(lower),
    subsystem: 'Graphics Card (AMD Radeon)',
    kernelDriver: 'amdgpu + Mesa RADV Vulkan (in-tree)',
    status: 'Verified compatible',
    guidance:
      'Open-source amdgpu kernel driver and Mesa Vulkan/OpenGL ship built into mainline Linux with zero manual installer needed and mature Wayland support.',
    sourceLabel: 'Linux Kernel DRM/amdgpu',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'intel-gpu',
    test: (_l, lower, ven) =>
      (ven === '8086' || lower.includes('intel')) &&
      /\b(vga|display|3d|uhd graphics|iris|arc graphics|xe)\b/.test(lower),
    subsystem: 'Graphics Card (Intel Integrated / Arc)',
    kernelDriver: 'i915 / xe + Mesa ANV Vulkan (in-tree)',
    status: 'Verified compatible',
    guidance:
      'Built directly into mainline Linux kernels with strong Wayland and VA-API hardware decode. For Intel Arc discrete GPUs, choose a distro with kernel 6.8+.',
    sourceLabel: 'Linux Kernel DRM/i915',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'intel-ipu6-webcam',
    test: (_l, lower, ven) =>
      (ven === '8086' || lower.includes('intel')) &&
      /\b(ipu6|mipi|ov01a|ov2740|hi556|camera sensor|imaging)\b/.test(lower),
    subsystem: 'MIPI / Intel IPU6 Laptop Webcam',
    kernelDriver: 'intel-ipu6 + libcamera (kernel 6.10+)',
    status: 'Known issues',
    guidance:
      'Modern Intel 12th–14th gen thin laptops using MIPI IPU6 cameras need kernel 6.10+ and distribution ipu6/libcamera packages rather than standard uvcvideo USB webcams.',
    sourceLabel: 'ArchWiki Intel IPU6 Webcam',
    sourceUrl: 'https://wiki.archlinux.org/',
  },
  {
    id: 'qualcomm-wifi',
    test: (_l, lower, ven) =>
      ven === '17cb' ||
      ven === '168c' ||
      /\b(qualcomm|atheros|ath11k|ath12k|ath10k|wcn685|wcn785|qca639|fastconnect)\b/.test(lower),
    subsystem: 'Wi-Fi Adapter (Qualcomm / Atheros)',
    kernelDriver: 'ath11k / ath12k (mainline + linux-firmware)',
    status: 'Reported compatible',
    guidance:
      'Supported by in-tree ath11k/ath12k drivers; newer Wi-Fi 7 chips (WCN7850) perform best on recent kernels 6.8+ and updated linux-firmware blobs.',
    sourceLabel: 'Linux Kernel Wireless Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'thunderbolt-displaylink',
    test: (_l, lower, ven) =>
      ven === '17e9' || /\b(displaylink|evdi|thunderbolt|usb4.*dock)\b/.test(lower),
    subsystem: 'USB-C Dock (Thunderbolt / DisplayLink)',
    kernelDriver: 'thunderbolt / usb4 (native) or evdi-dkms (DisplayLink)',
    status: 'Reported compatible',
    guidance:
      'USB-C DP Alt Mode & Thunderbolt docks work out-of-the-box with fwupd firmware updates. Proprietary DisplayLink adapters (17e9) require installing the evdi driver separately.',
    sourceLabel: 'Linux Vendor Firmware Service',
    sourceUrl: 'https://fwupd.org/',
  },
  {
    id: 'precision-touchpad',
    test: (_l, lower, ven) =>
      (ven === '04f3' || /\b(elan|synaptics|cirque|i2c-hid|touchpad|trackpad)\b/.test(lower)) &&
      !/\bfingerprint\b/.test(lower),
    subsystem: 'Precision Touchpad (I2C-HID)',
    kernelDriver: 'i2c_hid_acpi + libinput (in-tree)',
    status: 'Verified compatible',
    guidance:
      'Standard Precision I2C touchpads work natively under Wayland + libinput with multi-finger gestures, palm rejection, and natural scrolling.',
    sourceLabel: 'freedesktop.org libinput',
    sourceUrl: 'https://www.freedesktop.org/wiki/Specifications/',
  },
  {
    id: 'intel-wifi',
    test: (_l, lower, ven) =>
      (ven === '8086' || lower.includes('intel')) &&
      /\b(wi-fi|wifi|wireless|network controller|ax200|ax201|ax210|ax211|be200|be202|iwlwifi)\b/.test(lower),
    subsystem: 'Wi-Fi Adapter (Intel)',
    kernelDriver: 'iwlwifi + linux-firmware (in-tree)',
    status: 'Verified compatible',
    guidance:
      'Gold-standard mainline Linux Wi-Fi support via the in-tree iwlwifi driver. Wi-Fi 7 BE200/BE202 works cleanly on kernels 6.12+ (full MLO depends on modern NetworkManager/wpa_supplicant).',
    sourceLabel: 'Linux Kernel Wireless Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'mediatek-wifi',
    test: (_l, lower, ven) =>
      ven === '14c3' || /\b(mediatek|mt7921|mt7922|mt7925|rz608|rz616)\b/.test(lower),
    subsystem: 'Wi-Fi Adapter (MediaTek)',
    kernelDriver: 'mt7921e / mt7925e (in-tree)',
    status: 'Verified compatible',
    guidance:
      'Supported cleanly by upstream mt76 drivers on modern distributions (kernel 6.2+). Confirm suspend/wake behavior in Live USB.',
    sourceLabel: 'Linux Kernel Wireless Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'broadcom-wifi',
    test: (_l, lower, ven) =>
      (ven === '14e4' || lower.includes('broadcom')) &&
      !lower.includes('ethernet') &&
      (/\b(network|wireless|wi-fi|wifi)/.test(lower) || /(802\.11|bcm43)/.test(lower)),
    subsystem: 'Wi-Fi Adapter (Broadcom)',
    kernelDriver: 'brcmfmac / proprietary broadcom-wl (check model)',
    status: 'Known issues',
    guidance:
      'Select Broadcom Wi-Fi chips require non-free firmware or out-of-tree wl drivers. Test Wi-Fi on a Live USB and keep USB phone tethering or Ethernet available during setup.',
    sourceLabel: 'Linux Hardware Database',
    sourceUrl: 'https://linux-hardware.org/',
  },
  {
    id: 'realtek-wifi7-pcie',
    test: (_l, lower) => /\b(rtl8922ae|8922ae)\b/.test(lower),
    subsystem: 'Wi-Fi 7 PCIe Adapter (Realtek RTL8922AE)',
    kernelDriver: 'rtw89_8922ae (mainline kernel 6.12+)',
    status: 'Reported compatible',
    guidance:
      'PCIe Realtek Wi-Fi 7 (RTL8922AE) ships natively inside upstream kernels 6.12+ via rtw89_8922ae + linux-firmware (unlike USB RTL8922AU adapters which still require DKMS).',
    sourceLabel: 'Linux Kernel Wireless Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'realtek-wifi',
    test: (_l, lower, ven) =>
      (ven === '10ec' || /\b(realtek|rtl88\w*|rtl87\w*|rtl81\w*|rtl8922\w*)\b/.test(lower)) &&
      !lower.includes('ethernet') &&
      (/\b(network controller|wireless|wi-fi|wifi)/.test(lower) ||
        /(802\.11|rtl88|rtl87|rtl818|rtl8922au|rtw8)/.test(lower)),
    subsystem: 'Wi-Fi Adapter (Realtek)',
    kernelDriver: 'rtw88 / rtw89 or DKMS (verify PCIe vs USB)',
    status: 'Known issues',
    guidance:
      'PCIe chips like RTL8852BE/RTL8922AE work on modern kernels via rtw89, whereas Realtek Wi-Fi USB sticks (e.g., RTL8922AU, RTL88xxau) often stay in Driver-CD mode until out-of-tree DKMS/usb_modeswitch runs.',
    sourceLabel: 'Linux Hardware Database',
    sourceUrl: 'https://linux-hardware.org/',
  },
  {
    id: 'realtek-intel-eth',
    test: (_l, lower) =>
      /\b(ethernet|gigabit|2\.5gbe|r8169|e1000e|igc)\b/.test(lower),
    subsystem: 'Wired Ethernet NIC',
    kernelDriver: 'r8169 / igc / e1000e (in-tree)',
    status: 'Verified compatible',
    guidance: 'Wired PCIe Ethernet controllers work out of the box across modern Linux kernels.',
    sourceLabel: 'Linux Hardware Database',
    sourceUrl: 'https://linux-hardware.org/',
  },
  {
    id: 'nvme-ssd',
    test: (_l, lower) =>
      /\b(nvme|non-volatile memory|pm9a1|980 pro|990 pro|sn850|p5 plus)\b/.test(lower),
    subsystem: 'NVMe SSD Storage',
    kernelDriver: 'nvme (in-tree mainline)',
    status: 'Verified compatible',
    guidance:
      'Native high-speed NVMe block driver with automatic TRIM support and SMART health telemetry via smartctl.',
    sourceLabel: 'Linux Kernel Block Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'fingerprint',
    test: (_l, lower, ven) =>
      ven === '27c6' ||
      ven === '06cb' ||
      /\b(fingerprint|goodix|synaptics.*bio|fprint)\b/.test(lower),
    subsystem: 'Biometric Fingerprint Sensor',
    kernelDriver: 'libfprint / fprintd (model-dependent)',
    status: 'Unknown / insufficient evidence',
    guidance:
      'Many ThinkPad & Framework sensors work natively in fprintd, while several OEM USB sensors lack vendor specs. Look up the exact USB ID on the libfprint device list.',
    sourceLabel: 'freedesktop.org libfprint',
    sourceUrl: 'https://www.freedesktop.org/wiki/Specifications/',
  },
  {
    id: 'usb-audio',
    test: (_l, lower, ven) =>
      ven === '1235' ||
      /\b(focusrite|scarlett|audio|sound|snd_hda|dac|microphone)\b/.test(lower),
    subsystem: 'Audio Interface / Controller',
    kernelDriver: 'snd_hda_intel / snd-usb-audio + PipeWire',
    status: 'Verified compatible',
    guidance:
      'Class-compliant USB DACs and standard HD Audio controllers work plug-and-play with PipeWire low-latency audio routing.',
    sourceLabel: 'Linux Kernel Sound Docs',
    sourceUrl: 'https://docs.kernel.org/',
  },
  {
    id: 'intel-bt',
    test: (_l, lower, ven) =>
      ven === '8087' || /\b(bluetooth|btusb)\b/.test(lower),
    subsystem: 'Bluetooth Radio',
    kernelDriver: 'btusb + BlueZ + PipeWire (in-tree)',
    status: 'Verified compatible',
    guidance:
      'Supported via BlueZ and PipeWire (AAC/LDAC audio). Remember to re-pair or sync link keys if dual-booting Windows + Linux.',
    sourceLabel: 'freedesktop.org PipeWire',
    sourceUrl: 'https://www.freedesktop.org/wiki/Specifications/',
  },
];

function extractIds(line: string): {
  busType?: 'pci' | 'usb';
  vendorId?: string;
  deviceId?: string;
} {
  const pciMatch = /\[([0-9a-f]{4}):([0-9a-f]{4})\]/i.exec(line);
  if (pciMatch) {
    return {
      busType: 'pci',
      vendorId: pciMatch[1].toLowerCase(),
      deviceId: pciMatch[2].toLowerCase(),
    };
  }
  const usbMatch = /\bID\s+([0-9a-f]{4}):([0-9a-f]{4})\b/i.exec(line);
  if (usbMatch) {
    return {
      busType: 'usb',
      vendorId: usbMatch[1].toLowerCase(),
      deviceId: usbMatch[2].toLowerCase(),
    };
  }
  const winMatch = /VEN_([0-9a-f]{4})(?:&DEV_([0-9a-f]{4}))?/i.exec(line);
  if (winMatch) {
    return {
      busType: 'pci',
      vendorId: winMatch[1].toLowerCase(),
      deviceId: winMatch[2]?.toLowerCase(),
    };
  }
  const usbWinMatch = /VID_([0-9a-f]{4})(?:&PID_([0-9a-f]{4}))?/i.exec(line);
  if (usbWinMatch) {
    return {
      busType: 'usb',
      vendorId: usbWinMatch[1].toLowerCase(),
      deviceId: usbWinMatch[2]?.toLowerCase(),
    };
  }
  return {};
}

function buildProbeLookupUrl(
  busType: 'pci' | 'usb' | undefined,
  vendorId: string | undefined,
  deviceId: string | undefined,
): string | undefined {
  if (!busType || !vendorId || !deviceId) return undefined;
  return `https://linux-hardware.org/?id=${busType}:${vendorId}-${deviceId}`;
}

function cleanLabel(line: string): string {
  return line
    .replace(/^[0-9a-f]{2}:[0-9a-f]{2}\.\d\s+/i, '')
    .replace(/^Bus\s+\d+\s+Device\s+\d+:\s+ID\s+[0-9a-f]{4}:[0-9a-f]{4}\s*/i, '')
    .trim();
}

export function decodeHardwareProbe(rawInput: string): DecodedHardwareItem[] {
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length > 4 &&
        !/^(kernel driver in use|kernel modules|subsystem):/i.test(l),
    );

  const results: DecodedHardwareItem[] = [];
  const seen = new Set<string>();

  lines.forEach((line, idx) => {
    const lower = line.toLowerCase();
    const { busType, vendorId, deviceId } = extractIds(line);
    const probeLookupUrl = buildProbeLookupUrl(busType, vendorId, deviceId);
    const matched = RULES.find((r) => r.test(line, lower, vendorId));

    const label = cleanLabel(line);
    if (!matched && !vendorId) {
      return;
    }

    const dedupeKey = `${matched?.id ?? 'unknown'}-${vendorId ?? ''}-${deviceId ?? label}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    if (matched) {
      results.push({
        id: `hw-${idx}-${matched.id}`,
        rawLine: line,
        deviceLabel: label || matched.subsystem,
        subsystem: matched.subsystem,
        busType,
        vendorId,
        deviceId,
        probeLookupUrl,
        kernelDriver: matched.kernelDriver,
        status: matched.status,
        guidance: matched.guidance,
        sourceLabel: matched.sourceLabel,
        sourceUrl: matched.sourceUrl,
      });
    } else if (vendorId) {
      results.push({
        id: `hw-${idx}-unknown`,
        rawLine: line,
        deviceLabel: label || `PCI/USB Device ${vendorId}:${deviceId ?? '????'}`,
        subsystem: 'Unclassified PCI / USB Device',
        busType,
        vendorId,
        deviceId,
        probeLookupUrl,
        kernelDriver: 'Check live kernel binding with lspci -nnk / lsusb',
        status: 'Unknown / insufficient evidence',
        guidance: `Search exact hardware ID ${vendorId}${deviceId ? `:${deviceId}` : ''} on linux-hardware.org or test directly inside a Live USB session.`,
        sourceLabel: 'Linux Hardware Database',
        sourceUrl: 'https://linux-hardware.org/',
      });
    }
  });

  return results;
}

/**
 * Maps a decoded PCI/USB item to the closest interactive 3D workbench query
 * parameter on the homepage so users can visually inspect the hardware layer.
 */
export function mapDecodedItemTo3DRoute(item: DecodedHardwareItem): string {
  const sub = item.subsystem.toLowerCase();
  if (sub.includes('vmd') || sub.includes('rst')) return '/?component=nvme&driver=intel-vmd';
  if (sub.includes('nvme') || sub.includes('storage')) return '/?component=nvme';
  if (sub.includes('nvidia')) return '/?component=gpu&driver=nvidia';
  if (sub.includes('radeon') || sub.includes('amd')) return '/?component=gpu&driver=amd';
  if (sub.includes('graphics')) return '/?component=gpu';
  if (sub.includes('realtek') || sub.includes('broadcom')) return '/?component=io&driver=realtek';
  if (sub.includes('wi-fi') || sub.includes('bluetooth') || sub.includes('ethernet') || sub.includes('audio') || sub.includes('dock')) {
    return '/?component=io';
  }
  return '/?component=pcb';
}
