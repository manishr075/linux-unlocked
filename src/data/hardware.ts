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
