import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Usb,
} from 'lucide-react';

interface BootLogOpts {
  mediaSource: 'usb' | 'partition';
  rstMode: boolean;
  fastStartup: boolean;
  secureBootIssue: boolean;
}

interface BootStage {
  id: string;
  label: string;
  title: string;
  summary: string;
  logs: (opts: BootLogOpts) => string[];
  hasWarning: (opts: BootLogOpts) => boolean;
}

const BOOT_STAGES: BootStage[] = [
  {
    id: 'uefi',
    label: '01 · UEFI Firmware',
    title: 'POST & Boot Target Selection',
    summary:
      'Firmware initializes CPU/RAM and boots either a flash stick OR an internal FAT32 staging partition (\\EFI\\BOOT\\BOOTX64.EFI) without touching Windows.',
    hasWarning: () => false,
    logs: ({ mediaSource, rstMode, secureBootIssue }) => [
      '[UEFI] Lenovo/Generic System Firmware rev 2.18 POST OK (32768 MB DDR5)',
      mediaSource === 'partition'
        ? '[UEFI] NO-USB Boot Target -> Internal NVMe0n1 Partition 4 (LIVE_ISO FAT32 · \\EFI\\BOOT\\BOOTX64.EFI)'
        : '[UEFI] Boot Next override -> USB: SanDisk Ultra 32GB (UEFI, Partition 1)',
      secureBootIssue
        ? '[UEFI] Secure Boot ENABLED (strict Microsoft-only CA profile; custom DKMS/Grub2Win unsigned warning pending)'
        : '[UEFI] Secure Boot ENABLED (Shim 15.8 signed by Microsoft 3rd Party UEFI CA)',
      rstMode
        ? '[UEFI] WARNING: SATA/NVMe controller mode set to Intel VMD / RST RAID.'
        : '[UEFI] Storage controller mode: Standard AHCI / direct NVMe namespace OK.',
    ],
  },
  {
    id: 'bootloader',
    label: '02 · Bootloader',
    title: 'GRUB / UEFI Live ISO Handoff',
    summary:
      'Loads vmlinuz and initramfs from USB or your internal FAT32 partition (or GRUB loopback with toram) into system memory at NVMe speed.',
    hasWarning: () => false,
    logs: ({ mediaSource }) => [
      mediaSource === 'partition'
        ? '[GRUB] loopback loop (hd0,gpt4)/linux.iso -> loading /casper/vmlinuz quiet splash toram ---'
        : '[GRUB] Loading linux /casper/vmlinuz quiet splash ---',
      '[GRUB] Loading initial ramdisk /casper/initrd.zst into RAM (118 MB)',
      '[GRUB] Root filesystem image verified via SHA-256 squashfs loopback',
    ],
  },
  {
    id: 'kernel',
    label: '03 · Linux Kernel + initramfs',
    title: 'Ring 0 Driver Enumeration',
    summary:
      'The Linux kernel probes PCIe, USB, NVMe, and graphics adapters cleanly before formatting ONLY your chosen target Linux partition.',
    hasWarning: ({ rstMode }) => rstMode,
    logs: ({ mediaSource, rstMode }) => [
      '[0.000000] Linux version 6.12.8-unlocked (gcc 14.2.0) #1 SMP PREEMPT_DYNAMIC',
      '[0.318204] amdgpu 0000:03:00.0: DRM/KMS framebuffer initialized cleanly',
      rstMode
        ? '[0.412990] nvme: Internal SSD hidden behind Intel VMD/RST controller! Live installer will list 0 internal disks until UEFI switches RST -> AHCI.'
        : mediaSource === 'partition'
          ? '[0.412104] nvme nvme0: (p1:EFI, p3:Windows NTFS untouched, p4:LIVE_ISO FAT32 active source, p5:Free Target for ext4/Btrfs)'
          : '[0.412104] nvme nvme0: pci function 0000:01:00.0 (p1:EFI, p2:Reserved, p3:Windows NTFS - NOT MOUNTED)',
      '[0.519440] iwlwifi 0000:04:00.0: loaded firmware iwlwifi-ty-a0-gf-a0-89.ucode',
    ],
  },
  {
    id: 'systemd',
    label: '04 · systemd PID 1 & Modules',
    title: 'Service Startup & Partition Safety Check',
    summary:
      'PID 1 starts networking, audio (PipeWire), and checks internal filesystem cleanliness before any optional dual-boot or target formatting.',
    hasWarning: ({ fastStartup, secureBootIssue }) => fastStartup || secureBootIssue,
    logs: ({ mediaSource, fastStartup, secureBootIssue }) => [
      '[1.024110] systemd[1]: Reached target NetworkManager & PipeWire Multimedia.',
      fastStartup
        ? '[1.184002] ntfs3: ALERT — Windows Fast Startup left hiberfil.sys dirty flag on /dev/nvme0n1p3! Shut down Windows cleanly before shrinking or resizing NTFS.'
        : '[1.184002] ntfs3: /dev/nvme0n1p3 is clean (hiberfil.sys absent). Safe for partition shrink & install.',
      mediaSource === 'partition'
        ? '[1.240000] guard-rule: Keep /dev/nvme0n1p4 (LIVE_ISO FAT32) unformatted during installation; format ONLY /dev/nvme0n1p5 (/)!'
        : '[1.240000] guard-rule: Host SSD mounted read-only while booted from USB.',
      secureBootIssue
        ? '[1.298114] module: Unsigned DKMS/Grub2Win chainloader rejected until MOK key enrolled or Secure Boot temporarily toggled.'
        : '[1.298114] module: All in-tree & signed kernel modules verified cleanly.',
    ],
  },
  {
    id: 'desktop',
    label: '05 · Live Desktop Ready',
    title: 'RAM-Backed Zero-Risk Test Session',
    summary:
      'Full Live Session ready in memory. Format ONLY your target Linux partition (ext4/Btrfs) when installing; reclaim any temporary FAT32 partition afterward.',
    hasWarning: ({ rstMode, fastStartup, secureBootIssue }) =>
      rstMode || fastStartup || secureBootIssue,
    logs: ({ mediaSource, rstMode, fastStartup, secureBootIssue }) => [
      '[2.104551] wayland-compositor[412]: Session started cleanly at native monitor refresh.',
      mediaSource === 'partition'
        ? '[2.210000] live-guard: Running from internal FAT32 partition (p4) — zero USB needed, 0 unintended writes.'
        : '[2.210000] live-guard: Host SSD partitions untouched (0 writes performed).',
      rstMode || fastStartup || secureBootIssue
        ? '[CHECKLIST] Action required before installing: resolve highlighted UEFI / Fast Startup / driver flag(s) above.'
        : mediaSource === 'partition'
          ? '[CHECKLIST] ALL GREEN: Format p5 (/) as ext4/Btrfs, mount p1 at /boot/efi, and reclaim temporary p4 FAT32 after reboot.'
          : '[CHECKLIST] ALL GREEN: Wi-Fi, GPU, NVMe visibility, and clean NTFS check passed for Live USB -> Dual Boot / Replace.',
    ],
  },
];

export const LiveUsbBootSimulator: React.FC<{
  defaultWindowsUser?: boolean;
  defaultMediaSource?: 'usb' | 'partition';
  controlledMediaSource?: 'usb' | 'partition';
  onMediaSourceChange?: (src: 'usb' | 'partition') => void;
}> = ({
  defaultWindowsUser = true,
  defaultMediaSource = 'usb',
  controlledMediaSource,
  onMediaSourceChange,
}) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [autoBooting, setAutoBooting] = useState(false);
  const [internalMediaSource, setInternalMediaSource] = useState<'usb' | 'partition'>(defaultMediaSource);
  const mediaSource = controlledMediaSource ?? internalMediaSource;
  const setMediaSource = (next: 'usb' | 'partition') => {
    setInternalMediaSource(next);
    onMediaSourceChange?.(next);
  };
  const [rstMode, setRstMode] = useState(false);
  const [fastStartup, setFastStartup] = useState(defaultWindowsUser);
  const [secureBootIssue, setSecureBootIssue] = useState(false);

  useEffect(() => {
    if (!autoBooting) return;
    const id = window.setInterval(() => {
      setStageIdx((prev) => {
        if (prev >= BOOT_STAGES.length - 1) {
          setAutoBooting(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1150);
    return () => window.clearInterval(id);
  }, [autoBooting]);

  const currentStage = BOOT_STAGES[stageIdx];
  const flags: BootLogOpts = { mediaSource, rstMode, fastStartup, secureBootIssue };
  const visibleLogs = BOOT_STAGES.slice(0, stageIdx + 1).flatMap((s) => s.logs(flags));
  const warningNow = currentStage.hasWarning(flags);

  return (
    <section
      id="live-usb-lab"
      aria-labelledby="live-usb-lab-heading"
      className="rounded-lg border border-[#3F3F46] bg-[#101012] p-6 sm:p-8 space-y-6 print:hidden"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#27272A] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#10B981]">
            <Usb className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Zero-Write Pre-Install Lab · Live USB OR Internal FAT32 Partition</span>
          </div>
          <h2 id="live-usb-lab-heading" className="text-2xl font-semibold text-[#FAFAFA]">
            UEFI &amp; Live Media Boot Simulator (USB or No-USB Partition)
          </h2>
          <p className="text-sm text-[#A1A1AA] max-w-2xl">
            Step through booting Linux from either a flash drive OR a dedicated internal <code className="text-[#60A5FA]">FAT32</code> staging partition without needing a USB stick—and inspect Intel RST, Windows Fast Startup, and MOK flags.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (stageIdx >= BOOT_STAGES.length - 1) setStageIdx(0);
              setAutoBooting((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            {autoBooting ? 'Pause Boot Sequence' : 'Auto-Boot Live Session'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoBooting(false);
              setStageIdx((s) => Math.min(BOOT_STAGES.length - 1, s + 1));
            }}
            disabled={stageIdx >= BOOT_STAGES.length - 1}
            className="px-3 py-2 rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-xs font-medium text-[#FAFAFA] disabled:opacity-40"
          >
            Next Stage
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoBooting(false);
              setStageIdx(0);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#09090B] hover:bg-[#18181B] border border-[#27272A] text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reboot USB
          </button>
        </div>
      </div>

      {/* Boot Media Switch (USB vs No-USB Internal Partition) + Hardware Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3">
        <div className="text-xs font-mono text-[#A1A1AA]">
          Boot Media Source:
          <span className="ml-2 text-[#FAFAFA] font-sans font-medium">
            {mediaSource === 'partition'
              ? 'No-USB Method (Internal FAT32 Staging Partition)'
              : 'Live USB Flash Drive'}
          </span>
        </div>
        <div className="inline-flex rounded-md border border-[#27272A] bg-[#101012] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMediaSource('usb')}
            aria-pressed={mediaSource === 'usb'}
            className={`px-3 py-1 rounded transition-colors ${
              mediaSource === 'usb' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            USB Flash Drive
          </button>
          <button
            type="button"
            onClick={() => setMediaSource('partition')}
            aria-pressed={mediaSource === 'partition'}
            className={`px-3 py-1 rounded transition-colors ${
              mediaSource === 'partition'
                ? 'bg-[#10B981] text-[#052E16] font-semibold'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            Internal FAT32 Partition (No USB)
          </button>
        </div>
      </div>

      {/* Hardware / Firmware Condition Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setRstMode((v) => !v)}
          aria-pressed={rstMode}
          className={`p-3.5 rounded-lg border text-left transition-colors ${
            rstMode
              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-[#FAFAFA]'
              : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46] text-[#A1A1AA]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-[#60A5FA]" />
              Storage Controller
            </span>
            <span className={rstMode ? 'text-[#F59E0B]' : 'text-[#34D399]'}>
              {rstMode ? 'Intel VMD/RST' : 'AHCI / NVMe'}
            </span>
          </div>
          <p className="text-[11px] text-[#A1A1AA] mt-1.5">
            {rstMode
              ? 'Simulated RAID hides internal SSD in kernel probe.'
              : 'Direct NVMe namespace exposes drive cleanly.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFastStartup((v) => !v)}
          aria-pressed={fastStartup}
          className={`p-3.5 rounded-lg border text-left transition-colors ${
            fastStartup
              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-[#FAFAFA]'
              : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46] text-[#A1A1AA]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
              Windows Shutdown
            </span>
            <span className={fastStartup ? 'text-[#F59E0B]' : 'text-[#34D399]'}>
              {fastStartup ? 'Fast Startup ON' : 'Full Shutdown'}
            </span>
          </div>
          <p className="text-[11px] text-[#A1A1AA] mt-1.5">
            {fastStartup
              ? 'hiberfil.sys leaves NTFS dirty lock if resizing Windows.'
              : 'Clean unmount ready for read/write or safe resize.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSecureBootIssue((v) => !v)}
          aria-pressed={secureBootIssue}
          className={`p-3.5 rounded-lg border text-left transition-colors ${
            secureBootIssue
              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-[#FAFAFA]'
              : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46] text-[#A1A1AA]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#60A5FA]" />
              Kernel Modules
            </span>
            <span className={secureBootIssue ? 'text-[#F59E0B]' : 'text-[#34D399]'}>
              {secureBootIssue ? 'Unsigned DKMS' : 'Signed Shim'}
            </span>
          </div>
          <p className="text-[11px] text-[#A1A1AA] mt-1.5">
            {secureBootIssue
              ? 'Unsigned third-party module blocked unless MOK enrolled.'
              : 'Signed distribution shim boots natively under Secure Boot.'}
          </p>
        </button>
      </div>

      {/* Stage Stepper + Live Simulated Kernel Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 space-y-2">
          {BOOT_STAGES.map((stage, idx) => {
            const active = idx === stageIdx;
            const passed = idx < stageIdx;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  setAutoBooting(false);
                  setStageIdx(idx);
                }}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#18181B] border-[#3B82F6]'
                    : passed
                      ? 'bg-[#09090B] border-[#10B981]/35'
                      : 'bg-[#09090B] border-[#27272A] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={active ? 'text-[#60A5FA]' : 'text-[#A1A1AA]'}>{stage.label}</span>
                  {passed && <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />}
                </div>
                <div className="text-xs font-semibold text-[#FAFAFA] mt-0.5">{stage.title}</div>
                {active && <p className="text-[11px] text-[#A1A1AA] mt-1 leading-relaxed">{stage.summary}</p>}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 rounded-lg border border-[#27272A] bg-[#09090B] flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 bg-[#18181B] border-b border-[#27272A] flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-2 text-[#A1A1AA]">
              <Terminal className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>live-usb-dmesg.log · Stage {stageIdx + 1}/5</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 ${
                warningNow ? 'text-[#F59E0B]' : 'text-[#34D399]'
              }`}
            >
              {warningNow ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Pre-install check flagged
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Host Disk Read-Only (0 Writes)
                </>
              )}
            </span>
          </div>

          <div
            data-testid="live-usb-console"
            className="p-4 flex-1 font-mono text-[11px] leading-relaxed space-y-1.5 overflow-y-auto max-h-[340px]"
          >
            {visibleLogs.map((line, i) => {
              const isWarn = /WARNING|ALERT|hidden behind|rejected|Action required/i.test(line);
              const isOk = /ALL GREEN|clean \(|0 writes|initialized cleanly/i.test(line);
              return (
                <div
                  key={i}
                  className={
                    isWarn
                      ? 'text-[#F59E0B]'
                      : isOk
                        ? 'text-[#34D399]'
                        : 'text-[#CBD5E1]'
                  }
                >
                  {line}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* UEFI Firmware Boot Keys & Windows Advanced Startup Shortcut */}
      <div className="rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#A1A1AA]">
        <span>
          UEFI One-Time Boot Keys: <strong className="text-[#FAFAFA]">Dell/Lenovo</strong> F12 ·{' '}
          <strong className="text-[#FAFAFA]">HP</strong> F9 · <strong className="text-[#FAFAFA]">ASUS</strong> F8 ·{' '}
          <strong className="text-[#FAFAFA]">MSI</strong> F11 · <strong className="text-[#FAFAFA]">Acer</strong> F12
        </span>
        <span className="text-[#8F8F99]">
          Windows shortcut: <code className="text-[#60A5FA]">Shift + Restart</code> → Troubleshoot → UEFI Firmware Settings
        </span>
      </div>
    </section>
  );
};

