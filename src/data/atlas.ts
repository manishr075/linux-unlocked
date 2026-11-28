import type { AtlasArticle, AtlasCategory } from '../types';

export const ATLAS_CATEGORIES: AtlasCategory[] = [
  'Fundamentals',
  'OS Architecture',
  'Kernel',
  'Filesystem',
  'Terminal',
  'Shells',
  'Networking',
  'Security',
  'Package Management',
  'Desktop Environments',
  'Distributions',
  'Processes',
  'Permissions',
  'Open-Source Ecosystem',
];

export const ATLAS_ARTICLES: AtlasArticle[] = [
  {
    id: 'atlas-fundamentals-unix-philosophy',
    slug: 'unix-design-principles',
    title: 'Modular Design & The Everything-is-a-File Model',
    category: 'Fundamentals',
    readMinutes: 5,
    summary:
      'Why Linux treats disks, hardware devices, kernel telemetry, and regular documents through one consistent file-oriented interface.',
    toc: [
      { id: 'core-idea', label: 'Core Principle' },
      { id: 'composability', label: 'Small Composable Tools' },
      { id: 'everyday-impact', label: 'Why It Helps You Daily' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'core-idea',
            heading: 'One Simple Pattern Across the Whole System',
            body: [
              'Instead of inventing a completely different control panel for every part of your computer, Linux models almost everything — your documents, system settings, and even live CPU statistics — as readable files inside folders.',
              'Once you learn a handful of simple actions like listing folders or reading a text file, those exact same skills work everywhere from a laptop to a cloud server.',
            ],
          },
          {
            id: 'composability',
            heading: 'Building Blocks That Snap Together',
            body: [
              'Linux favors focused tools that each do one job reliably. Instead of one giant bloated app, you can combine small tools to filter logs, rename dozens of photos, or back up folders cleanly.',
            ],
            code: 'cat /home/learner/welcome.txt\nls -la /home/learner',
          },
          {
            id: 'everyday-impact',
            heading: 'Predictable Troubleshooting',
            body: [
              'Because settings are stored in plain text files rather than opaque binary databases, backing up a configuration or understanding why something changed is straightforward and reversible.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'core-idea',
            heading: 'Uniform Interfaces via File Descriptors',
            body: [
              'Standard input (stdin), standard output (stdout), standard error (stderr), sockets, pipes, and block devices all share the same open/read/write/close lifecycle.',
              'In practice, redirecting output to a file (>) or chaining commands with a pipe (|) works identically whether the source is a text file, a hardware sensor in /sys, or a running log stream.',
            ],
          },
          {
            id: 'composability',
            heading: 'Practical Shell Pipelines',
            body: [
              'Pipelines turn routine maintenance into reproducible one-liners without installing third-party GUI utilities.',
            ],
            code: 'cat /etc/os-release | grep -E "^(NAME|VERSION)="\necho "Snapshot saved" >> notes.txt',
          },
          {
            id: 'everyday-impact',
            heading: 'Human-Readable System State',
            body: [
              'Checking /etc/fstab, /proc/cpuinfo, or /var/log/syslog requires only a text viewer — giving administrators immediate visibility into live machine state.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'core-idea',
            heading: 'POSIX File Descriptors & VFS Dispatch',
            body: [
              'The Linux VFS maps every open resource to an integer file descriptor in the process task_struct file table, dispatching read/write/ioctl operations through struct file_operations function pointers.',
              'Device drivers register character or block nodes in /dev (devtmpfs), while kernel subsystems expose structured runtime telemetry via procfs and sysfs.',
            ],
          },
          {
            id: 'composability',
            heading: 'Zero-Copy Pipes and Redirection',
            body: [
              'Shell pipelines connect adjacent processes via anonymous kernel pipe buffers (pipe2/dup2), enabling streaming data processing with bounded memory overhead.',
            ],
            code: 'ls -l /proc/self/fd\ncat /proc/version',
          },
          {
            id: 'everyday-impact',
            heading: 'Declarative Automation',
            body: [
              'Plain-text configuration in /etc combined with deterministic exit codes (0 for success, non-zero for errors) underpins Ansible, systemd units, and cloud-init.',
            ],
          },
        ],
      },
    },
    keyTakeaways: [
      'Regular files, devices (/dev), and kernel telemetry (/proc, /sys) follow one unified filesystem paradigm.',
      'Plain-text configuration makes backups, version control, and auditing transparent.',
    ],
    relatedIds: ['atlas-filesystem-fhs', 'atlas-terminal-basics'],
    sourceIds: ['gnu-org', 'kernel-org'],
  },
  {
    id: 'atlas-os-arch-boot-sequence',
    slug: 'linux-boot-architecture',
    title: 'How a Linux System Boots: UEFI to Desktop',
    category: 'OS Architecture',
    readMinutes: 6,
    summary:
      'Trace the exact handoff from motherboard firmware to bootloader, Linux kernel, initramfs, systemd (PID 1), and your graphical session.',
    toc: [
      { id: 'firmware', label: 'UEFI Firmware & ESP' },
      { id: 'kernel-initramfs', label: 'Kernel & initramfs' },
      { id: 'systemd-target', label: 'PID 1 & Desktop Session' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'firmware',
            heading: 'Waking Up the Hardware',
            body: [
              'When you press the power button, small software built into your motherboard (UEFI) checks that RAM, CPU, and storage are healthy, then hands control to a bootloader menu such as GRUB or systemd-boot.',
            ],
          },
          {
            id: 'kernel-initramfs',
            heading: 'Loading the Linux Kernel',
            body: [
              'The bootloader loads the Linux kernel and a tiny temporary helper disk (initramfs) into RAM so Linux has the drivers needed to unlock encrypted drives and mount your main storage.',
            ],
          },
          {
            id: 'systemd-target',
            heading: 'Starting Services & Login Screen',
            body: [
              'Once the main drive is ready, Linux starts its first service manager (systemd), which turns on Wi-Fi, audio, and Bluetooth in parallel before presenting your graphical login screen.',
            ],
            code: 'systemd-analyze\nsystemd-analyze blame | head -n 8',
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'firmware',
            heading: 'UEFI, Secure Boot & the EFI System Partition',
            body: [
              'Modern PCs boot via UEFI from a small FAT32 EFI System Partition (ESP, mounted at /boot/efi). Major distributions like Ubuntu, Fedora, and openSUSE sign their shim bootloaders so UEFI Secure Boot works out of the box.',
              'Installing Without a USB Drive (Internal FAT32 Partition Method): Because UEFI natively reads FAT32 partitions on internal drives too, users without a flash drive can shrink ~10 GB in Disk Management or GParted, format that staging volume as FAT32, extract the Linux ISO (or configure GRUB loopback via Grub2Win / /etc/grub.d/40_custom), boot its EFI file, and install onto a separate ext4/Btrfs partition—keeping the active FAT32 staging partition untouched until reboot.',
            ],
          },
          {
            id: 'kernel-initramfs',
            heading: 'Why initramfs Exists',
            body: [
              'If your root partition uses LUKS full-disk encryption, LVM, or Btrfs RAID, the kernel needs helper scripts before it can mount /. initramfs provides a miniature root environment in RAM to prompt for your passphrase and pivot to the real root filesystem.',
            ],
          },
          {
            id: 'systemd-target',
            heading: 'Parallel Initialization with systemd',
            body: [
              'systemd (PID 1) reads dependency targets (like graphical.target) and launches networking, udev, PipeWire, and your display manager (GDM or SDDM) concurrently.',
            ],
            code: 'systemctl get-default\nls /boot/efi/EFI',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'firmware',
            heading: 'EFI Stub, Shim Verification & GPT Partitioning',
            body: [
              'UEFI firmware reads NVRAM BootOrder variables pointing to PE/COFF executables on the GPT ESP. shim.efi verifies grubx64.efi or Unified Kernel Images (UKIs) via MOK/Microsoft UEFI CA keys.',
            ],
          },
          {
            id: 'kernel-initramfs',
            heading: 'Decompression, start_kernel() & pivot_root',
            body: [
              'The kernel decompresses into physical memory, initializes paging, ACPI/PCI enumeration, and unpacks the compressed cpio initramfs into rootfs (tmpfs). After mounting the real root device, switch_root hands PID 1 execution to /sbin/init.',
            ],
          },
          {
            id: 'systemd-target',
            heading: 'Socket Activation & cgroups v2 Supervision',
            body: [
              'systemd creates cgroup slices (/system.slice, /user.slice), binds listening sockets ahead of daemon readiness, and transitions cleanly into multi-user.target or graphical.target.',
            ],
            code: 'cat /proc/cmdline\nsystemd-analyze critical-chain',
          },
        ],
      },
    },
    keyTakeaways: [
      'UEFI -> Bootloader -> Kernel + initramfs -> systemd (PID 1) -> Display Manager.',
      'Dual-booting safely requires understanding the shared EFI System Partition and BitLocker/Secure Boot.',
    ],
    relatedIds: ['atlas-kernel-subsystems', 'atlas-processes-systemd'],
    sourceIds: ['systemd-io', 'arch-wiki', 'kernel-org'],
  },
  {
    id: 'atlas-kernel-subsystems',
    slug: 'kernel-subsystems-and-syscalls',
    title: 'Kernel Subsystems, System Calls & Ring 0 Isolation',
    category: 'Kernel',
    readMinutes: 7,
    summary:
      'Inside the privileged boundary that arbitrates CPU scheduling, virtual memory, storage drivers, and hardware interrupts.',
    toc: [
      { id: 'rings', label: 'Privilege Rings' },
      { id: 'subsystems', label: 'Five Core Subsystems' },
      { id: 'telemetry', label: 'Inspecting Kernel State' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'rings',
            heading: 'Why Apps Cannot Touch Hardware Directly',
            body: [
              'Your processor enforces a safety wall between regular apps and the kernel. Apps ask politely for files or network access; the kernel verifies permissions and carries out the work safely.',
            ],
          },
          {
            id: 'subsystems',
            heading: 'What the Kernel Manages',
            body: [
              'The kernel splits into five teams: CPU scheduling, memory management, filesystems, networking, and device drivers for your GPU, Wi-Fi, audio, and SSD.',
            ],
          },
          {
            id: 'telemetry',
            heading: 'Checking Your Kernel Version',
            body: [
              'You can inspect the active kernel build anytime without administrator privileges.',
            ],
            code: 'uname -a\ncat /proc/version',
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'rings',
            heading: 'Ring 3 vs Ring 0 Boundaries',
            body: [
              'User programs execute in Ring 3 and cross into Ring 0 via syscalls (openat, read, write, clone, socket). If a user program crashes, Ring 0 stays untouched.',
            ],
          },
          {
            id: 'subsystems',
            heading: 'Hardware Enablement & Kernel Releases',
            body: [
              'New laptops with recently released Wi-Fi chipsets or AMD/Intel GPUs benefit from newer kernels (6.8+, 6.11+, etc.) that contain updated in-tree firmware hooks and power-management patches.',
            ],
          },
          {
            id: 'telemetry',
            heading: 'Diagnosing Drivers with lspci and dmesg',
            body: [
              'When checking hardware support on a Live USB, inspect which kernel module bound to each PCI device.',
            ],
            code: 'lspci -nnk\nlsmod | head -n 15',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'rings',
            heading: 'Syscall Entry, KPTI & Interrupt Context',
            body: [
              'x86_64 transitions into Ring 0 via the SYSCALL MSR vector (entry_SYSCALL_64), isolating kernel page tables (KPTI) against speculative execution leaks. Interrupt handlers divide work into minimal top-halves and deferred softirqs/threaded IRQs.',
            ],
          },
          {
            id: 'subsystems',
            heading: 'EEVDF, Slab Allocator, VFS, DRM/KMS & Netstack',
            body: [
              'The EEVDF scheduler balances latency-sensitive interactive tasks against batch throughput; SLUB allocates kernel structs efficiently; DRM/KMS exposes atomic display mode-setting and GPU command submission.',
            ],
          },
          {
            id: 'telemetry',
            heading: 'Runtime Tuning with sysctl & /proc',
            body: [
              'Kernel parameters under /proc/sys can be queried or tuned dynamically without recompiling.',
            ],
            code: 'sysctl vm.swappiness\ncat /proc/interrupts | head -n 10',
          },
        ],
      },
    },
    keyTakeaways: [
      'Hardware privilege rings protect OS stability from buggy applications.',
      'Most Linux drivers live directly inside the mainline kernel tree.',
    ],
    relatedIds: ['atlas-os-arch-boot-sequence', 'atlas-processes-systemd'],
    sourceIds: ['kernel-org', 'arch-wiki'],
  },
  {
    id: 'atlas-filesystem-fhs',
    slug: 'filesystem-hierarchy-standard',
    title: 'The Filesystem Hierarchy Standard (FHS) Explained',
    category: 'Filesystem',
    readMinutes: 5,
    summary:
      'A clear map of /, /home, /etc, /usr, /var, /proc, /sys, and /dev so you always know where files belong.',
    toc: [
      { id: 'map', label: 'Key Directories' },
      { id: 'virtual', label: 'Virtual Directories (/proc & /sys)' },
      { id: 'mounts', label: 'Mounting Drives' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'map',
            heading: 'Where Everything Lives',
            body: [
              '/home is your personal folder (Documents, Downloads, Desktop). /etc stores system settings. /usr holds installed programs. /tmp holds temporary scratch files cleared on reboot.',
            ],
          },
          {
            id: 'virtual',
            heading: 'Live System Windows',
            body: [
              'Folders like /proc and /sys do not actually occupy space on your SSD — the Linux kernel generates them live in memory so you can read CPU specs and temperatures like normal text files.',
            ],
            code: 'ls /\ncat /proc/cpuinfo | head -n 6',
          },
          {
            id: 'mounts',
            heading: 'No C: or D: Drive Letters',
            body: [
              'Plugging in an external USB drive simply makes it appear as a folder inside /media or /run/media.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'map',
            heading: 'Separating User Data from System Files',
            body: [
              'Keeping personal data and dotfiles (~/.config, ~/.local) inside /home/<user> makes backups clean: backing up /home preserves your entire digital life.',
            ],
          },
          {
            id: 'virtual',
            heading: 'Inspecting /etc, /var/log, and /proc',
            body: [
              'Configuration lives in /etc (e.g., /etc/fstab, /etc/hosts), logs and caches live in /var, and volatile runtime sockets live in /run.',
            ],
            code: 'cat /etc/fstab\nls -la /home/learner',
          },
          {
            id: 'mounts',
            heading: 'ext4 vs Btrfs Mount Layouts',
            body: [
              'Btrfs commonly mounts subvolumes (@ for /, @home for /home) from a single partition, sharing free space dynamically while allowing independent snapshots.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'map',
            heading: 'UsrMerge & Modern FHS Layout',
            body: [
              'Modern distributions implement UsrMerge, symlinking /bin -> /usr/bin and /lib -> /usr/lib so the immutable vendor OS cleanly occupies /usr while host state occupies /etc and /var.',
            ],
          },
          {
            id: 'virtual',
            heading: 'Pseudo-Filesystems: procfs, sysfs, tmpfs, devtmpfs',
            body: [
              'mount -t reveals multiple kernel-backed filesystems coexisting seamlessly inside the VFS mount table.',
            ],
            code: 'findmnt --real\ncat /proc/mounts | head -n 8',
          },
          {
            id: 'mounts',
            heading: 'UUID Mounting & nofail Options',
            body: [
              'Using UUID= entries in /etc/fstab with nofail for secondary drives prevents boot hangs if an external disk is disconnected.',
            ],
          },
        ],
      },
    },
    keyTakeaways: [
      'Your personal files and dotfiles live cleanly in /home/<username>.',
      '/etc holds plain-text config, /var holds variable data/logs, and /proc exposes live kernel data.',
    ],
    relatedIds: ['atlas-permissions-model', 'atlas-fundamentals-unix-philosophy'],
    sourceIds: ['kernel-org', 'fedora-docs', 'arch-wiki'],
  },
  {
    id: 'atlas-terminal-basics',
    slug: 'essential-terminal-navigation',
    title: 'Essential Terminal Commands & Mental Model',
    category: 'Terminal',
    readMinutes: 5,
    summary:
      'Master the 12 core commands that unlock fast navigation, file inspection, and safe automation in any Linux terminal.',
    toc: [
      { id: 'anatomy', label: 'Command Anatomy' },
      { id: 'navigation', label: 'Navigation & Files' },
      { id: 'redirection', label: 'Redirection & Safety' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'anatomy',
            heading: 'Command + Options + Target',
            body: [
              'Almost every Linux command follows one predictable sentence structure: what action to perform (ls), optional flags modifying it (-la), and the target folder or file (/home/learner).',
            ],
          },
          {
            id: 'navigation',
            heading: 'Your Everyday Starter Kit',
            body: [
              'pwd tells you where you are, ls shows what is inside, cd moves between folders, cat reads text files, and mkdir creates new folders.',
            ],
            code: 'pwd\nls -la\ncat welcome.txt',
          },
          {
            id: 'redirection',
            heading: 'Saving Output to Files',
            body: [
              'The > symbol writes command output into a file, and >> appends to the end without erasing existing lines.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'anatomy',
            heading: 'Short Flags, Long Flags & Tab Completion',
            body: [
              'Press Tab while typing commands or paths to autocomplete accurately and avoid typos. Use ArrowUp and ArrowDown to recall previous commands from history.',
            ],
          },
          {
            id: 'navigation',
            heading: 'Relative vs Absolute Paths',
            body: [
              'Paths beginning with / start from the root directory (absolute). Paths like Documents/notes.txt or ../projects are relative to your current working directory.',
            ],
            code: 'mkdir -p projects/demo\necho "Ready" > projects/demo/status.txt\ntree projects',
          },
          {
            id: 'redirection',
            heading: 'Respecting rm (No Recycle Bin)',
            body: [
              'Unlike graphical file managers, terminal rm permanently unlinks files immediately — always double-check paths before running rm -r.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'anatomy',
            heading: 'PATH Resolution, Builtins & Exit Status',
            body: [
              'When you press Enter, the shell checks aliases, functions, builtins (like cd and pwd), and then searches $PATH directories to fork() and execve() the matching ELF binary.',
            ],
          },
          {
            id: 'navigation',
            heading: 'Globbing & Quoting Rules',
            body: [
              'Single quotes prevent variable expansion; double quotes preserve whitespace while expanding $VARS; unquoted * expands matching directory entries before invoking the target binary.',
            ],
            code: 'echo "$USER in $(pwd)"\nls -la /etc/os-release',
          },
          {
            id: 'redirection',
            heading: 'File Descriptors 0, 1, and 2',
            body: [
              '2>&1 merges stderr (FD 2) into stdout (FD 1) for complete logging in scripts and cron/systemd jobs.',
            ],
          },
        ],
      },
    },
    keyTakeaways: [
      'Learn pwd, ls, cd, cat, mkdir, cp, mv, and rm — they cover 80% of daily terminal tasks.',
      'Practice safely in our in-memory Terminal Playground before touching real files.',
    ],
    relatedIds: ['atlas-shells-bash-zsh', 'atlas-filesystem-fhs'],
    sourceIds: ['gnu-org', 'arch-wiki'],
  },
  {
    id: 'atlas-shells-bash-zsh',
    slug: 'shells-bash-zsh-fish',
    title: 'Shells Explained: Bash, Zsh, Fish & Environment Variables',
    category: 'Shells',
    readMinutes: 4,
    summary:
      'Understand the difference between a terminal emulator and a shell, how .bashrc works, and how environment variables shape sessions.',
    toc: [
      { id: 'terminal-vs-shell', label: 'Terminal vs Shell' },
      { id: 'startup-files', label: 'Startup Config (.bashrc)' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'terminal-vs-shell',
            heading: 'The Window vs. The Interpreter',
            body: [
              'The Terminal app is just the window that displays text and captures your keyboard. The Shell (usually Bash) is the program running inside that window that reads your commands and executes them.',
            ],
          },
          {
            id: 'startup-files',
            heading: 'Customizing Your Shell',
            body: [
              'Hidden dotfiles like ~/.bashrc save your personal shortcuts (aliases) and prompt styling every time you open a new terminal.',
            ],
            code: 'cat /home/learner/.bashrc',
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'terminal-vs-shell',
            heading: 'Choosing Between Bash, Zsh, and Fish',
            body: [
              'Bash is the universal default on nearly every Linux server and script. Zsh adds richer completion and plugin frameworks, while Fish offers friendly autosuggestions out of the box (though Fish syntax is not strictly POSIX-compatible).',
            ],
          },
          {
            id: 'startup-files',
            heading: 'PATH and Environment Variables',
            body: [
              'Environment variables like $HOME, $USER, $EDITOR, and $PATH tell programs where your tools and preferences live.',
            ],
            code: 'echo $SHELL\necho $PATH',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'terminal-vs-shell',
            heading: 'PTY Pair & POSIX Shell Portability',
            body: [
              'Terminal emulators communicate with the shell over a pseudo-terminal (PTY) master/slave pair (/dev/pts/*). System scripts target #!/bin/sh (often dash) for fast POSIX execution, while interactive shells use readline/zle line editing.',
            ],
          },
          {
            id: 'startup-files',
            heading: 'Login vs Interactive Non-Login Sourcing Order',
            body: [
              'Login shells read /etc/profile and ~/.bash_profile; interactive non-login shells read ~/.bashrc. Exporting variables via ~/.profile ensures graphical Wayland sessions inherit them too.',
            ],
            code: 'env | sort | head -n 10',
          },
        ],
      },
    },
    keyTakeaways: [
      'Terminal emulator = display window; Shell (Bash/Zsh/Fish) = command interpreter.',
      'POSIX sh/Bash knowledge transfers seamlessly across every Linux distribution and container.',
    ],
    relatedIds: ['atlas-terminal-basics', 'atlas-processes-systemd'],
    sourceIds: ['gnu-org', 'arch-wiki'],
  },
  {
    id: 'atlas-networking-stack',
    slug: 'linux-networking-essentials',
    title: 'Linux Networking: Interfaces, DNS, Firewalls & SSH',
    category: 'Networking',
    readMinutes: 6,
    summary:
      'How NetworkManager, iproute2, systemd-resolved, nftables, and OpenSSH manage connectivity cleanly on desktop and server.',
    toc: [
      { id: 'interfaces', label: 'Network Interfaces' },
      { id: 'diagnostics', label: 'Everyday Diagnostics' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'interfaces',
            heading: 'Automatic Wi-Fi & Ethernet Management',
            body: [
              'Desktop Linux uses NetworkManager to handle Wi-Fi passwords, VPN profiles, Ethernet, and mobile hotspots directly from your system tray settings.',
            ],
          },
          {
            id: 'diagnostics',
            heading: 'Checking Connection Status',
            body: [
              'Quick tools let you verify your IP address, test internet reachability, or check Wi-Fi signal strength in seconds.',
            ],
            code: 'ip -brief addr\nping -c 3 1.1.1.1',
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'interfaces',
            heading: 'iproute2, nmcli & Firewalls',
            body: [
              'Modern Linux replaces deprecated ifconfig/netstat with ip and ss. For desktop firewalls, UFW (Ubuntu/Mint) and firewalld (Fedora/openSUSE) provide simple allow/deny rules over kernel nftables.',
            ],
          },
          {
            id: 'diagnostics',
            heading: 'Encrypted Remote Access with OpenSSH',
            body: [
              'Using Ed25519 SSH keys instead of passwords gives fast, cryptographically strong access to remote servers and Git repositories.',
            ],
            code: 'ss -tulnp\nssh-keygen -t ed25519',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'interfaces',
            heading: 'Netlink, Predictable Interface Naming & nftables',
            body: [
              'systemd-udevd assigns deterministic interface names (enp3s0, wlp2s0) from PCI topology. Netfilter/nftables processes packets across ingress, prerouting, input, forward, and output hooks.',
            ],
          },
          {
            id: 'diagnostics',
            heading: 'Network Namespaces & WireGuard In-Kernel VPN',
            body: [
              'WireGuard runs directly inside the mainline Linux kernel for minimal-latency roaming VPN tunnels, while network namespaces isolate virtual bridge/veth interfaces for containers.',
            ],
            code: 'ip route show\nresolvectl status',
          },
        ],
      },
    },
    keyTakeaways: [
      'Use ip and ss instead of legacy ifconfig/netstat tools.',
      'WireGuard and nftables are built directly into modern Linux kernels.',
    ],
    relatedIds: ['atlas-security-hardening', 'atlas-kernel-subsystems'],
    sourceIds: ['kernel-org', 'arch-wiki', 'fedora-docs'],
  },
  {
    id: 'atlas-security-hardening',
    slug: 'linux-security-architecture',
    title: 'Linux Security Model: Least Privilege, LUKS, AppArmor & SELinux',
    category: 'Security',
    readMinutes: 6,
    summary:
      'Why Linux resists common malware patterns through privilege separation, signed repositories, full-disk encryption, and Mandatory Access Control.',
    toc: [
      { id: 'least-privilege', label: 'Standard User vs sudo' },
      { id: 'encryption-mac', label: 'LUKS Encryption & Sandboxing' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'least-privilege',
            heading: 'Why Linux Asks for Your Password Before System Changes',
            body: [
              'Your everyday account does not have permission to alter system files. Only when you intentionally authorize an administrative action (via sudo or a graphical prompt) does Linux grant temporary elevation.',
            ],
          },
          {
            id: 'encryption-mac',
            heading: 'Protecting Laptops with Disk Encryption',
            body: [
              'Enabling full-disk encryption (LUKS) during installation ensures that if a laptop is ever lost or stolen, nobody can read your files without your boot passphrase.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'least-privilege',
            heading: 'Signed Repositories & Minimal Attack Surface',
            body: [
              'Installing software from official repositories and verified Flathub apps eliminates the largest source of consumer malware: Trojanized installers downloaded from search ads.',
            ],
          },
          {
            id: 'encryption-mac',
            heading: 'AppArmor, SELinux & Flatpak Permissions',
            body: [
              'Ubuntu/Debian/openSUSE confine sensitive apps with AppArmor profiles, while Fedora enforces strict SELinux policies. You can also fine-tune Flatpak app permissions (camera, home folder access) visually with Flatseal.',
            ],
            code: 'sudo ufw status\nsudo fwupdmgr get-updates',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'least-privilege',
            heading: 'POSIX Capabilities & Polkit Authorization',
            body: [
              'Rather than granting monolithic root (UID 0), Linux splits privileges into fine-grained capabilities (CAP_NET_BIND_SERVICE, CAP_SYS_ADMIN) and mediates desktop admin actions through Polkit rules.',
            ],
          },
          {
            id: 'encryption-mac',
            heading: 'dm-crypt/LUKS2, LSM Hooks & seccomp-bpf',
            body: [
              'LUKS2 combines Argon2id key derivation with AES-XTS block encryption at the device-mapper layer. Linux Security Modules (SELinux/AppArmor) enforce Mandatory Access Control inside kernel hooks even if a daemon is compromised.',
            ],
            code: 'getenforce 2>/dev/null || aa-status 2>/dev/null || echo "Check active LSM"',
          },
        ],
      },
    },
    keyTakeaways: [
      'No OS is magically invulnerable — Linux security rests on least privilege, signed repos, and timely updates.',
      'Use LUKS full-disk encryption on laptops and verify firmware updates with fwupd.',
    ],
    relatedIds: ['atlas-permissions-model', 'atlas-package-management'],
    sourceIds: ['fedora-docs', 'fwupd-lvfs', 'flatpak-docs'],
  },
  {
    id: 'atlas-package-management',
    slug: 'package-managers-and-flatpak',
    title: 'APT, DNF, Pacman, Zypper & Flatpak Compared',
    category: 'Package Management',
    readMinutes: 5,
    summary:
      'Side-by-side guide to native distribution repositories versus universal sandboxed formats like Flatpak and AppImage.',
    toc: [
      { id: 'native', label: 'Native Package Managers' },
      { id: 'universal', label: 'Flatpak, Snap & AppImage' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'native',
            heading: 'Built-In App Stores Powered by Package Managers',
            body: [
              'Behind GNOME Software, KDE Discover, or Mint’s Software Manager sits a reliable package manager keeping apps and security patches synchronized.',
            ],
          },
          {
            id: 'universal',
            heading: 'Flatpak: Fresh Apps on Any Distro',
            body: [
              'Flatpak lets you install the latest Firefox, OBS, or Discord directly from Flathub without waiting for your distribution’s next major release.',
            ],
            code: 'flatpak update',
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'native',
            heading: 'Command Cheat Sheet Across Families',
            body: [
              'Debian/Ubuntu/Mint use apt; Fedora uses dnf; openSUSE uses zypper; Arch uses pacman. Every one supports search, install, remove, and full system upgrade.',
            ],
            code: 'sudo apt update && sudo apt upgrade\nsudo dnf upgrade\nsudo pacman -Syu',
          },
          {
            id: 'universal',
            heading: 'Trade-offs of Flatpak vs Snap vs AppImage',
            body: [
              'Flatpak uses decentralized remotes (Flathub) with clean deduplicated runtimes; Snap is tightly integrated into Ubuntu with automatic background updates and CLI/server support; AppImage provides portable single-file executables without an installer.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'native',
            heading: 'libsolv, Transaction Hooks & Delta Metadata',
            body: [
              'DNF5 and Zypper share libsolv for SAT-based dependency resolution, while Pacman streams zstd-compressed archives with alpm hooks for initramfs regeneration.',
            ],
          },
          {
            id: 'universal',
            heading: 'OSTree Content Addressing & Bubblewrap Isolation',
            body: [
              'Flatpak stores commits in an OSTree repo under /var/lib/flatpak and spawns isolated user/mount namespaces with xdg-desktop-portal mediation.',
            ],
            code: 'flatpak list --app --columns=application,version,origin',
          },
        ],
      },
    },
    keyTakeaways: [
      'Prefer official repositories and verified Flathub packages over unverified third-party scripts.',
      'Flatpak decouples desktop app freshness from base OS stability.',
    ],
    relatedIds: ['atlas-distributions-guide', 'atlas-security-hardening'],
    sourceIds: ['flatpak-docs', 'debian-org', 'fedora-docs'],
  },
  {
    id: 'atlas-desktop-environments',
    slug: 'desktop-environments-and-wayland',
    title: 'GNOME, KDE Plasma, Cinnamon, XFCE & Wayland Architecture',
    category: 'Desktop Environments',
    readMinutes: 5,
    summary:
      'Choose a desktop interface that fits your workflow and understand how Wayland and PipeWire modernize Linux graphics and audio.',
    toc: [
      { id: 'choices', label: 'Four Flagship Desktops' },
      { id: 'wayland', label: 'Wayland & PipeWire' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'choices',
            heading: 'Matching a Desktop to Your Habits',
            body: [
              'Pick Cinnamon or KDE Plasma if you love a familiar bottom taskbar and system tray. Pick GNOME for a clean, gesture-driven workspace overview. Pick XFCE for maximum speed on older computers.',
            ],
          },
          {
            id: 'wayland',
            heading: 'Smooth Display & Modern Audio',
            body: [
              'Modern Linux desktops pair Wayland (for crisp scaling and tear-free windows) with PipeWire (for low-latency Bluetooth headphones, microphones, and studio audio).',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'choices',
            heading: 'Memory Footprint & Feature Trade-offs',
            body: [
              'KDE Plasma 6 offers rich customization and fractional scaling without heavy bloat (~700–900 MB idle). GNOME excels at keyboard-first consistency and touchpad gestures (~900 MB–1.1 GB idle). XFCE stays lean under 550 MB.',
            ],
          },
          {
            id: 'wayland',
            heading: 'XWayland Compatibility for Legacy Apps',
            body: [
              'Older X11 apps and games run transparently inside a Wayland session through XWayland, giving you Wayland’s security without breaking older software.',
            ],
            code: 'echo "$XDG_CURRENT_DESKTOP on $XDG_SESSION_TYPE"',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'choices',
            heading: 'Mutter, KWin, wlroots & Toolkit Stacks',
            body: [
              'GNOME relies on Mutter + GTK4/Libadwaita; KDE relies on KWin + Qt6/Kirigami; tiling compositors like Sway and Hyprland build on wlroots or custom DRM/KMS Wayland libraries.',
            ],
          },
          {
            id: 'wayland',
            heading: 'DMA-BUF Zero-Copy & Explicit Sync',
            body: [
              'Modern Mesa and NVIDIA 555+ drivers implement Wayland explicit synchronization (linux-drm-syncobj-v1), resolving historical frame-pacing flicker in hardware-accelerated apps and games.',
            ],
          },
        ],
      },
    },
    keyTakeaways: [
      'Your desktop environment is completely separate from the Linux kernel.',
      'Wayland + PipeWire are the modern defaults across Fedora, Ubuntu, and openSUSE.',
    ],
    relatedIds: ['atlas-distributions-guide', 'atlas-package-management'],
    sourceIds: ['freedesktop', 'fedora-docs', 'arch-wiki'],
  },
  {
    id: 'atlas-distributions-guide',
    slug: 'understanding-distro-families',
    title: 'Distribution Families, Release Models & Choosing Without Regret',
    category: 'Distributions',
    readMinutes: 5,
    summary:
      'How Debian, Fedora, Arch, and openSUSE differ in release cadence, governance, and maintenance effort.',
    toc: [
      { id: 'families', label: 'Core Families' },
      { id: 'cadence', label: 'LTS vs Point vs Rolling' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'families',
            heading: 'You Cannot Pick Wrong Among Mainstream Distros',
            body: [
              'Ubuntu, Linux Mint, Fedora Workstation, and Zorin OS all share the same core Linux apps and strong beginner documentation. Start with whichever feels clearest to you.',
            ],
          },
          {
            id: 'cadence',
            heading: 'Predictable vs Always-Newest Updates',
            body: [
              'LTS releases stay calm and unchanged for years while receiving security updates. Semi-annual or rolling releases bring newer hardware support and features sooner.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'families',
            heading: 'Governance & Ecosystem Fit',
            body: [
              'Debian is 100% community-governed; Fedora is sponsored by Red Hat with strong upstream innovation; Ubuntu is backed by Canonical with commercial LTS support; Arch is minimalist and user-driven.',
            ],
          },
          {
            id: 'cadence',
            heading: 'Matching Cadence to Hardware Age',
            body: [
              'If your laptop or GPU launched in the last 6–12 months, Fedora or openSUSE Tumbleweed often provides smoother day-one hardware support than a 2-year-old Debian Stable kernel.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'families',
            heading: 'Upstream Packaging Policies & Security Advisories',
            body: [
              'Compare CVE backport SLAs, default MAC frameworks (SELinux vs AppArmor), and filesystem/snapshot tooling (Snapper on openSUSE vs Timeshift on Mint).',
            ],
          },
          {
            id: 'cadence',
            heading: 'Atomic / Image-Based Distributions',
            body: [
              'Fedora Silverblue/Kinoite and Universal Blue images decouple the immutable base OS from containerized dev environments (Toolbx/Distrobox) and Flatpak user apps.',
            ],
          },
        ],
      },
    },
    keyTakeaways: [
      'Match release cadence to hardware age and your appetite for change.',
      'All major distributions run the same core applications via native packages and Flathub.',
    ],
    relatedIds: ['atlas-package-management', 'atlas-desktop-environments'],
    sourceIds: ['debian-org', 'fedora-docs', 'ubuntu-docs', 'arch-wiki'],
  },
  {
    id: 'atlas-processes-systemd',
    slug: 'processes-signals-and-systemd',
    title: 'Processes, PIDs, Signals & systemd Service Management',
    category: 'Processes',
    readMinutes: 5,
    summary:
      'How Linux launches programs, isolates tasks with PIDs, manages background daemons with systemd, and handles graceful shutdown signals.',
    toc: [
      { id: 'pids', label: 'Process Tree & PID 1' },
      { id: 'signals', label: 'Signals (SIGTERM vs SIGKILL)' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'pids',
            heading: 'Every Running App Has an ID',
            body: [
              'Every open program and background service gets a unique Process ID (PID). All processes descend in a family tree from PID 1 (systemd).',
            ],
          },
          {
            id: 'signals',
            heading: 'Asking an App to Close Cleanly',
            body: [
              'Linux lets you ask a frozen app to save and exit politely (SIGTERM) before forcefully stopping it (SIGKILL) as a last resort.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'pids',
            heading: 'Inspecting Processes & Services',
            body: [
              'Use top/htop/btop or System Monitor to inspect CPU and RAM consumers, and systemctl to start, stop, enable, or inspect background services.',
            ],
            code: 'ps aux | head -n 10\nsystemctl status NetworkManager',
          },
          {
            id: 'signals',
            heading: 'Ctrl+C (SIGINT), SIGTERM & SIGKILL',
            body: [
              'Pressing Ctrl+C in a terminal sends SIGINT. kill <PID> sends SIGTERM (15) allowing cleanup; kill -9 <PID> sends SIGKILL (9) directly to the kernel.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'pids',
            heading: 'fork/clone/execve, Zombie Reaping & cgroups v2',
            body: [
              'Processes spawn via clone() with copy-on-write page tables. Terminated children briefly remain zombies until their parent calls waitpid(); orphaned processes are reparented to PID 1 or a subreaper.',
            ],
          },
          {
            id: 'signals',
            heading: 'systemd Unit Dependencies & journald',
            body: [
              'Declarative .service unit files specify Restart=on-failure, MemoryMax=, ProtectSystem=strict, and PrivateTmp=true for hardened daemon supervision.',
            ],
            code: 'journalctl -p err -b --no-pager | tail -n 10',
          },
        ],
      },
    },
    keyTakeaways: [
      'PID 1 (systemd) anchors the entire Linux process hierarchy.',
      'Prefer SIGTERM (graceful) before resorting to SIGKILL (-9).',
    ],
    relatedIds: ['atlas-os-arch-boot-sequence', 'atlas-kernel-subsystems'],
    sourceIds: ['systemd-io', 'kernel-org'],
  },
  {
    id: 'atlas-permissions-model',
    slug: 'users-groups-and-permissions',
    title: 'Users, Groups & POSIX File Permissions (rwx / chmod)',
    category: 'Permissions',
    readMinutes: 5,
    summary:
      'Decode -rwxr-xr-x in 30 seconds and understand how owner, group, and other permissions protect multi-user Linux systems.',
    toc: [
      { id: 'triads', label: 'Owner, Group & Other' },
      { id: 'octal', label: 'Reading Symbolic & Octal Modes' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'triads',
            heading: 'Three Permission Tiers for Every File',
            body: [
              'Every file and folder tracks three rights — Read (r), Write (w), and Execute (x) — across three audiences: the Owner (you), a Group, and Others.',
            ],
          },
          {
            id: 'octal',
            heading: 'Why Scripts Need Execute Permission',
            body: [
              'Downloaded files cannot accidentally run as programs on Linux until you explicitly mark them executable, adding a natural barrier against drive-by malware.',
            ],
            code: 'ls -l /home/learner/welcome.txt',
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'triads',
            heading: 'Decoding -rw-r--r-- and drwxr-xr-x',
            body: [
              'The first character shows type (- for file, d for directory). The next nine split into three triples: owner (rw-), group (r--), and others (r--).',
            ],
          },
          {
            id: 'octal',
            heading: 'Using chmod Safely',
            body: [
              'Each bit has a numeric value: r=4, w=2, x=1. Common modes are 644 (normal files), 755 (folders/scripts), and 600 (private SSH keys).',
            ],
            code: 'chmod 600 ~/.ssh/id_ed25519\nchmod +x script.sh',
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'triads',
            heading: 'UID/GID Mapping, umask & Special Bits',
            body: [
              'The kernel evaluates permissions strictly by numeric UID/GID (not usernames). Special mode bits include setuid (4xxx), setgid (2xxx, inheriting group ownership on directories), and the sticky bit (1xxx on /tmp preventing cross-user deletion).',
            ],
          },
          {
            id: 'octal',
            heading: 'POSIX ACLs & Extended Attributes',
            body: [
              'When standard owner/group/other triples are too coarse, setfacl/getfacl attach fine-grained per-user Access Control Lists directly to inode xattrs.',
            ],
            code: 'id\numask',
          },
        ],
      },
    },
    keyTakeaways: [
      'r=4, w=2, x=1 across Owner, Group, and Other.',
      'Downloaded files are non-executable by default until explicitly permitted.',
    ],
    relatedIds: ['atlas-filesystem-fhs', 'atlas-security-hardening'],
    sourceIds: ['gnu-org', 'arch-wiki'],
  },
  {
    id: 'atlas-opensource-ecosystem',
    slug: 'open-source-licenses-and-standards',
    title: 'Open-Source Governance, Licenses & Open Standards',
    category: 'Open-Source Ecosystem',
    readMinutes: 5,
    summary:
      'How GPL, MIT, Apache 2.0, freedesktop.org, and the Linux Foundation sustain decades of collaborative engineering.',
    toc: [
      { id: 'licenses', label: 'Understanding Licenses' },
      { id: 'standards', label: 'Why Open Standards Matter' },
    ],
    depths: {
      beginner: {
        sections: [
          {
            id: 'licenses',
            heading: 'Legal Guarantees Protecting Your Freedom',
            body: [
              'Open-source licenses ensure that Linux cannot be locked behind a paywall or hidden from security auditors. Anyone can study, share, and improve the software.',
            ],
          },
          {
            id: 'standards',
            heading: 'Keeping Your Files Yours Forever',
            body: [
              'Open standards like Markdown, OpenDocument, SVG, and standard video/audio codecs ensure your documents remain readable without relying on a single vendor.',
            ],
          },
        ],
      },
      practical: {
        sections: [
          {
            id: 'licenses',
            heading: 'Copyleft vs Permissive Ecosystems',
            body: [
              'GPLv2/GPLv3 preserve reciprocal sharing (Linux kernel, GCC, GIMP), while MIT/BSD/Apache 2.0 prioritize maximal commercial and open reuse (Mesa, LLVM, Wayland, Rust).',
            ],
          },
          {
            id: 'standards',
            heading: 'freedesktop.org Cross-Desktop Glue',
            body: [
              'Because GNOME, KDE, and independent apps implement shared XDG specifications (desktop entries, icons, portals, D-Bus), apps integrate cleanly across distributions.',
            ],
          },
        ],
      },
      technical: {
        sections: [
          {
            id: 'licenses',
            heading: 'SPDX Identifiers, DCO Sign-Off & Patent Grants',
            body: [
              'Kernel patches include Developer Certificate of Origin (Signed-off-by) lines and SPDX-License-Identifier headers to maintain clean provenance across thousands of contributors.',
            ],
          },
          {
            id: 'standards',
            heading: 'POSIX, OCI Containers & Vulkan/SPIR-V',
            body: [
              'Open specifications — POSIX for OS interfaces, OCI for container runtimes, and Khronos Vulkan for GPU pipelines — prevent single-vendor lock-in across the entire computing stack.',
            ],
          },
        ],
      },
    },
    keyTakeaways: [
      'Open-source licenses protect long-term inspectability and user autonomy.',
      'Shared open standards (XDG, POSIX, OCI, Vulkan) keep the diverse Linux ecosystem cohesive.',
    ],
    relatedIds: ['atlas-fundamentals-unix-philosophy', 'atlas-distributions-guide'],
    sourceIds: ['opensource-org', 'freedesktop', 'gnu-org'],
  },
];
