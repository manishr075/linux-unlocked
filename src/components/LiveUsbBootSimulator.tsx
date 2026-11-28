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

interface BootStage {
  id: string;
  label: string;
  title: string;
  summary: string;
  logs: (opts: { rstMode: boolean; fastStartup: boolean; secureBootIssue: boolean }) => string[];
  hasWarning: (opts: { rstMode: boolean; fastStartup: boolean; secureBootIssue: boolean }) => boolean;
}

const BOOT_STAGES: BootStage[] = [
  {
    id: 'uefi',
    label: '01 · UEFI Firmware',
    title: 'POST & F12 One-Time Boot Menu',
    summary: 'Firmware initializes CPU/RAM, scans EFI System Partitions, and lets you boot from USB without altering existing OS entries.',
    hasWarning: () => false,
    logs: ({ rstMode, secureBootIssue }) => [
      '[UEFI] Lenovo/Generic System Firmware rev 2.18 POST OK (32768 MB DDR5)',
      '[UEFI] Boot Next override -> USB: SanDisk Ultra 32GB (UEFI, Partition 1)',
      secureBootIssue
        ? '[UEFI] Secure Boot ENABLED (strict Microsoft-only CA profile; custom DKMS unsigned warning pending)'
        : '[UEFI] Secure Boot ENABLED (Shim 15.8 signed by Microsoft 3rd Party UEFI CA)',
      rstMode
        ? '[UEFI] WARNING: SATA/NVMe controller mode set to Intel VMD / RST RAID.'
        : '[UEFI] Storage controller mode: Standard AHCI / direct NVMe namespace OK.',
    ],
  },
  {
    id: 'bootloader',
    label: '02 · Bootloader',
    title: 'GRUB / systemd-boot Live Menu',
    summary: 'Select "Try or Install" from USB. This loads the compressed kernel (vmlinuz) and initial RAM disk directly into system memory.',
    hasWarning: () => false,
    logs: () => [
      '[GRUB] Loading linux /casper/vmlinuz quiet splash ---',
      '[GRUB] Loading initial ramdisk /casper/initrd.zst into RAM (118 MB)',
      '[GRUB] Root filesystem image verified via SHA-256 squashfs loopback',
    ],
  },
  {
    id: 'kernel',
    label: '03 · Linux Kernel + initramfs',
    title: 'Ring 0 Driver Enumeration',
    summary: 'The Linux kernel probes PCIe, USB, NVMe, and graphics adapters while keeping your internal drive unmounted by default.',
    hasWarning: ({ rstMode }) => rstMode,
    logs: ({ rstMode }) => [
      '[0.000000] Linux version 6.12.8-unlocked (gcc 14.2.0) #1 SMP PREEMPT_DYNAMIC',
      '[0.318204] amdgpu 0000:03:00.0: DRM/KMS framebuffer initialized cleanly',
      rstMode
        ? '[0.412990] nvme: Internal SSD hidden behind Intel VMD/RST controller! Live installer will list 0 internal disks until UEFI switches RST -> AHCI.'
        : '[0.412104] nvme nvme0: pci function 0000:01:00.0 (p1:EFI, p2:Reserved, p3:Windows NTFS - NOT MOUNTED)',
      '[0.519440] iwlwifi 0000:04:00.0: loaded firmware iwlwifi-ty-a0-gf-a0-89.ucode',
    ],
  },
  {
    id: 'systemd',
    label: '04 · systemd PID 1 & Modules',
    title: 'Service Startup & Partition Inspection',
    summary: 'PID 1 starts networking, audio (PipeWire), and checks internal filesystem cleanliness before any optional dual-boot resize.',
    hasWarning: ({ fastStartup, secureBootIssue }) => fastStartup || secureBootIssue,
    logs: ({ fastStartup, secureBootIssue }) => [
      '[1.024110] systemd[1]: Reached target NetworkManager & PipeWire Multimedia.',
      fastStartup
        ? '[1.184002] ntfs3: ALERT — Windows Fast Startup left hiberfil.sys dirty flag on /dev/nvme0n1p3! Read-only safe; shut down Windows completely before resizing.'
        : '[1.184002] ntfs3: /dev/nvme0n1p3 is clean (hiberfil.sys absent). Safe to test or resize later.',
      secureBootIssue
        ? '[1.298114] module: Third-party out-of-tree Wi-Fi/NVIDIA DKMS module rejected until MOK key enrolled or Secure Boot temporarily toggled.'
        : '[1.298114] module: All in-tree & signed kernel modules verified cleanly.',
    ],
  },
  {
    id: 'desktop',
    label: '05 · Live Desktop Ready',
    title: 'RAM-Backed Zero-Risk Test Session',
    summary: 'You now have a real browser, terminal, and installer preview running purely in RAM. Powering off removes all Live session changes.',
    hasWarning: ({ rstMode, fastStartup, secureBootIssue }) =>
      rstMode || fastStartup || secureBootIssue,
    logs: ({ rstMode, fastStartup, secureBootIssue }) => [
      '[2.104551] wayland-compositor[412]: Session started cleanly at native monitor refresh.',
      '[2.210000] live-guard: Host SSD partitions untouched (0 writes performed).',
      rstMode || fastStartup || secureBootIssue
        ? '[CHECKLIST] Action required before installing: resolve highlighted UEFI / Fast Startup / driver flag(s) above.'
        : '[CHECKLIST] ALL GREEN: Wi-Fi, GPU, NVMe visibility, and clean NTFS check passed for Live USB -> Dual Boot / Replace.',
    ],
  },
];

export const LiveUsbBootSimulator: React.FC<{ defaultWindowsUser?: boolean }> = ({
  defaultWindowsUser = true,
}) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [autoBooting, setAutoBooting] = useState(false);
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
  const flags = { rstMode, fastStartup, secureBootIssue };
  const visibleLogs = BOOT_STAGES.slice(0, stageIdx + 1).flatMap((s) => s.logs(flags));
  const warningNow = currentStage.hasWarning(flags);

  return (
    <section
      id="live-usb-lab"
      aria-labelledby="live-usb-lab-heading"
      className="rounded-xl border border-[#354156] bg-[#11151C] p-6 sm:p-8 space-y-6 print:hidden"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#232B3A] pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#10B981]">
            <Usb className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Zero-Write Pre-Install Lab · Interactive Firmware &amp; Kernel Dry Run</span>
          </div>
          <h2 id="live-usb-lab-heading" className="text-2xl font-semibold text-[#F3F4F6]">
            UEFI &amp; Live USB Boot Simulator
          </h2>
          <p className="text-sm text-[#9CA3AF] max-w-2xl">
            Step through what happens when you boot Linux from a flash drive before touching your internal SSD—and see
            how Intel RST RAID, Windows Fast Startup, or unsigned MOK modules show up in real boot logs.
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
            {autoBooting ? 'Pause Boot Sequence' : 'Auto-Boot Live USB'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoBooting(false);
              setStageIdx((s) => Math.min(BOOT_STAGES.length - 1, s + 1));
            }}
            disabled={stageIdx >= BOOT_STAGES.length - 1}
            className="px-3 py-2 rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-xs font-medium text-[#F3F4F6] disabled:opacity-40"
          >
            Next Stage
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoBooting(false);
              setStageIdx(0);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0A0C10] hover:bg-[#171C26] border border-[#232B3A] text-xs text-[#9CA3AF] hover:text-[#F3F4F6]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reboot USB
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
              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-[#F3F4F6]'
              : 'bg-[#0A0C10] border-[#232B3A] hover:border-[#354156] text-[#9CA3AF]'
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
          <p className="text-[11px] text-[#9CA3AF] mt-1.5">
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
              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-[#F3F4F6]'
              : 'bg-[#0A0C10] border-[#232B3A] hover:border-[#354156] text-[#9CA3AF]'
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
          <p className="text-[11px] text-[#9CA3AF] mt-1.5">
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
              ? 'bg-[#F59E0B]/10 border-[#F59E0B] text-[#F3F4F6]'
              : 'bg-[#0A0C10] border-[#232B3A] hover:border-[#354156] text-[#9CA3AF]'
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
          <p className="text-[11px] text-[#9CA3AF] mt-1.5">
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
                    ? 'bg-[#171C26] border-[#3B82F6]'
                    : passed
                      ? 'bg-[#0A0C10] border-[#10B981]/35'
                      : 'bg-[#0A0C10] border-[#232B3A] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={active ? 'text-[#60A5FA]' : 'text-[#9CA3AF]'}>{stage.label}</span>
                  {passed && <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />}
                </div>
                <div className="text-xs font-semibold text-[#F3F4F6] mt-0.5">{stage.title}</div>
                {active && <p className="text-[11px] text-[#9CA3AF] mt-1 leading-relaxed">{stage.summary}</p>}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-[#232B3A] bg-[#0A0C10] flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 bg-[#171C26] border-b border-[#232B3A] flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-2 text-[#9CA3AF]">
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
    </section>
  );
};

