import type { MigrationPlanState } from '../types';

export type GrubDistroFamily = 'ubuntu-mint' | 'fedora' | 'debian-live' | 'arch';

export interface GrubLoopbackConfig {
  family: GrubDistroFamily;
  isoFilename: string;
  partitionIndex: number;
  copyToRam: boolean;
}

export interface GrubFamilySpec {
  id: GrubDistroFamily;
  label: string;
  defaultIso: string;
  kernelPath: string;
  initrdPath: string;
  isoParamPrefix: string;
  bootArgs: string;
  ramArg: string;
  note: string;
}

export const GRUB_FAMILY_SPECS: Record<GrubDistroFamily, GrubFamilySpec> = {
  'ubuntu-mint': {
    id: 'ubuntu-mint',
    label: 'Ubuntu / Linux Mint / Pop!_OS / Zorin',
    defaultIso: '/linuxmint-22-cinnamon-64bit.iso',
    kernelPath: '/casper/vmlinuz',
    initrdPath: '/casper/initrd',
    isoParamPrefix: 'iso-scan/filename=',
    bootArgs: 'boot=casper quiet splash',
    ramArg: 'toram',
    note: 'Matches standard Ubuntu, Linux Mint, and Zorin ISOs. Keep toram enabled when installing from an internal partition on the same SSD so the installer can modify other partitions safely.',
  },
  fedora: {
    id: 'fedora',
    label: 'Fedora Workstation / KDE Spin',
    defaultIso: '/Fedora-Workstation-Live-x86_64.iso',
    kernelPath: '/images/pxeboot/vmlinuz',
    initrdPath: '/images/pxeboot/initrd.img',
    isoParamPrefix: 'iso-scan/filename=',
    bootArgs: 'root=live:CDLABEL=Fedora-WS-Live rd.live.image quiet',
    ramArg: 'rd.live.ram=1',
    note: 'Match the ISO volume label with the Fedora release you downloaded, or extract the ISO files directly onto a FAT32 partition and boot \\EFI\\BOOT\\BOOTX64.EFI.',
  },
  'debian-live': {
    id: 'debian-live',
    label: 'Debian 12/13 Live ISO',
    defaultIso: '/debian-live-amd64-gnome.iso',
    kernelPath: '/live/vmlinuz',
    initrdPath: '/live/initrd.img',
    isoParamPrefix: 'findiso=',
    bootArgs: 'boot=live components quiet',
    ramArg: 'toram',
    note: 'Debian Live ISOs look up loopback images via findiso=. Ensure your ISO contains the standard /live/ directory.',
  },
  arch: {
    id: 'arch',
    label: 'Arch Linux ISO',
    defaultIso: '/archlinux-x86_64.iso',
    kernelPath: '/arch/boot/x86_64/vmlinuz-linux',
    initrdPath: '/arch/boot/x86_64/initramfs-linux.img',
    isoParamPrefix: 'img_loop=',
    bootArgs: 'archisobasedir=arch',
    ramArg: 'copytoram',
    note: 'Arch ISO loopback uses img_loop=. Set img_dev=/dev/nvme0n1p4 (or match your staging partition UUID) if auto-discovery fails.',
  },
};

/**
 * Generates an accurate GRUB2 loopback menuentry for booting an ISO from a
 * dedicated internal partition (Grub2Win or /etc/grub.d/40_custom) without USB.
 */
export function generateGrubLoopbackEntry(config: GrubLoopbackConfig): {
  menuEntry: string;
  spec: GrubFamilySpec;
  sanitizedIsoPath: string;
} {
  const spec = GRUB_FAMILY_SPECS[config.family];
  const rawIso = (config.isoFilename || spec.defaultIso).trim();
  const sanitizedIsoPath = rawIso.startsWith('/') ? rawIso : `/${rawIso}`;
  const partIdx = Math.max(1, Math.min(16, Math.round(config.partitionIndex || 4)));
  const ramFlag = config.copyToRam ? ` ${spec.ramArg}` : '';

  const isArch = config.family === 'arch';
  const probeArchUuid = isArch
    ? `\n    probe --no-floppy --fs-uuid --set=isouuid ($root)`
    : '';
  const effectiveBootArgs = isArch
    ? `${spec.bootArgs} img_dev=/dev/disk/by-uuid/$isouuid`
    : spec.bootArgs;

  const menuEntry = `menuentry "No-USB Live ISO (${spec.label})" {
    insmod part_gpt
    insmod fat
    insmod ntfs
    insmod loopback
    insmod iso9660
    set iso_path="${sanitizedIsoPath}"
    search --no-floppy --set=root --file $iso_path${probeArchUuid}
    loopback loop ($root)$iso_path
    # Fallback manual device hint if search fails: (hd0,gpt${partIdx})$iso_path
    linux (loop)${spec.kernelPath} ${effectiveBootArgs} ${spec.isoParamPrefix}$iso_path${ramFlag} ---
    initrd (loop)${spec.initrdPath}
}`;

  return { menuEntry, spec, sanitizedIsoPath };
}

export interface SimulatedPartitionRow {
  device: string;
  mountOrLabel: string;
  filesystem: string;
  sizeGb: number;
  percentWidth: number;
  action: 'KEEP (DO NOT FORMAT)' | 'NO FORMAT (SOURCE)' | 'FORMAT -> LINUX TARGET';
  tone: 'amber' | 'neutral' | 'emerald' | 'blue' | 'purple';
}

/**
 * Computes proportional GPT partition layout and lsblk-style safety rows for
 * interactive disk sizing in Migration Step 6.
 */
export function calculatePartitionPlan(
  totalDriveGb: number,
  requestedLinuxGb: number,
  installMethod: MigrationPlanState['installMethod'],
  currentOsLabel: string,
): {
  rows: SimulatedPartitionRow[];
  effectiveLinuxGb: number;
  remainingSourceGb: number;
} {
  const drive = Math.max(128, Math.round(totalDriveGb));
  const efiGb = 0.5;

  if (installMethod === 'Live USB') {
    return {
      effectiveLinuxGb: 0,
      remainingSourceGb: drive,
      rows: [
        {
          device: 'nvme0n1 (internal)',
          mountOrLabel: `${currentOsLabel} (Untouched)`,
          filesystem: 'NTFS / APFS',
          sizeGb: drive,
          percentWidth: 78,
          action: 'KEEP (DO NOT FORMAT)',
          tone: 'neutral',
        },
        {
          device: 'sda1 (external USB)',
          mountOrLabel: 'LIVE_USB (Read-Only RAM Session)',
          filesystem: 'ISO9660 / FAT32',
          sizeGb: 16,
          percentWidth: 22,
          action: 'NO FORMAT (SOURCE)',
          tone: 'emerald',
        },
      ],
    };
  }

  if (installMethod === 'Virtual Machine') {
    return {
      effectiveLinuxGb: 0,
      remainingSourceGb: drive,
      rows: [
        {
          device: 'host-disk',
          mountOrLabel: `${currentOsLabel} Host Volume + VM Virtual Image`,
          filesystem: 'Host FS (.qcow2 / .vdi)',
          sizeGb: drive,
          percentWidth: 100,
          action: 'KEEP (DO NOT FORMAT)',
          tone: 'blue',
        },
      ],
    };
  }

  if (installMethod === 'Full Clean Install') {
    const rootGb = Math.max(40, Math.min(80, Math.round(drive * 0.22)));
    const homeGb = Math.max(32, Number((drive - efiGb - rootGb).toFixed(1)));
    return {
      effectiveLinuxGb: Math.round(drive - efiGb),
      remainingSourceGb: 0,
      rows: [
        {
          device: 'nvme0n1p1',
          mountOrLabel: '/boot/efi (UEFI ESP)',
          filesystem: 'FAT32',
          sizeGb: efiGb,
          percentWidth: 12,
          action: 'FORMAT -> LINUX TARGET',
          tone: 'amber',
        },
        {
          device: 'nvme0n1p2',
          mountOrLabel: '/ (Root OS)',
          filesystem: 'ext4 / Btrfs',
          sizeGb: rootGb,
          percentWidth: 28,
          action: 'FORMAT -> LINUX TARGET',
          tone: 'blue',
        },
        {
          device: 'nvme0n1p3',
          mountOrLabel: '/home (Personal Data + LUKS)',
          filesystem: 'ext4 / Btrfs (LUKS)',
          sizeGb: homeGb,
          percentWidth: 60,
          action: 'FORMAT -> LINUX TARGET',
          tone: 'purple',
        },
      ],
    };
  }

  const stagingGb = installMethod === 'No-USB Partition Install' ? 10 : 0;
  const maxLinux = Math.max(40, drive - 48 - stagingGb - efiGb);
  const effectiveLinuxGb = Math.max(32, Math.min(Math.round(maxLinux), Math.round(requestedLinuxGb)));
  const remainingSourceGb = Number(Math.max(40, drive - efiGb - stagingGb - effectiveLinuxGb).toFixed(1));

  const pct = (gb: number) => Math.max(12, Math.round((gb / drive) * 100));

  const rows: SimulatedPartitionRow[] = [
    {
      device: 'nvme0n1p1',
      mountOrLabel: '/boot/efi (Shared UEFI ESP)',
      filesystem: 'FAT32',
      sizeGb: efiGb,
      percentWidth: 12,
      action: 'KEEP (DO NOT FORMAT)',
      tone: 'amber',
    },
    {
      device: 'nvme0n1p3',
      mountOrLabel: `${currentOsLabel} (Shrunk Safe)`,
      filesystem: currentOsLabel.includes('macOS') ? 'APFS' : 'NTFS',
      sizeGb: remainingSourceGb,
      percentWidth: pct(remainingSourceGb),
      action: 'KEEP (DO NOT FORMAT)',
      tone: 'neutral',
    },
  ];

  if (installMethod === 'No-USB Partition Install') {
    rows.push({
      device: 'nvme0n1p4',
      mountOrLabel: 'LIVE_ISO (Staging Source)',
      filesystem: 'FAT32',
      sizeGb: stagingGb,
      percentWidth: 16,
      action: 'NO FORMAT (SOURCE)',
      tone: 'emerald',
    });
  }

  rows.push({
    device: installMethod === 'No-USB Partition Install' ? 'nvme0n1p5' : 'nvme0n1p4',
    mountOrLabel: 'Linux Target /',
    filesystem: 'ext4 / Btrfs + zram',
    sizeGb: effectiveLinuxGb,
    percentWidth: pct(effectiveLinuxGb),
    action: 'FORMAT -> LINUX TARGET',
    tone: 'blue',
  });

  return { rows, effectiveLinuxGb, remainingSourceGb };
}

