import type { HardwareComponentSpec } from '../types';

export const COMPONENT_SANDBOX_PROBES: Record<string, string> = {
  pcb: 'lspci -nnk | head -n 6',
  cpu: 'lscpu',
  vrm: 'uname -a && free -h',
  ram: 'free -h',
  gpu: 'lspci -nnk | grep -i amdgpu',
  nvme: 'lsblk -f',
  io: 'lsusb',
  bus: 'dmesg | head -n 5',
};

export const HARDWARE_COMPONENTS: HardwareComponentSpec[] = [
  {
    id: 'pcb',
    name: 'ATX Multi-Layer Motherboard PCB',
    shortLabel: 'ATX PCB',
    subsystem: 'Interconnect & Power Delivery',
    kernelInterface: 'ACPI / PCIe Root Complex (/sys/bus/pci)',
    busPath: 'Copper differential traces, 24-pin ATX power, PCH fabric',
    role: 'Routes high-speed PCIe lanes, DDR5 memory channels, and power rails between every physical device. Linux discovers board topology via ACPI and PCI enumeration at boot.',
    linuxCommand: 'lspci -tv && ls /sys/bus/acpi/devices',
    cameraOffset: [4.8, 3.8, 5.2],
    explodedY: 0,
    anchor: [1.55, 0.22, 1.15],
  },
  {
    id: 'cpu',
    name: 'CPU Package & Integrated Heat Spreader',
    shortLabel: 'CPU Socket',
    subsystem: 'Execution & Privilege Rings',
    kernelInterface: 'x86_64 Ring 0 (Kernel) / Ring 3 (User) + CFS/EEVDF Scheduler',
    busPath: 'L1/L2/L3 cache hierarchy & Direct Media Interface',
    role: 'Executes machine instructions and enforces hardware privilege separation. User apps run in unprivileged Ring 3 and cross into the Linux kernel (Ring 0) via system calls.',
    linuxCommand: 'lscpu && cat /proc/cpuinfo | head -n 20',
    cameraOffset: [2.2, 2.8, 3.2],
    explodedY: 0.72,
    anchor: [-0.35, 0.42, -0.65],
  },
  {
    id: 'vrm',
    name: 'VRM Finned Heatsink & Copper Heatpipes',
    shortLabel: 'VRM Thermal',
    subsystem: 'Power Regulation & Thermal Sensors',
    kernelInterface: 'hwmon & thermal_zone (/sys/class/hwmon)',
    busPath: 'SMBus / I2C telemetry & PWM fan controllers',
    role: 'Steps 12V PSU input down to sub-1.3V CPU core voltage while dissipating heat. Linux exposes real-time voltage, wattage, and temperature telemetry through lm-sensors and hwmon.',
    linuxCommand: 'ls /sys/class/thermal/ && cat /sys/class/hwmon/hwmon0/name',
    cameraOffset: [-2.8, 2.9, 3.4],
    explodedY: 1.05,
    anchor: [-0.35, 0.64, -1.62],
  },
  {
    id: 'ram',
    name: '4x DDR5 DIMM Memory Modules',
    shortLabel: 'DDR5 RAM',
    subsystem: 'Virtual Memory & Page Cache',
    kernelInterface: 'MMU Page Tables, Slab Allocator & /proc/meminfo',
    busPath: 'Dual-channel 64-bit DDR5 memory bus',
    role: 'Holds active processes, kernel structures, and the Linux page cache. Unused RAM is automatically used to cache disk reads so files reopen instantaneously.',
    linuxCommand: 'free -h && cat /proc/meminfo | head -n 12',
    cameraOffset: [3.2, 2.5, 2.6],
    explodedY: 1.15,
    anchor: [1.22, 0.92, -0.68],
  },
  {
    id: 'gpu',
    name: 'Triple-fan PCIe x16 graphics card',
    shortLabel: 'PCIe x16 GPU',
    subsystem: 'Direct Rendering & Display Compositing',
    kernelInterface: 'DRM/KMS (amdgpu / i915 / xe / nvidia) + Mesa Vulkan/OpenGL',
    busPath: 'PCIe Gen4/Gen5 x16 direct CPU lanes',
    role: 'Accelerates 3D rendering, video decode, and Wayland display compositing. Linux splits GPU software into a kernel mode-setting driver (DRM/KMS) and user-space Mesa/Vulkan libraries.',
    linuxCommand: 'lspci -nnk | grep -A3 -E "VGA|3D"',
    cameraOffset: [3.4, 2.4, 4.4],
    explodedY: 1.55,
    anchor: [-1.1, 0.84, 1.46],
  },
  {
    id: 'nvme',
    name: 'M.2 NVMe Solid-State Drive',
    shortLabel: 'M.2 NVMe',
    subsystem: 'Block Storage & VFS',
    kernelInterface: 'nvme block driver -> ext4 / Btrfs -> Virtual File System',
    busPath: 'PCIe x4 NVMe submission & completion queues (DMA)',
    role: 'Stores the operating system, applications, and user files. The Linux NVMe driver transfers blocks directly into RAM via DMA without tying up CPU cycles.',
    linuxCommand: 'lsblk -f && cat /etc/fstab',
    cameraOffset: [2.4, 2.2, 3.0],
    explodedY: 0.9,
    anchor: [0.16, 0.36, 0.34],
  },
  {
    id: 'io',
    name: 'Rear I/O Shroud, NIC & USB Controllers',
    shortLabel: 'Rear I/O',
    subsystem: 'Networking, USB & Audio Peripherals',
    kernelInterface: 'xHCI USB, Netlink/Socket stack, ALSA/PipeWire',
    busPath: 'USB 3.2/USB4, 2.5GbE Ethernet, Wi-Fi/BT M.2 E-Key',
    role: 'Connects external peripherals, audio interfaces, and networks. Kernel subsystems expose unified interfaces so networking tools and PipeWire audio work consistently across vendors.',
    linuxCommand: 'lsusb && ip -brief addr',
    cameraOffset: [-3.8, 2.6, 2.8],
    explodedY: 0.85,
    anchor: [-2.22, 0.92, -0.78],
  },
  {
    id: 'bus',
    name: 'PCIe & Kernel-Bus Signal Pathways',
    shortLabel: 'Signal Bus',
    subsystem: 'Interrupts (IRQ) & DMA Fabric',
    kernelInterface: 'MSI-X Interrupts (/proc/interrupts) & IOMMU',
    busPath: 'High-speed serial lanes linking CPU <-> GPU / NVMe / I/O',
    role: 'Carries hardware interrupts and zero-copy DMA packets between peripherals, RAM, and CPU cores. When an app reads a file, signals traverse these copper lanes before waking the sleeping process.',
    linuxCommand: 'cat /proc/interrupts | head -n 15',
    cameraOffset: [4.2, 3.2, 4.2],
    explodedY: 0.35,
    anchor: [-1.19, 0.19, -0.72],
  },
];

export interface StackLayerSpec {
  id: string;
  level: number;
  name: string;
  space: 'User Space (Ring 3)' | 'Kernel Space (Ring 0)' | 'Hardware Layer';
  summary: string;
  traceEvent: string;
  detail: string;
  command: string;
}

export const MACHINE_STACK_LAYERS: StackLayerSpec[] = [
  {
    id: 'apps',
    level: 7,
    name: 'User Applications',
    space: 'User Space (Ring 3)',
    summary: 'Browsers, code editors, games, and CLI tools running with restricted privileges.',
    traceEvent: 'cat /home/learner/welcome.txt calls openat() via glibc',
    detail:
      'Applications cannot touch disk sectors or memory pages of other apps directly. Instead, they invoke standard C library wrappers that prepare arguments in CPU registers.',
    command: 'strace -e trace=openat,read cat welcome.txt',
  },
  {
    id: 'processes',
    level: 6,
    name: 'Processes, Shells & System Services',
    space: 'User Space (Ring 3)',
    summary: 'systemd (PID 1), Wayland compositor, PipeWire audio, and your Bash shell.',
    traceEvent: 'Process PID 1482 traps into Ring 0 via the x86_64 syscall instruction',
    detail:
      'Each running program is an isolated process with its own virtual address space, file descriptor table, and user/group permission credentials.',
    command: 'ps -ef --forest | head -n 15',
  },
  {
    id: 'kernel',
    level: 5,
    name: 'Linux Kernel Core (VFS, Scheduler, Memory)',
    space: 'Kernel Space (Ring 0)',
    summary: 'Arbitrates CPU time, virtual memory, permissions, and the Virtual File System.',
    traceEvent: 'VFS resolves /home/learner/welcome.txt -> inode #40918 -> checks r-- permissions',
    detail:
      'The VFS layer checks the page cache first. On a cache miss, it translates the path through the ext4/Btrfs driver into logical block addresses and puts PID 1482 to sleep while I/O completes.',
    command: 'uname -a && cat /proc/version',
  },
  {
    id: 'drivers',
    level: 4,
    name: 'Kernel Device Drivers & Subsystems',
    space: 'Kernel Space (Ring 0)',
    summary: 'In-tree drivers (nvme, amdgpu, iwlwifi, snd_hda) translating generic requests to hardware commands.',
    traceEvent: 'nvme.ko builds a 64-byte NVMe Read command and rings the PCIe submission doorbell',
    detail:
      'Most hardware drivers ship directly inside the upstream Linux kernel tree, avoiding manual vendor driver hunting for Intel/AMD platforms, NVMe drives, and standard peripherals.',
    command: 'lsmod | head -n 15',
  },
  {
    id: 'storage',
    level: 3,
    name: 'Storage Controller & NVMe Flash',
    space: 'Hardware Layer',
    summary: 'Persistent NAND flash behind PCIe NVMe queues.',
    traceEvent: 'NVMe controller reads 4 KiB blocks and writes them directly into RAM via PCIe DMA',
    detail:
      'Once the flash controller finishes transferring the file blocks into the designated kernel memory buffer, it fires an MSI-X hardware interrupt back to the CPU.',
    command: 'lsblk -d -o NAME,MODEL,TRAN,SIZE',
  },
  {
    id: 'memory',
    level: 2,
    name: 'DDR5 System Memory (RAM)',
    space: 'Hardware Layer',
    summary: 'Volatile high-bandwidth memory holding active code, buffers, and the page cache.',
    traceEvent: 'DMA populates kernel page cache; kernel copies bytes into user-space buffer',
    detail:
      'Virtual memory pages mapped by the MMU keep each process isolated while allowing shared read-only libraries (like libc) to occupy physical RAM only once.',
    command: 'free -h',
  },
  {
    id: 'cpu',
    level: 1,
    name: 'CPU Cores, MMU & Interrupt Controller',
    space: 'Hardware Layer',
    summary: 'Physical execution units enforcing privilege rings and scheduling interrupts.',
    traceEvent: 'CPU handles MSI-X IRQ -> kernel marks PID 1482 runnable -> sysret returns file bytes to Ring 3',
    detail:
      'The entire round-trip from Ring 3 syscall to NVMe DMA and back to your terminal takes microseconds, orchestrated transparently by the Linux kernel.',
    command: 'lscpu | head -n 12',
  },
];
