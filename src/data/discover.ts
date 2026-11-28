import type { DiscoverModule } from '../types';

export const DISCOVER_MODULES: DiscoverModule[] = [
  {
    id: 'what-is-linux',
    number: 1,
    slug: 'what-is-linux',
    title: 'What is Linux?',
    readMinutes: 5,
    intro:
      'Linux is an open-source operating system family built around the Linux kernel. Unlike Windows or macOS, no single company owns Linux — thousands of engineers and organizations collaborate in the open to power desktops, cloud servers, smartphones, and supercomputers.',
    analogy: {
      title: 'The Engine vs. The Complete Car',
      explanation:
        'The Linux kernel is like a precision automotive engine: it manages fuel, torque, and sensors, but you cannot drive an engine by itself. A Linux distribution (like Ubuntu or Fedora) is the complete car — pairing the engine with a steering wheel (desktop), dashboard (settings), and dealership service bay (package manager).',
    },
    depths: {
      beginner: {
        summary: 'A free, transparent alternative to Windows and macOS that puts you in control of your hardware.',
        paragraphs: [
          'Every time you turn on a laptop or phone, a piece of foundational software wakes up the screen, keyboard, Wi-Fi, and files so you can open apps. That software is called an operating system. Windows and macOS are proprietary operating systems built by Microsoft and Apple; Linux is a family of open-source operating systems whose source code anyone can inspect, improve, and share.',
          'Because Linux is modular, different communities package it for different people. Beginners often choose polished desktops like Linux Mint or Ubuntu that work immediately after installation, while software engineers might pick Fedora or Arch for newer developer tools.',
          'You already interact with Linux every day without noticing: it runs Android phones, smart TVs, Wi-Fi routers, and the vast majority of websites and cloud servers.',
        ],
        codeExample: {
          title: 'Checking what Linux system you are running',
          language: 'bash',
          snippet: 'cat /etc/os-release\nuname -sr',
          caption: 'Every modern Linux distribution stores human-readable identity metadata in /etc/os-release.',
        },
      },
      practical: {
        summary: 'A modular ecosystem combining the Linux kernel, GNU/userland tools, a desktop environment, and curated software repositories.',
        paragraphs: [
          'In everyday usage, "Linux" refers to a complete distribution combining the Linux kernel with user-space components: core command-line utilities (typically GNU Coreutils), an init system (usually systemd), display and audio servers (Wayland and PipeWire), and a desktop environment such as GNOME or KDE Plasma.',
          'Software is installed primarily from signed central repositories or sandboxed Flatpak packages rather than downloading random installer executables from websites. Updates for the OS, drivers, and installed apps happen cleanly through one unified workflow.',
          'Practically, Linux offers strong privacy defaults, low resource overhead, and first-class developer tooling — while requiring careful upfront checks for proprietary creative suites (like Adobe Creative Cloud) and kernel-level anti-cheat games.',
        ],
        codeExample: {
          title: 'Inspecting kernel, desktop session, and init system',
          language: 'bash',
          snippet: 'uname -a\necho "Session: $XDG_SESSION_TYPE / Desktop: $XDG_CURRENT_DESKTOP"\nps -p 1 -o comm=',
          caption: 'Three commands reveal the exact kernel build, display protocol, desktop environment, and PID 1 init manager.',
        },
      },
      technical: {
        summary: 'A monolithic, POSIX-aligned kernel licensed under GPLv2 paired with interchangeable userland stacks.',
        paragraphs: [
          'Technically, Linux is a monolithic kernel with dynamically loadable modules (.ko) written primarily in C (with growing Rust subsystem support) and licensed under the GNU General Public License version 2. It implements virtual memory management, the EEVDF process scheduler, the Virtual File System (VFS), network namespaces, cgroups v2, and hardware driver frameworks.',
          'Because the kernel exposes a strict, stable system call ABI to user space, distributions can freely swap higher-level components: glibc can be replaced with musl (as in Alpine Linux), systemd with OpenRC or runit, and GNOME with sway or no GUI at all.',
          'This decoupling between kernel ABI and user-space policy is why the exact same upstream kernel codebase scales from 64 MB embedded industrial controllers to 100% of the TOP500 supercomputers.',
        ],
        codeExample: {
          title: 'Inspecting kernel build flags and loaded modules',
          language: 'bash',
          snippet: 'cat /proc/version\nlsmod | head -n 8\nsysctl kernel.osrelease kernel.ostype',
          caption: 'The /proc virtual filesystem exposes live kernel data structures directly to user-space readers.',
        },
      },
    },
    diagramType: 'kernel-vs-distro',
    realWorldExample: {
      title: 'TOP500 Supercomputers & Cloud Infrastructure',
      detail:
        'According to the TOP500 statistical census, 100% of the world’s 500 fastest supercomputers run Linux, and major public clouds run Linux across the majority of production server workloads.',
    },
    keyConcepts: [
      { term: 'Kernel', definition: 'The privileged core that arbitrates CPU, RAM, storage, and devices.' },
      { term: 'Distribution (Distro)', definition: 'A curated, installable OS combining the Linux kernel, system libraries, apps, and a package manager.' },
      { term: 'User Space', definition: 'The unprivileged layer where browsers, shells, and desktop apps execute safely.' },
    ],
    misconceptions: [
      {
        myth: 'You have to type terminal commands to do basic tasks on Linux.',
        reality:
          'Modern desktop distributions provide graphical installers, app stores, settings panels, and automatic update managers. The terminal is optional for everyday users — though powerful when you want it.',
      },
      {
        myth: 'Linux is a single product made by one company.',
        reality:
          'Linux is a collaborative open-source ecosystem maintained by thousands of independent and corporate contributors worldwide.',
      },
    ],
    relatedIds: ['what-is-an-os', 'linux-kernel', 'linux-distributions'],
    sourceIds: ['kernel-org', 'gnu-org', 'top500'],
  },
  {
    id: 'what-is-an-os',
    number: 2,
    slug: 'what-is-an-operating-system',
    title: 'What is an operating system?',
    readMinutes: 6,
    intro:
      'An operating system is the resource manager and translator sitting between physical computer hardware and the software you use every day. Without it, every application would need to know how to talk directly to every brand of SSD, GPU, and keyboard.',
    analogy: {
      title: 'Air Traffic Control for Hardware',
      explanation:
        'Dozens of programs want CPU time, memory, and disk access simultaneously. The operating system acts as air traffic control: assigning time slots, keeping flights separated in memory so one crash does not bring down the airport, and managing shared runways like Wi-Fi and storage.',
    },
    depths: {
      beginner: {
        summary: 'The invisible coordinator that lets multiple apps safely share one screen, processor, and drive.',
        paragraphs: [
          'Your computer hardware — processor, memory chips, graphics card, and storage drive — only understands electrical signals and binary numbers. An operating system translates your clicks, keystrokes, and app requests into instructions the hardware can execute.',
          'It also acts as a referee. When you play music while browsing the web and downloading a file, the operating system rapidly switches processor attention between all three tasks hundreds of times per second so everything feels simultaneous.',
          'Crucially, the OS enforces safety boundaries: if a browser tab freezes, the operating system lets you close it without corrupting your saved documents or crashing the entire computer.',
        ],
        codeExample: {
          title: 'Seeing active processes managed by the OS',
          language: 'bash',
          snippet: 'ps -e | head -n 10\nuptime',
          caption: 'Even an idle system coordinates dozens of background services seamlessly.',
        },
      },
      practical: {
        summary: 'Four core responsibilities: process scheduling, memory isolation, storage abstraction, and device I/O.',
        paragraphs: [
          'Every general-purpose operating system — Linux, Windows, or macOS — solves the same four foundational problems: scheduling CPU time across competing processes, giving each process isolated virtual memory, organizing raw disk blocks into hierarchical files and folders, and exposing hardware peripherals through standardized drivers.',
          'On Linux, almost every resource (files, disks, terminals, network sockets, and even kernel stats) is exposed through unified file-like interfaces. That consistency makes troubleshooting transparent: inspecting system state rarely requires proprietary vendor utilities.',
          'When you choose an OS, you are really choosing its design trade-offs around hardware support, software packaging, user interface conventions, and how much control you retain over updates and telemetry.',
        ],
        codeExample: {
          title: 'Inspecting CPU, memory, and mounted storage together',
          language: 'bash',
          snippet: 'free -h\ndf -hT /',
          caption: 'Built-in utilities directly report how the OS is partitioning RAM and disk filesystems.',
        },
      },
      technical: {
        summary: 'Hardware-enforced privilege rings separating untrusted user processes from kernel-managed abstractions.',
        paragraphs: [
          'Modern CPUs implement hardware privilege levels (e.g., x86_64 Ring 0 vs Ring 3, or ARM EL1 vs EL0). The operating system kernel runs in privileged mode with full access to page tables, interrupt descriptor tables, and I/O ports, while user programs run unprivileged.',
          'When a user-space process needs a privileged operation — reading a file, allocating heap pages via mmap/brk, or opening a TCP socket — it executes a synchronous trap (syscall). The CPU switches stacks and privilege mode, validates permissions in the kernel, performs the work, and returns safely.',
          'Preemptive timer interrupts allow the scheduler to suspend running tasks and context-switch registers and CR3 page-table pointers, guaranteeing responsiveness even if a user program enters an infinite loop.',
        ],
        codeExample: {
          title: 'Observing system calls crossing the user/kernel boundary',
          language: 'bash',
          snippet: 'cat /proc/self/status | grep -E "Pid|PPid|VmRSS|Threads"',
          caption: 'The kernel tracks every process’s memory footprint, parent PID, and thread count in /proc/<pid>/status.',
        },
      },
    },
    diagramType: 'os-layers',
    realWorldExample: {
      title: 'Why an App Crash Rarely Reboots Modern Computers',
      detail:
        'Hardware-enforced virtual memory ensures a null-pointer bug inside a desktop app triggers a SIGSEGV signal that terminates only that single process, leaving the kernel and other windows intact.',
    },
    keyConcepts: [
      { term: 'Preemptive Multitasking', definition: 'The OS can pause any running app on a timer to give other apps fair CPU time.' },
      { term: 'Virtual Memory', definition: 'Each process sees its own private memory map, backed by physical RAM via the CPU MMU.' },
      { term: 'System Call (syscall)', definition: 'The controlled gateway through which user apps request services from the kernel.' },
    ],
    misconceptions: [
      {
        myth: 'The desktop wallpaper and taskbar are the operating system.',
        reality:
          'The graphical interface is only the top layer. Most of the operating system operates underneath managing memory, filesystems, networking, and hardware.',
      },
    ],
    relatedIds: ['what-is-linux', 'linux-kernel', 'linux-vs-windows-macos'],
    sourceIds: ['kernel-org', 'systemd-io'],
  },
  {
    id: 'linux-kernel',
    number: 3,
    slug: 'linux-kernel-explained',
    title: 'Linux kernel explained',
    readMinutes: 7,
    intro:
      'Created by Linus Torvalds in 1991 and now maintained by a global network of subsystem maintainers, the Linux kernel is the single piece of software that directly controls your CPU, memory, storage, and hardware drivers.',
    analogy: {
      title: 'The Building’s Utility Core',
      explanation:
        'Imagine an apartment tower where every tenant (application) wants electricity, water, and security. Tenants never splice into high-voltage street mains themselves; they use standardized wall outlets provided by the building core (the kernel).',
    },
    depths: {
      beginner: {
        summary: 'The master translator inside Linux that makes hardware work automatically out of the box.',
        paragraphs: [
          'On Windows, you often visit motherboard or graphics websites to download separate driver installers. On Linux, thousands of hardware drivers — for Wi-Fi cards, SSDs, game controllers, webcams, and AMD/Intel graphics — are built directly into the Linux kernel itself.',
          'Because drivers live inside the kernel, upgrading to a newer kernel automatically adds support for newer laptops, processors, and peripherals without hunting down vendor CDs or setup wizards.',
          'Distributions choose different kernel update speeds: Ubuntu LTS and Debian prioritize long-term stability with security backports, while Fedora and Arch ship recent upstream kernels quickly for brand-new hardware.',
        ],
        codeExample: {
          title: 'Viewing your kernel version and hardware architecture',
          language: 'bash',
          snippet: 'uname -a',
          caption: 'uname -a prints the kernel name, release version, build date, and CPU architecture.',
        },
      },
      practical: {
        summary: 'Five major subsystems: Process Scheduler, Memory Manager, Virtual File System, Network Stack, and Device Drivers.',
        paragraphs: [
          'The Linux kernel is organized into major subsystems that cooperate tightly. The Process Scheduler decides which thread runs on which CPU core; the Memory Manager handles RAM allocation and disk caching; the Virtual File System (VFS) unifies ext4, Btrfs, FAT32, and network shares under one tree.',
          'Kernel modules (.ko files) allow drivers to be loaded into memory only when matching hardware is detected by udev. Plug in a USB audio interface, and the kernel dynamically loads the snd-usb-audio module in milliseconds.',
          'Knowing your kernel version is practical whenever you buy new hardware: a brand-new laptop Wi-Fi chip or GPU often requires a recent kernel release (or an HWE kernel on Ubuntu LTS).',
        ],
        codeExample: {
          title: 'Inspecting kernel messages and loaded driver modules',
          language: 'bash',
          snippet: 'lsmod | head -n 10\ncat /proc/cmdline',
          caption: 'lsmod lists active kernel modules, while /proc/cmdline shows the exact boot parameters passed to the kernel.',
        },
      },
      technical: {
        summary: 'Monolithic architecture with loadable modules, EEVDF scheduling, DRM/KMS graphics, and strict ABI stability.',
        paragraphs: [
          'Unlike microkernels (which push drivers and filesystems into separate user-space servers via IPC), Linux uses a modular monolithic design: all core subsystems share a single privileged address space for minimal syscall and context-switch latency.',
          'Modern Linux kernels use the EEVDF (Earliest Eligible Virtual Deadline First) CPU scheduler for low-latency fairness, io_uring for asynchronous high-throughput I/O without syscall overhead, and eBPF for safe, verified in-kernel observability and packet filtering.',
          'A cardinal engineering rule of Linux kernel development is "never break user space": syscalls compiled decades ago continue working across kernel upgrades, while internal kernel driver APIs evolve freely to keep in-tree drivers maintainable.',
        ],
        codeExample: {
          title: 'Inspecting kernel virtual filesystems (/proc and /sys)',
          language: 'bash',
          snippet: 'cat /proc/version\nls /sys/bus/pci/devices | head -n 6',
          caption: 'sysfs (/sys) models the kernel’s live hardware device hierarchy as readable files and symlinks.',
        },
      },
    },
    diagramType: 'kernel-rings',
    realWorldExample: {
      title: 'Plug-and-Play Hardware on Live USB',
      detail:
        'Booting a Fedora or Ubuntu Live USB immediately activates NVMe drives, Intel Wi-Fi, USB-C hubs, and AMD/Intel GPUs because udev matches PCI/USB IDs directly to in-tree kernel modules.',
    },
    keyConcepts: [
      { term: 'In-Tree Driver', definition: 'A hardware driver maintained directly inside the official Linux kernel source tree.' },
      { term: 'Loadable Kernel Module (.ko)', definition: 'A driver or subsystem loaded dynamically into the running kernel on demand.' },
      { term: 'LTS Kernel', definition: 'A Long-Term Support kernel branch receiving security and stability fixes for years.' },
    ],
    misconceptions: [
      {
        myth: 'You have to compile the Linux kernel yourself.',
        reality:
          'Every mainstream distribution ships pre-compiled, cryptographically signed kernels updated automatically through the standard updater.',
      },
    ],
    relatedIds: ['what-is-an-os', 'file-systems', 'linux-in-embedded'],
    sourceIds: ['kernel-org', 'arch-wiki', 'fwupd-lvfs'],
  },
  {
    id: 'linux-vs-windows-macos',
    number: 4,
    slug: 'linux-vs-windows-vs-macos',
    title: 'Linux vs. Windows vs. macOS',
    readMinutes: 6,
    intro:
      'Every operating system makes deliberate trade-offs. An honest comparison looks at software compatibility, privacy, hardware freedom, update control, and total cost — without fanboyism.',
    analogy: {
      title: 'Custom Workshop vs. Turnkey Apartment vs. Boutique Studio',
      explanation:
        'Windows is the largest commercial apartment complex with the widest legacy compatibility. macOS is a tightly integrated boutique studio tied to Apple hardware. Linux is an open workshop you own outright — transparent, adaptable, and free of landlord lock-in, though a few specialty commercial tools are not sold there.',
    },
    depths: {
      beginner: {
        summary: 'Clear strengths and honest limitations across all three desktop platforms.',
        paragraphs: [
          'Linux shines when you value privacy (no forced cloud accounts, ads in start menus, or surprise reboots), speed on both new and older computers, and zero licensing cost. Updates happen when you choose, and you can pick an interface that feels familiar — whether Windows-like (Linux Mint, KDE) or macOS-like (GNOME).',
          'Windows remains the default choice if you depend daily on Adobe Creative Cloud (Photoshop, Premiere Pro), Microsoft Excel VBA macros, or competitive multiplayer games using kernel-level anti-cheat (such as Valorant, Fortnite, or Riot Vanguard titles).',
          'macOS offers tightly tuned battery life and hardware-software integration on Apple Silicon Macs, plus native creative software — at a higher upfront hardware price and strict ecosystem boundaries.',
        ],
        codeExample: {
          title: 'Checking how Linux identifies itself cleanly without telemetry bloat',
          language: 'bash',
          snippet: 'whoami && uname -o',
          caption: 'Local user accounts work completely offline with no mandatory online account sign-in.',
        },
      },
      practical: {
        summary: 'Comparing software distribution, hardware support, gaming (Proton), and daily administration.',
        paragraphs: [
          'Software installation is one of the biggest daily upgrades when moving from Windows: instead of hunting for .exe installers bundled with updaters, Linux provides unified package managers and Flathub that update the OS and apps together.',
          'PC gaming on Linux has transformed through Valve’s Proton compatibility layer: thousands of single-player and Steam Deck Verified games run near native speed. However, multiplayer games that explicitly block Linux in kernel anti-cheat remain a hard limitation.',
          'For hardware, AMD Radeon and Intel GPUs have open-source in-kernel drivers that work effortlessly. NVIDIA GPUs work well with proprietary or open-kernel drivers, though Wayland/hybrid-laptop setups occasionally require extra care.',
        ],
        codeExample: {
          title: 'One-command full system & app upgrade vs manual installers',
          language: 'bash',
          snippet: '# Debian/Ubuntu family:\nsudo apt update && sudo apt upgrade\n# Fedora family:\nsudo dnf upgrade',
          caption: 'A single signed repository workflow patches the kernel, libraries, and applications consistently.',
        },
      },
      technical: {
        summary: 'Architectural contrasts: POSIX vs Win32/NT, XNU/Darwin, unified VFS, and display stack modularity.',
        paragraphs: [
          'Linux and macOS share UNIX/POSIX heritage (forward-slash paths, fork/exec semantics, permissions, shells), making developer scripts and containers transfer cleanly between them — though macOS uses the XNU hybrid kernel and BSD userland rather than Linux.',
          'Windows uses the NT kernel with drive-letter namespaces (C:\\), a centralized binary Registry instead of plain-text /etc configuration files, and Win32/DirectX APIs. Linux containers (Docker/Podman) run natively on Linux without a lightweight hypervisor VM, whereas Windows (WSL2) and macOS must boot a Linux VM under the hood.',
          'Linux also decouples the display protocol (Wayland/X11) and desktop environment from the kernel, enabling headless servers, tiling window managers, and full desktop shells from the same base OS.',
        ],
        codeExample: {
          title: 'Plain-text configuration vs binary registry',
          language: 'bash',
          snippet: 'cat /etc/fstab',
          caption: 'System configuration in Linux lives in human-readable text files under /etc that can be diffed and backed up with Git.',
        },
      },
    },
    diagramType: 'os-comparison',
    realWorldExample: {
      title: 'Steam Deck Proving Desktop Linux Gaming Viability',
      detail:
        'Valve’s Steam Deck runs SteamOS (based on Arch Linux + KDE Plasma) with Proton, demonstrating that thousands of Windows games run smoothly on Linux while transparently flagging anti-cheat incompatibilities.',
    },
    keyConcepts: [
      { term: 'Proton / Wine', definition: 'Compatibility layers that translate Windows DirectX/Win32 calls to Vulkan/Linux APIs without dual-booting.' },
      { term: 'Kernel Anti-Cheat', definition: 'Privileged Windows anti-cheat drivers that refuse to run under Linux unless developers explicitly enable Linux support.' },
      { term: 'POSIX Compliance', definition: 'Shared UNIX-family standards that make Linux and macOS shells/toolchains deeply compatible.' },
    ],
    misconceptions: [
      {
        myth: 'Linux can run every Windows app seamlessly with Wine.',
        reality:
          'While Proton runs many games well, complex suites like Adobe Creative Cloud and Autodesk CAD rarely work reliably; evaluate native alternatives or dual-booting honestly first.',
      },
    ],
    relatedIds: ['linux-distributions', 'desktop-environments', 'linux-in-development'],
    sourceIds: ['protondb', 'areweanticheatyet', 'freedesktop'],
  },
  {
    id: 'linux-distributions',
    number: 5,
    slug: 'linux-distributions',
    title: 'Linux distributions',
    readMinutes: 6,
    intro:
      'Because Linux is modular, different teams assemble it into ready-to-use distributions tailored for beginners, enterprises, workstations, or tinkerers. Understanding the three main families removes the paradox of choice.',
    analogy: {
      title: 'Three Main Culinary Traditions',
      explanation:
        'Hundreds of Linux distros exist, just like thousands of restaurants exist — yet almost all descend from three major culinary traditions: the Debian/Ubuntu family, the Red Hat/Fedora family, and the Arch/Independent family.',
    },
    depths: {
      beginner: {
        summary: 'Most popular distributions belong to just three families — and picking a mainstream one is completely safe.',
        paragraphs: [
          'Newcomers often feel overwhelmed seeing dozens of distribution names. In reality, you only need to know a handful of flagship distributions: Linux Mint and Ubuntu for effortless everyday computing, Fedora for modern polished workstations, Debian for rock-solid longevity, and Arch for hands-on learners who want to assemble every piece themselves.',
          'All major distributions run the same core Linux applications — Firefox, LibreOffice, VS Code, Steam, Blender, and GIMP work across all of them.',
          'The biggest differences you actually feel day-to-day are the default desktop appearance, how often software updates arrive, and how beginner-friendly the installer and app store are.',
        ],
        codeExample: {
          title: 'Identifying your distribution family',
          language: 'bash',
          snippet: 'cat /etc/os-release | grep -E "^(NAME|ID|ID_LIKE|VERSION_ID)="',
          caption: 'The ID_LIKE field reveals the upstream family (e.g., Ubuntu declares ID_LIKE=debian).',
        },
      },
      practical: {
        summary: 'Fixed-point releases vs rolling releases, package managers, and default desktop choices.',
        paragraphs: [
          'Distributions primarily differ along three practical axes: release cadence (fixed LTS every 2 years, semi-annual point releases every 6 months, or continuous rolling releases), package format (.deb with APT, .rpm with DNF/Zypper, or Arch pkg with Pacman), and default desktop environment.',
          'Fixed LTS distributions (Ubuntu LTS, Linux Mint, Debian Stable) minimize unexpected workflow changes over several years. Semi-annual releases (Fedora Workstation) balance freshness with curated testing. Rolling releases (Arch Linux, openSUSE Tumbleweed) deliver the latest kernel and desktop packages continuously.',
          'With Flatpak and Flathub supported across nearly all distributions, you can run up-to-date desktop apps even on a conservative, rock-solid LTS base.',
        ],
        codeExample: {
          title: 'Comparing package installation syntax across families',
          language: 'bash',
          snippet: '# Debian / Ubuntu / Mint:  sudo apt install git\n# Fedora:                  sudo dnf install git\n# Arch Linux:              sudo pacman -S git\n# openSUSE:                sudo zypper install git',
          caption: 'Commands differ slightly in syntax, but the underlying concept of signed central repositories is identical.',
        },
      },
      technical: {
        summary: 'Upstream lineage, ABI stability contracts, immutable atomic variants, and governance models.',
        paragraphs: [
          'Enterprise and community distributions enforce very different ABI guarantees. Debian Stable and RHEL derivatives freeze major library versions and backport security patches (CVE fixes) without breaking binary interfaces, whereas rolling distributions continuously advance glibc, GCC, Mesa, and kernel major versions.',
          'A growing architectural pattern is image-based / atomic distributions (such as Fedora Silverblue and openSUSE Aeon), which mount /usr read-only and update the OS atomically via ostree or Btrfs snapshots — making failed updates instantly reversible at boot.',
          'Evaluating a distribution technically means auditing its maintainer bench depth, security advisory cadence, default MAC policy (AppArmor vs SELinux), and default filesystem (ext4 vs Btrfs with snapshots).',
        ],
        codeExample: {
          title: 'Inspecting kernel, init, and filesystem choices of a distro',
          language: 'bash',
          snippet: 'uname -r\nfindmnt -no SOURCE,FSTYPE /',
          caption: 'Distributions differentiate themselves in defaults such as Btrfs subvolumes (Fedora/openSUSE) vs ext4 (Ubuntu/Mint).',
        },
      },
    },
    diagramType: 'distro-lineage',
    realWorldExample: {
      title: 'Why Linux Mint Uses Ubuntu’s Base',
      detail:
        'Linux Mint builds on Ubuntu LTS’s tested hardware enablement and Debian package ecosystem while replacing GNOME with the traditional Cinnamon desktop and disabling Snap by default.',
    },
    keyConcepts: [
      { term: 'Point Release / LTS', definition: 'Periodic versioned releases supported for 2–5 years with stability-first updates.' },
      { term: 'Rolling Release', definition: 'Continuous stream of latest upstream software without major reinstall upgrades.' },
      { term: 'Upstream vs Downstream', definition: 'Upstream creates the base (e.g., Debian); downstream adapts and polishes it (e.g., Ubuntu, Mint).' },
    ],
    misconceptions: [
      {
        myth: 'There is one objectively "best" Linux distribution for everyone.',
        reality:
          'Every distribution optimizes for a different priority — stability, hardware freshness, simplicity, or manual customization.',
      },
    ],
    relatedIds: ['what-is-linux', 'desktop-environments', 'package-managers'],
    sourceIds: ['debian-org', 'fedora-docs', 'ubuntu-docs', 'arch-wiki'],
  },
  {
    id: 'desktop-environments',
    number: 6,
    slug: 'desktop-environments',
    title: 'Desktop environments',
    readMinutes: 5,
    intro:
      'On Windows or macOS, your desktop interface is permanently fused to the operating system. On Linux, the Desktop Environment (DE) is a modular component — choose GNOME, KDE Plasma, Cinnamon, XFCE, or a keyboard-driven tiling compositor.',
    analogy: {
      title: 'Interior Architecture of the Same House',
      explanation:
        'Changing your desktop environment does not rebuild the foundation or plumbing (the kernel and filesystem). It swaps the furniture, lighting, and room layout to match how you like to work.',
    },
    depths: {
      beginner: {
        summary: 'Pick a familiar taskbar layout or a distraction-free workspace — without switching operating systems.',
        paragraphs: [
          'A Desktop Environment provides the visual shell you interact with: taskbar or top bar, application launcher, window buttons, file manager, lock screen, and system settings.',
          'If you are coming from Windows, Cinnamon (Linux Mint) and KDE Plasma feel immediately intuitive with a bottom taskbar, start menu, and system tray. If you prefer a clean, keyboard-friendly layout similar in spirit to macOS, GNOME offers a minimalist top bar and smooth workspace overview.',
          'For older laptops with 4 GB of RAM, lightweight environments like XFCE keep memory usage tiny so older hardware feels responsive again.',
        ],
        codeExample: {
          title: 'Seeing which desktop environment is active',
          language: 'bash',
          snippet: 'echo $XDG_CURRENT_DESKTOP',
          caption: 'The XDG_CURRENT_DESKTOP variable identifies GNOME, KDE, X-Cinnamon, XFCE, and more.',
        },
      },
      practical: {
        summary: 'Comparing GNOME, KDE Plasma, Cinnamon, and XFCE alongside the X11 -> Wayland transition.',
        paragraphs: [
          'GNOME focuses on opinionated simplicity, touch/trackpad gestures, and clean GTK/Libadwaita aesthetics. KDE Plasma offers deep customization, fractional HiDPI scaling, HDR groundwork, and rich built-in apps like Dolphin and Konsole. Cinnamon emphasizes traditional desktop predictability, while XFCE prioritizes low memory footprint and stability.',
          'Underneath every modern desktop sits the display protocol. For decades Linux used X11; today, GNOME and KDE Plasma default to Wayland — a modern protocol offering tear-free rendering, stronger window isolation, per-monitor refresh rates, and smooth fractional scaling.',
          'Most distributions ship one flagship desktop cleanly configured, though you can test different desktops in minutes via Live USBs.',
        ],
        codeExample: {
          title: 'Checking whether your session uses Wayland or X11',
          language: 'bash',
          snippet: 'echo $XDG_SESSION_TYPE',
          caption: 'Outputs "wayland" on modern compositors or "x11" on legacy X.Org sessions.',
        },
      },
      technical: {
        summary: 'Compositors, toolkits (GTK4/Qt6), PipeWire portals, and DRM/KMS direct scanout.',
        paragraphs: [
          'In X11, a separate display server mediated input, rendering, and window managers — creating security gaps (any X11 app could snoop keystrokes) and multi-monitor sync headaches. Under Wayland, the window manager and compositor merge (Mutter for GNOME, KWin for KDE Plasma), communicating directly with the kernel DRM/KMS layer and libinput.',
          'Desktop environments standardize cross-app integration via freedesktop.org XDG specifications and D-Bus portals (xdg-desktop-portal), allowing sandboxed Flatpak apps to request file pickers or screen sharing via PipeWire without granting unrestricted screen access.',
          'Applications render using widget toolkits — primarily GTK (C/Rust/Libadwaita) or Qt (C++/QML) — while sharing hardware-accelerated Vulkan/OpenGL buffers through Mesa and DMA-BUF.',
        ],
        codeExample: {
          title: 'Inspecting active compositor and portal services',
          language: 'bash',
          snippet: 'ps -e | grep -E "gnome-shell|kwin|pipewire|xdg-desktop"',
          caption: 'Wayland compositors collaborate with PipeWire and xdg-desktop-portal for secure audio/video capture.',
        },
      },
    },
    diagramType: 'desktop-stack',
    realWorldExample: {
      title: 'Reviving an 8-Year-Old Laptop with XFCE',
      detail:
        'A laptop that struggles with modern desktop bloat often idles under 600 MB of RAM on Linux Mint XFCE, leaving ample headroom for web browsing and writing.',
    },
    keyConcepts: [
      { term: 'Wayland', definition: 'Modern Linux display protocol providing tear-free graphics, stronger isolation, and mixed-DPI monitor support.' },
      { term: 'Compositor', definition: 'Software that combines individual app windows into the final image shown on your monitor.' },
      { term: 'XDG Portals', definition: 'Secure bridges letting sandboxed apps open files or share screens with user consent.' },
    ],
    misconceptions: [
      {
        myth: 'All Linux systems look ugly or retro.',
        reality:
          'Modern GNOME, KDE Plasma 6, and Cinnamon desktops rival or surpass commercial OS interfaces in typography, animation smoothness, and HiDPI polish.',
      },
    ],
    relatedIds: ['linux-distributions', 'package-managers', 'linux-vs-windows-macos'],
    sourceIds: ['freedesktop', 'fedora-docs', 'arch-wiki'],
  },
  {
    id: 'file-systems',
    number: 7,
    slug: 'file-systems',
    title: 'File systems',
    readMinutes: 6,
    intro:
      'Linux does not use drive letters like C: or D:. Instead, every disk, USB stick, and system resource mounts seamlessly into a single inverted directory tree starting at root (/).',
    analogy: {
      title: 'One Filing Cabinet with Modular Drawers',
      explanation:
        'Windows treats each hard drive as a separate building (Building C, Building D). Linux uses one master filing cabinet starting at / — plugging in a second drive simply attaches a new drawer at /mnt/backup or /home.',
    },
    depths: {
      beginner: {
        summary: 'Everything lives inside one clean tree starting at /, and your personal files live safely in /home.',
        paragraphs: [
          'The very top of the Linux filesystem is a single forward slash: /. Inside it are standardized directories with clear jobs: /home contains personal folders for each user (like /home/learner/Documents), /etc holds system settings, and /var stores logs and changing data.',
          'Because personal files live cleanly inside /home, power users can even place /home on a separate partition so reinstalling or switching distributions leaves personal documents untouched.',
          'Linux filenames are case-sensitive: Report.txt and report.txt are two distinct files, and filenames beginning with a dot (like .bashrc) are hidden configuration files by convention.',
        ],
        codeExample: {
          title: 'Exploring the root tree and your home folder',
          language: 'bash',
          snippet: 'pwd\nls /\nls -a ~',
          caption: 'The tilde (~) is a convenient shortcut for your personal home directory (/home/<username>).',
        },
      },
      practical: {
        summary: 'Navigating the Filesystem Hierarchy Standard (FHS) and comparing ext4 vs Btrfs.',
        paragraphs: [
          'Nearly all Linux distributions follow the Filesystem Hierarchy Standard (FHS): /usr holds installed programs and libraries, /etc stores host-specific text configs, /tmp holds temporary scratch files, and /proc and /sys are virtual directories generated on the fly by the kernel.',
          'When formatting drives, two filesystems dominate desktop Linux. ext4 is battle-tested, fast, and dependable for almost any workload. Btrfs (default on Fedora and openSUSE) adds copy-on-write (CoW) checksums and instant snapshots, letting you roll back a broken system update in seconds.',
          'Disks are mounted automatically at boot using /etc/fstab, referencing stable UUIDs so drives never scramble if you swap SATA cables.',
        ],
        codeExample: {
          title: 'Inspecting /etc/fstab and directory structure',
          language: 'bash',
          snippet: 'cat /etc/fstab\ntree -L 2 /home/learner',
          caption: '/etc/fstab maps storage partitions (by UUID) to their mount points inside the single root tree.',
        },
      },
      technical: {
        summary: 'VFS abstraction, inodes, mount namespaces, ext4 journaling vs Btrfs copy-on-write B-trees.',
        paragraphs: [
          'The Linux Virtual File System (VFS) defines uniform object abstractions — superblocks, inodes, dentries, and file objects — so user space uses identical POSIX syscalls (open, read, write, stat) across ext4, Btrfs, XFS, ZFS, NFS, and procfs.',
          'An inode stores file metadata (owner UID/GID, mode permissions, timestamps, size, and block pointers) separately from the filename stored in a directory entry. That separation is why hard links can point multiple names to one inode and why a running program can keep reading an open file even after it is unlinked.',
          'Mount namespaces (CLONE_NEWNS) allow containers to see completely private filesystem trees while sharing the host kernel.',
        ],
        codeExample: {
          title: 'Inspecting inode numbers, permissions, and links',
          language: 'bash',
          snippet: 'ls -li /home/learner/welcome.txt\nstat /home/learner/welcome.txt',
          caption: 'Each file’s unique inode number links directory entries to underlying metadata and data extents.',
        },
      },
    },
    diagramType: 'fhs-tree',
    realWorldExample: {
      title: 'Instant Snapshot Rollbacks on Btrfs',
      detail:
        'openSUSE Tumbleweed pairs Btrfs with Snapper to capture automatic pre/post-update snapshots, letting users boot directly into a working snapshot from the bootloader menu if an update misbehaves.',
    },
    keyConcepts: [
      { term: 'Root Directory (/)', definition: 'The top-most entry point of the unified Linux filesystem hierarchy.' },
      { term: 'Mount Point', definition: 'A directory where a physical partition or external USB drive is attached into the tree.' },
      { term: 'Virtual Filesystem (/proc, /sys)', definition: 'Memory-backed directories exposing live kernel metrics as readable files.' },
    ],
    misconceptions: [
      {
        myth: 'Deleting a Windows drive letter format means Linux cannot read USB sticks.',
        reality:
          'Linux reads FAT32, exFAT, and NTFS USB drives seamlessly — it simply mounts them under /media or /run/media instead of assigning E:.',
      },
    ],
    relatedIds: ['linux-kernel', 'package-managers', 'what-is-an-os'],
    sourceIds: ['kernel-org', 'arch-wiki', 'fedora-docs'],
  },
  {
    id: 'package-managers',
    number: 8,
    slug: 'package-managers',
    title: 'Package managers',
    readMinutes: 5,
    intro:
      'Package managers are one of Linux’s biggest quality-of-life advantages: cryptographically signed software catalogs that install apps, resolve shared dependencies, and patch your entire system in one place.',
    analogy: {
      title: 'A Verified Municipal Library Instead of Random Street Flyers',
      explanation:
        'Searching the web for installer .exe files is like accepting USB sticks from strangers. A Linux package repository is a curated, tamper-checked library maintained by distribution engineers.',
    },
    depths: {
      beginner: {
        summary: 'Safe, centralized app installation and one-click updates without hunting down installers.',
        paragraphs: [
          'If you have ever used an app store on a smartphone, you already understand the spirit of Linux package managers — Linux actually pioneered this model decades before phones did.',
          'Every desktop Linux distribution includes a graphical Software Center where you search for an app (like Firefox, OBS Studio, VLC, or LibreOffice) and click Install. Under the hood, the package manager downloads the verified package from trusted mirrors.',
          'When updates arrive, one click updates both the operating system and your installed applications simultaneously — no dozens of popup updaters nagging you at startup.',
        ],
        codeExample: {
          title: 'Searching and installing software cleanly',
          language: 'bash',
          snippet: 'apt search firefox\nsudo apt install vlc',
          caption: 'Every package is verified against cryptographic GPG keys before installation.',
        },
      },
      practical: {
        summary: 'Native packages (APT, DNF, Pacman) complemented by universal sandboxed Flatpak packages.',
        paragraphs: [
          'Distributions maintain native package formats — .deb (APT on Debian/Ubuntu/Mint), .rpm (DNF on Fedora, Zypper on openSUSE), and .pkg.tar.zst (Pacman on Arch). Native packages share system libraries cleanly and integrate tightly with the OS.',
          'For desktop applications where you want the newest upstream version regardless of distribution, Flatpak (distributed via Flathub) bundles apps against shared runtimes inside a bubblewrap sandbox with granular permissions.',
          'Combining native packages for system tools/CLI utilities with Flatpak for desktop apps gives the best of both worlds: a rock-solid OS base plus always-fresh graphical apps.',
        ],
        codeExample: {
          title: 'Using Flatpak alongside native repositories',
          language: 'bash',
          snippet: 'flatpak search org.blender.Blender\nflatpak install flathub org.blender.Blender',
          caption: 'The exact same Flatpak command works identically on Fedora, Linux Mint, Pop!_OS, and Arch.',
        },
      },
      technical: {
        summary: 'Dependency SAT solvers, cryptographic signature chains, shared runtime deduplication, and bubblewrap sandboxing.',
        paragraphs: [
          'Modern package managers use deterministic dependency resolvers (such as libsolv in DNF/Zypper) to resolve versioned shared-library graphs, verify SHA-256 checksums and OpenPGP repository metadata signatures, and run pre/post-install transaction hooks atomically.',
          'Flatpak builds atop OSTree (a Git-like content-addressed filesystem object store) so identical library files across multiple runtimes are hard-linked and deduplicated on disk. At runtime, apps execute inside unprivileged Linux user/mount/IPC namespaces via bubblewrap, mediating host access through XDG portals.',
          'For reproducible developer environments, declarative package managers like Nix go even further — hashing every build input into isolated /nix/store paths to eliminate dependency conflicts completely.',
        ],
        codeExample: {
          title: 'Inspecting package metadata and sandbox permissions',
          language: 'bash',
          snippet: 'flatpak info --show-permissions org.mozilla.firefox\ndpkg -L coreutils | head -n 10',
          caption: 'Administrators can audit every file owned by a package and every permission granted to a Flatpak sandbox.',
        },
      },
    },
    diagramType: 'package-flow',
    realWorldExample: {
      title: 'Flathub Bridging All Desktop Distributions',
      detail:
        'Upstream developers such as Blender, OBS Project, and Mozilla publish verified Flatpak builds on Flathub, eliminating the need to compile separate packages for dozens of distros.',
    },
    keyConcepts: [
      { term: 'Repository', definition: 'A cryptographically signed server catalog of curated software packages.' },
      { term: 'Dependency Resolution', definition: 'Automatically installing the exact shared libraries an application requires.' },
      { term: 'Flatpak', definition: 'Cross-distribution sandboxed packaging format for Linux desktop applications.' },
    ],
    misconceptions: [
      {
        myth: 'Installing apps on Linux requires compiling source code from GitHub.',
        reality:
          'Over 99% of users install everything via graphical Software Centers, native repositories, or Flathub with zero compilation.',
      },
    ],
    relatedIds: ['linux-distributions', 'desktop-environments', 'open-source-software'],
    sourceIds: ['flatpak-docs', 'debian-org', 'fedora-docs'],
  },
  {
    id: 'open-source-software',
    number: 9,
    slug: 'open-source-software',
    title: 'Open-source software',
    readMinutes: 5,
    intro:
      'Open-source software is not just "free of charge" — it guarantees the legal freedom to inspect how software works, verify its security, adapt it to your needs, and share improvements.',
    analogy: {
      title: 'A Published Recipe vs. A Locked Vending Machine',
      explanation:
        'Proprietary software is a locked vending machine: you can press the buttons, but you cannot inspect the ingredients or fix a jam yourself. Open-source software shares the full recipe and lets any chef audit or improve it.',
    },
    depths: {
      beginner: {
        summary: 'Transparent code audited by a global community instead of hidden behind closed doors.',
        paragraphs: [
          'When software is open source, its human-readable blueprint (source code) is published under a license approved by the Open Source Initiative. Anyone can check whether the software collects telemetry, fix bugs, or translate it into another language.',
          'Because no single vendor owns the entire ecosystem, an open-source project cannot simply be discontinued overnight to force a paid subscription upgrade — the community can keep maintaining it.',
          'Open source powers everyday tools you probably already trust: Firefox, VLC, Blender, Audacity, LibreOffice, Python, and Chromium.',
        ],
        codeExample: {
          title: 'Reading license notices shipped on every Linux machine',
          language: 'bash',
          snippet: 'ls /usr/share/common-licenses 2>/dev/null || echo "GPL-2.0 / MIT / Apache-2.0"',
          caption: 'Distributions bundle exact license texts alongside installed packages for full legal transparency.',
        },
      },
      practical: {
        summary: 'Copyleft (GPL) vs Permissive (MIT/Apache) licenses and how open-source engineering is funded.',
        paragraphs: [
          'Open-source licenses fall into two main categories. Copyleft licenses like the GNU GPL (used by the Linux kernel) require that anyone who distributes modified binaries must also share their source modifications under the same license. Permissive licenses like MIT, BSD, and Apache 2.0 allow code reuse in both open and proprietary products with attribution.',
          'Open-source Linux development is not built solely by unpaid hobbyists: the vast majority of Linux kernel commits come from salaried engineers employed by hardware makers, cloud providers, and foundations who share a common infrastructure base.',
          'Open standards complement open source: file formats like OpenDocument (.odt), Markdown, PNG, and protocols like HTTP/TLS ensure your data stays readable decades from now.',
        ],
        codeExample: {
          title: 'Verifying package license provenance on RPM/DEB systems',
          language: 'bash',
          snippet: '# Example: checking license metadata in /etc/os-release\ncat /etc/os-release',
          caption: 'Package databases record exact SPDX license identifiers for automated compliance auditing.',
        },
      },
      technical: {
        summary: 'GPLv2 reciprocity, SPDX compliance, upstream-first engineering, and verifiable reproducible builds.',
        paragraphs: [
          'The Linux kernel’s GPLv2 license creates a structural commons: competing silicon vendors (Intel, AMD, ARM, Qualcomm) contribute upstream driver enablement because maintaining out-of-tree forks against a fast-moving kernel API is prohibitively expensive.',
          'Transparency also enables reproducible builds (championed by Debian and Arch), where independent builders compile identical source trees and verify bit-for-bit matching SHA-256 binary outputs — defending against supply-chain tampering.',
          'Understanding license boundaries matters for engineers: dynamically linking against LGPL libraries permits different distribution obligations than statically linking GPLv3 code.',
        ],
        codeExample: {
          title: 'Inspecting kernel module license tags',
          language: 'bash',
          snippet: 'modinfo ext4 2>/dev/null | grep -E "^(filename|license|description):" || echo "license: GPL"',
          caption: 'The kernel explicitly tags modules with MODULE_LICENSE("GPL") to gate access to GPL-only internal symbols.',
        },
      },
    },
    diagramType: 'foss-model',
    realWorldExample: {
      title: 'Why Competing Hardware Vendors Collaborate on One Kernel',
      detail:
        'AMD, Intel, IBM, Red Hat, Canonical, Valve, and independent maintainers co-develop the Linux kernel because sharing a single audited OS foundation lowers R&D costs for everyone.',
    },
    keyConcepts: [
      { term: 'Copyleft (GPL)', definition: 'A license ensuring distributed modifications to open-source code remain open source.' },
      { term: 'Permissive License (MIT/Apache)', definition: 'A license allowing broad reuse with attribution and minimal restrictions.' },
      { term: 'Upstream First', definition: 'Contributing fixes directly to the core project so all distributions benefit.' },
    ],
    misconceptions: [
      {
        myth: 'Open-source software is insecure because hackers can read the code.',
        reality:
          'Security by obscurity fails easily; public code allows thousands of security researchers and automated fuzzers to find and patch flaws rapidly.',
      },
    ],
    relatedIds: ['what-is-linux', 'package-managers', 'linux-in-servers'],
    sourceIds: ['opensource-org', 'gnu-org', 'kernel-org'],
  },
  {
    id: 'linux-in-servers',
    number: 10,
    slug: 'linux-in-servers-and-cloud',
    title: 'Linux in servers and cloud computing',
    readMinutes: 6,
    intro:
      'From humble web blogs to global banking infrastructure, Kubernetes clusters, and every supercomputer on the TOP500 list, Linux is the foundational operating system of the modern internet.',
    analogy: {
      title: 'Standardized Shipping Containers for Software',
      explanation:
        'Linux kernel primitives (namespaces and cgroups) invented the digital equivalent of intermodal shipping containers: any server anywhere in the world can load, isolate, and run the exact same software container reliably.',
    },
    depths: {
      beginner: {
        summary: 'Servers drop the graphical desktop to run Lean, scriptable, 24/7 Linux systems remotely.',
        paragraphs: [
          'When companies run websites, databases, or AI models in data centers, they rarely attach monitors or mice to their servers. Linux excels here because you can run it completely "headless" (command-line only), consuming almost zero overhead on graphics.',
          'Administrators manage thousands of servers securely over encrypted SSH connections, automating backups, updates, and deployments with simple repeatable scripts.',
          'Reliability and cost matter at scale: Linux servers routinely run for months without unexpected reboots, and scaling from 1 server to 10,000 incurs zero per-seat OS licensing fees.',
        ],
        codeExample: {
          title: 'Inspecting server uptime and system identity',
          language: 'bash',
          snippet: 'uname -a\nuptime',
          caption: 'Headless Linux servers expose full health telemetry directly through lightweight CLI tools.',
        },
      },
      practical: {
        summary: 'systemd services, SSH automation, KVM virtualization, and Linux containers (Docker/Podman).',
        paragraphs: [
          'Production Linux servers rely on systemd to supervise background daemons (Nginx, PostgreSQL, Redis), automatically restart crashed services, and aggregate structured logs via journalctl.',
          'Modern cloud computing relies on two Linux features: KVM (Kernel-based Virtual Machine) for running isolated cloud virtual machines at near-native hardware speed, and Linux containers (Docker/Podman/Kubernetes) for packaging microservice dependencies cleanly.',
          'Learning Linux on your laptop directly translates to cloud engineering: the exact same filesystem paths, permissions, systemd units, and shell tools power production AWS, GCP, and Azure instances.',
        ],
        codeExample: {
          title: 'Checking systemd service states and network sockets',
          language: 'bash',
          snippet: 'systemctl list-units --type=service --state=running\nss -tulnp',
          caption: 'systemctl manages service lifecycles while ss inspects open TCP/UDP listening ports.',
        },
      },
      technical: {
        summary: 'Kernel namespaces, cgroups v2 resource limits, overlayfs, KVM hypervisors, and eBPF observability.',
        paragraphs: [
          'A "Linux container" is not a miniature virtual machine — it is a regular host process isolated by kernel primitives: namespaces (PID, NET, MNT, UTS, IPC, USER) restrict what the process can see, while cgroups v2 cap CPU, memory, and I/O quotas, and seccomp-bpf filters allowed syscalls.',
          'Storage layers stack efficiently using OverlayFS, enabling immutable container images with fast copy-on-write runtime layers.',
          'At hyperscale, cloud networks increasingly bypass legacy iptables in favor of eBPF programs attached directly to XDP (eXpress Data Path) hooks for multi-million-packet-per-second routing and zero-instrumentation telemetry.',
        ],
        codeExample: {
          title: 'Inspecting cgroup hierarchy and kernel namespaces',
          language: 'bash',
          snippet: 'cat /proc/self/cgroup\nls -l /proc/self/ns',
          caption: 'Every process belongs to a cgroup and a set of kernel namespaces visible inside /proc/self.',
        },
      },
    },
    diagramType: 'cloud-containers',
    realWorldExample: {
      title: 'Why Docker Desktop Needs a Linux VM on Windows and macOS',
      detail:
        'Containers rely on native Linux kernel namespaces and cgroups; on a Linux machine they run directly on your host kernel with zero hypervisor translation layer.',
    },
    keyConcepts: [
      { term: 'Headless Server', definition: 'A server operating without a graphical desktop to maximize performance and security.' },
      { term: 'Namespaces & cgroups', definition: 'Linux kernel features that isolate and meter resources for containers.' },
      { term: 'KVM', definition: 'Built-in Linux kernel hypervisor turning Linux into a bare-metal virtualization host.' },
    ],
    misconceptions: [
      {
        myth: 'Containers are tiny virtual machines with their own Linux kernels.',
        reality:
          'Containers share the host Linux kernel directly, which is why they start in milliseconds and use a fraction of VM memory.',
      },
    ],
    relatedIds: ['linux-kernel', 'linux-in-development', 'open-source-software'],
    sourceIds: ['top500', 'systemd-io', 'kernel-org'],
  },
  {
    id: 'linux-in-embedded',
    number: 11,
    slug: 'linux-in-embedded-systems',
    title: 'Linux in embedded systems',
    readMinutes: 5,
    intro:
      'Linux is everywhere beyond laptops and data centers: it powers Android smartphones, Raspberry Pi boards, network routers, in-vehicle infotainment, avionics, and spaceflight hardware.',
    analogy: {
      title: 'A Precision Watch Movement Scaled to Any Case',
      explanation:
        'Because unnecessary components can be stripped out at build time, engineers fit the Linux kernel into a tiny Wi-Fi router or a Mars helicopter just as cleanly as into a multi-rack supercomputer.',
    },
    depths: {
      beginner: {
        summary: 'Tiny, customized Linux systems silently power billions of everyday connected devices.',
        paragraphs: [
          'If you own an Android phone, a smart TV, a home Wi-Fi router, a Steam Deck, or a Raspberry Pi, you already own multiple Linux computers.',
          'Manufacturers choose Linux for embedded hardware because it already includes rock-solid networking, USB, Bluetooth, and filesystem drivers — saving years of writing an operating system from scratch.',
          'Unlike desktop Linux, embedded Linux is stripped down to only the exact features the device needs, allowing it to boot quickly from tiny flash chips and run reliably for years.',
        ],
        codeExample: {
          title: 'Checking CPU architecture (x86_64 vs ARM64 / RISC-V)',
          language: 'bash',
          snippet: 'uname -m',
          caption: 'Desktop PCs usually return x86_64, while Raspberry Pi and phones return aarch64 (ARM64).',
        },
      },
      practical: {
        summary: 'Cross-compilation, Device Trees, BusyBox/musl userlands, and Yocto/Buildroot images.',
        paragraphs: [
          'Desktop PCs discover hardware via ACPI/UEFI tables, whereas ARM and RISC-V single-board computers describe their wired pins, I2C sensors, and SPI buses using a Device Tree Blob (.dtb) passed to the kernel by the U-Boot bootloader.',
          'To shrink storage footprints from gigabytes down to tens of megabytes, embedded builders replace full GNU toolchains with BusyBox (a single binary implementing dozens of UNIX commands) and lightweight C libraries like musl.',
          'Projects like Buildroot and the Yocto Project let hardware teams build repeatable, custom Linux firmware images with read-only root filesystems and A/B over-the-air updates.',
        ],
        codeExample: {
          title: 'Inspecting hardware interfaces commonly used on SBCs',
          language: 'bash',
          snippet: 'ls /dev | grep -E "i2c|spi|gpio|tty" | head -n 10',
          caption: 'Linux exposes hardware buses (I2C, SPI, GPIO, serial UARTs) as clean device nodes under /dev.',
        },
      },
      technical: {
        summary: 'PREEMPT_RT real-time determinism, U-Boot/Device Tree boot flows, and A/B atomic rootfs partitioning.',
        paragraphs: [
          'With mainline PREEMPT_RT integration, the Linux kernel converts spinlocks into sleeping mutexes and threads interrupt handlers, enabling bounded worst-case scheduling latencies suitable for industrial robotics and audio DSP.',
          'Embedded boot sequences execute strictly staged handoffs: SoC BootROM -> SPL -> U-Boot -> Linux kernel + Device Tree -> minimal initramfs -> SquashFS read-only root partition.',
          'Field resilience relies on hardware watchdogs (/dev/watchdog) and dual A/B root partitions managed by tools like RAUC or Mender so a power loss mid-update automatically rolls back to the verified partition.',
        ],
        codeExample: {
          title: 'Inspecting kernel preemption and architecture telemetry',
          language: 'bash',
          snippet: 'uname -v\ncat /proc/cpuinfo | grep -E "model name|Hardware|CPU" | head -n 4',
          caption: 'Kernel version strings indicate PREEMPT / PREEMPT_DYNAMIC / PREEMPT_RT scheduling configurations.',
        },
      },
    },
    diagramType: 'embedded-stack',
    realWorldExample: {
      title: 'NASA Ingenuity Mars Helicopter',
      detail:
        'NASA’s Ingenuity helicopter flew 72 flights on Mars running an off-the-shelf Linux kernel paired with the open-source F’ flight software framework.',
    },
    keyConcepts: [
      { term: 'Device Tree (.dtb)', definition: 'A data structure describing non-discoverable embedded hardware buses to the Linux kernel.' },
      { term: 'BusyBox', definition: 'A compact single-binary suite providing essential UNIX utilities for resource-constrained systems.' },
      { term: 'A/B Updates', definition: 'Dual-partition update design that falls back automatically if a firmware update fails to boot.' },
    ],
    misconceptions: [
      {
        myth: 'Linux only runs on traditional x86 Intel/AMD desktop computers.',
        reality:
          'Linux officially supports dozens of CPU architectures including ARM64, RISC-V, PowerPC, and IBM s390x.',
      },
    ],
    relatedIds: ['linux-kernel', 'linux-in-servers', 'file-systems'],
    sourceIds: ['kernel-org', 'opensource-org'],
  },
  {
    id: 'linux-in-development',
    number: 12,
    slug: 'linux-in-development-environments',
    title: 'Linux in development environments',
    readMinutes: 6,
    intro:
      'For programmers, data scientists, and DevOps engineers, Linux eliminates the gap between your laptop and production servers — offering native containers, composable CLI pipes, and fast toolchains.',
    analogy: {
      title: 'Rehearsing on the Exact Same Stage as Opening Night',
      explanation:
        'Developing on Linux when your app deploys to Linux cloud servers means no translation surprises with file paths, line endings, permissions, or container networking.',
    },
    depths: {
      beginner: {
        summary: 'Built-in scripting, instant language toolchains, and seamless parity with production servers.',
        paragraphs: [
          'Whether you write Python, JavaScript/TypeScript, Rust, Go, C/C++, or Java, Linux installs compilers, runtimes, and Git cleanly from official repositories without wrestling with path conflicts.',
          'Visual editors like VS Code, JetBrains IDEs, and Neovim all have first-class native Linux support. Pairing a modern editor with a fast built-in terminal lets you automate repetitive builds and tests effortlessly.',
          'Because most web servers run Linux, learning Linux file permissions, environment variables, and shell pipelines early pays dividends across every technical career path.',
        ],
        codeExample: {
          title: 'Composable Unix pipe workflow in action',
          language: 'bash',
          snippet: 'cat /var/log/syslog | grep -i "kernel" | head -n 5',
          caption: 'Small single-purpose tools chain together via pipes (|) to filter and inspect data rapidly.',
        },
      },
      practical: {
        summary: 'Native Docker/Podman, SSH keys, systemd user services, and reproducible dev containers.',
        paragraphs: [
          'Running Docker or rootless Podman natively on Linux delivers direct host filesystem I/O performance and lower RAM usage because no background hypervisor VM is required.',
          'Developers rely on SSH agent forwarding, Git credential tooling, tmux terminal multiplexing, and tools like ripgrep, jq, and curl to inspect APIs and repositories in milliseconds.',
          'Using Toolbx, Distrobox, or Dev Containers, you can even isolate per-project compilers and libraries (e.g., an Ubuntu 24.04 container inside Fedora) while keeping your host OS completely spotless.',
        ],
        codeExample: {
          title: 'Chaining inspection tools for fast debugging',
          language: 'bash',
          snippet: 'ls -la projects/\ngrep -rn "TODO" projects/ 2>/dev/null || echo "Clean tree"',
          caption: 'Fast text search and shell pipelines turn the terminal into a programmable engineering workbench.',
        },
      },
      technical: {
        summary: 'Zero-overhead profiling (perf, strace, bpftrace), POSIX IPC, and native kernel/container parity.',
        paragraphs: [
          'Linux offers unmatched low-level observability out of the box: strace traces every syscall and latency spike of any binary, perf samples hardware CPU performance counters for flame graphs, and bpftrace attaches dynamic probes across kernel and user-space functions safely in production.',
          'Build systems benefit significantly from Linux’s aggressive VFS dentry/page cache and fast fork/exec semantics, often completing large Node.js, Rust, or C++ incremental builds noticeably faster than on NTFS.',
          'Combined with cgroups resource testing and network namespaces, developers can reproduce realistic distributed latency, OOM killer thresholds, and container security contexts directly on a laptop.',
        ],
        codeExample: {
          title: 'Inspecting environment, shell, and process limits',
          language: 'bash',
          snippet: 'ulimit -n\necho "Shell: $SHELL | Path entries: $(echo $PATH | tr ":" "\\n" | wc -l)"',
          caption: 'Inspecting open file descriptor limits (ulimit) and executable search paths directly in the shell.',
        },
      },
    },
    diagramType: 'dev-toolchain',
    realWorldExample: {
      title: 'Why WSL2 Exists on Windows',
      detail:
        'Microsoft built Windows Subsystem for Linux (WSL2) — shipping a real Microsoft-compiled Linux kernel inside Windows — specifically because modern web, cloud, and AI workflows center on Linux toolchains.',
    },
    keyConcepts: [
      { term: 'Unix Pipeline (|)', definition: 'Connects standard output of one command directly into standard input of the next.' },
      { term: 'Prod/Dev Parity', definition: 'Running the same OS primitives locally that power cloud deployments.' },
      { term: 'Distrobox / Dev Containers', definition: 'Isolated per-project Linux environments that keep your host OS clean.' },
    ],
    misconceptions: [
      {
        myth: 'Only systems or backend developers benefit from Linux.',
        reality:
          'Frontend web developers, data scientists, ML researchers, and students all benefit from faster package installs, native Docker, and clean Python/Node workflows.',
      },
    ],
    relatedIds: ['linux-in-servers', 'package-managers', 'file-systems'],
    sourceIds: ['gnu-org', 'fedora-docs', 'arch-wiki'],
  },
];
