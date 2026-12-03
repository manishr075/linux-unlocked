import type { Distribution, QuizQuestion } from '../types';

export const DISTRIBUTIONS: Distribution[] = [
  {
    id: 'linux-mint',
    name: 'Linux Mint',
    tagline: 'Calm, familiar desktop built for effortless everyday computing.',
    lineage: 'Ubuntu LTS -> Debian',
    audience: 'Windows switchers, everyday home & office users, older hardware owners',
    difficulty: 'Beginner',
    desktopEnvironments: ['Cinnamon (Flagship)', 'MATE', 'XFCE'],
    packageManager: 'APT (.deb) + Flatpak (Flathub)',
    packageFormats: ['.deb', 'Flatpak'],
    releaseModel: 'Fixed LTS (2-year base, 5-year security support)',
    kernelPolicy: 'Ubuntu LTS + optional HWE newer kernels via Update Manager',
    tags: ['Beginner', 'General Desktop', 'Older Hardware', 'Stability'],
    description:
      'Linux Mint pairs Ubuntu’s vast software catalog and hardware support with a classic, zero-surprise Cinnamon desktop. Snap is disabled by default in favor of native .deb packages and full Flathub integration.',
    advantages: [
      'Immediately familiar bottom taskbar, menu, and system tray for Windows switchers.',
      'Includes built-in Timeshift system snapshots, Driver Manager, and Update Manager.',
      'XFCE edition runs smoothly on older laptops with 4 GB RAM.',
    ],
    limitations: [
      'Uses X11 by default (experimental Wayland support), so mixed-DPI/HDR setups lag behind Fedora/KDE.',
      'Older base kernel on initial release may need HWE upgrade for brand-new GPUs or Wi-Fi 7 chips.',
    ],
    officialUrl: 'https://linuxmint.com/',
    docsUrl: 'https://linuxmint-installation-guide.readthedocs.io/',
    accentHex: '#10B981',
    weights: {
      easeOfUse: 10,
      freshness: 5,
      stability: 9,
      gamingReady: 7,
      lowResource: 8,
      customization: 7,
      devEcosystem: 7,
    },
  },
  {
    id: 'ubuntu',
    name: 'Ubuntu',
    tagline: 'The world’s most widely documented desktop and cloud Linux standard.',
    lineage: 'Debian',
    audience: 'Beginners, developers, cloud/AI practitioners, enterprise workstations',
    difficulty: 'Beginner',
    desktopEnvironments: ['GNOME (Customized)', 'Official Flavors (Kubuntu, Xubuntu)'],
    packageManager: 'APT (.deb) + Snap + optional Flatpak',
    packageFormats: ['.deb', 'Snap'],
    releaseModel: 'LTS every 2 years (5-year standard support) + 6-month interim releases',
    kernelPolicy: 'Tested LTS kernel with automatic Hardware Enablement (HWE) updates',
    tags: ['Beginner', 'Developer', 'General Desktop', 'Stability'],
    description:
      'Backed by Canonical, Ubuntu is the single largest Linux desktop target for third-party vendors, hardware certifications (Dell, Lenovo, HP), and tutorials across the web.',
    advantages: [
      'Unmatched third-party vendor support, official tutorials, and enterprise LTS security support.',
      'Polished installer with ZFS/TPM experimental options and one-click proprietary NVIDIA drivers.',
      'Seamless parity with Ubuntu cloud images used across AWS, GCP, and Docker.',
    ],
    limitations: [
      'Heavy reliance on Canonical’s Snap packaging format (e.g., Firefox, Steam) is polarizing and can slightly slow first launch.',
      'Flatpak / Flathub is not pre-enabled out of the box.',
    ],
    officialUrl: 'https://ubuntu.com/desktop',
    docsUrl: 'https://help.ubuntu.com/',
    accentHex: '#F97316',
    weights: {
      easeOfUse: 9,
      freshness: 6,
      stability: 9,
      gamingReady: 8,
      lowResource: 6,
      customization: 6,
      devEcosystem: 9,
    },
  },
  {
    id: 'fedora',
    name: 'Fedora Workstation',
    tagline: 'Clean, upstream-first workstation balancing modern kernels with strong polish.',
    lineage: 'Independent (Upstream to Red Hat Enterprise Linux)',
    audience: 'Developers, modern laptop owners, GNOME & KDE enthusiasts',
    difficulty: 'Intermediate',
    desktopEnvironments: ['GNOME (Flagship)', 'KDE Plasma Desktop', 'Sway / XFCE Spins'],
    packageManager: 'DNF (.rpm) + Flatpak',
    packageFormats: ['.rpm', 'Flatpak'],
    releaseModel: 'Semi-annual point release (every 6 months, ~13 months support each)',
    kernelPolicy: 'Rapid mainline kernel updates throughout each release cycle',
    tags: ['Developer', 'General Desktop', 'Gaming'],
    description:
      'Fedora Workstation leads desktop Linux engineering — shipping vanilla GNOME, Wayland, PipeWire, Btrfs, and SELinux hardening by default alongside fresh kernels for modern laptops.',
    advantages: [
      'Ships recent Linux kernels and Mesa graphics drivers quickly — ideal for new AMD/Intel laptops.',
      'Clean, unmodified GNOME or KDE Plasma experience with strong SELinux security defaults.',
      'First-class developer tooling (Podman, Toolbx, recent GCC/Python/Rust toolchains).',
    ],
    limitations: [
      'Strict open-source defaults require enabling RPM Fusion repositories for proprietary NVIDIA drivers and some H.264/HEVC codecs.',
      'Upgrading between major releases every 6–12 months is more frequent than LTS distros.',
    ],
    officialUrl: 'https://fedoraproject.org/workstation/',
    docsUrl: 'https://docs.fedoraproject.org/',
    accentHex: '#3B82F6',
    weights: {
      easeOfUse: 8,
      freshness: 9,
      stability: 8,
      gamingReady: 8,
      lowResource: 6,
      customization: 7,
      devEcosystem: 10,
    },
  },
  {
    id: 'pop-os',
    name: 'Pop!_OS',
    tagline: 'Hardware-tuned Ubuntu derivative built for creators, engineers, and gamers.',
    lineage: 'Ubuntu LTS -> Debian',
    audience: 'NVIDIA/AMD gamers, software engineers, STEM & AI workstations',
    difficulty: 'Beginner',
    desktopEnvironments: ['COSMIC (Rust-based / GNOME heritage)'],
    packageManager: 'APT (.deb) + Flatpak (Flathub built-in)',
    packageFormats: ['.deb', 'Flatpak'],
    releaseModel: 'Ubuntu LTS base with System76 accelerated kernel & driver updates',
    kernelPolicy: 'Continuously updated kernels and Mesa/NVIDIA graphics stacks on an LTS base',
    tags: ['Beginner', 'Gaming', 'Developer'],
    description:
      'Engineered by Linux hardware maker System76, Pop!_OS streamlines out-of-the-box GPU setup with a dedicated NVIDIA ISO, built-in keyboard window tiling, and Flathub integration.',
    advantages: [
      'Dedicated NVIDIA ISO pre-installs proprietary graphics drivers and hybrid GPU switching cleanly.',
      'Built-in optional auto-tiling and workspace workflows loved by developers.',
      'Updated kernels and Mesa drivers arrive faster than stock Ubuntu LTS.',
    ],
    limitations: [
      'COSMIC desktop transition introduces a newer desktop codebase compared to long-established GNOME/Cinnamon.',
      'Smaller community than mainline Ubuntu or Fedora if you hit obscure edge cases.',
    ],
    officialUrl: 'https://pop.system76.com/',
    docsUrl: 'https://support.system76.com/',
    accentHex: '#06B6D4',
    weights: {
      easeOfUse: 9,
      freshness: 7,
      stability: 8,
      gamingReady: 10,
      lowResource: 6,
      customization: 8,
      devEcosystem: 9,
    },
  },
  {
    id: 'debian',
    name: 'Debian',
    tagline: 'Community-governed bedrock prized for uncompromising stability and longevity.',
    lineage: 'Independent (Root of Ubuntu, Mint, Pop!_OS)',
    audience: 'Stability-focused desktop users, sysadmins, servers, older PCs',
    difficulty: 'Intermediate',
    desktopEnvironments: ['GNOME', 'KDE Plasma', 'XFCE', 'Cinnamon', 'LXQt'],
    packageManager: 'APT (.deb) + optional Flatpak',
    packageFormats: ['.deb', 'Flatpak'],
    releaseModel: 'Fixed Stable (~every 2 years, 3+5 year LTS security support)',
    kernelPolicy: 'Frozen LTS kernel per release (newer kernels available via Backports)',
    tags: ['Stability', 'Older Hardware', 'Developer', 'General Desktop'],
    description:
      'Debian is a purely volunteer-run foundation project famous for its Social Contract, strict quality testing, minimal bloat, and rock-solid predictability across servers and desktops.',
    advantages: [
      'Virtually zero surprise changes during a multi-year release lifecycle.',
      'Independent community governance with no corporate commercial agenda.',
      'Supports almost every desktop environment cleanly during installation.',
    ],
    limitations: [
      'Packages and kernel versions age noticeably over its 2-year cycle (newest hardware may require Debian Backports).',
      'Installer and post-install setup (Flatpak, sudo tuning, non-free codecs) feel more utilitarian than Mint or Zorin.',
    ],
    officialUrl: 'https://www.debian.org/',
    docsUrl: 'https://www.debian.org/doc/',
    accentHex: '#EC4899',
    weights: {
      easeOfUse: 6,
      freshness: 4,
      stability: 10,
      gamingReady: 6,
      lowResource: 9,
      customization: 8,
      devEcosystem: 8,
    },
  },
  {
    id: 'opensuse',
    name: 'openSUSE (Tumbleweed & Leap)',
    tagline: 'Precision-engineered rolling and stable editions with automatic Btrfs rollbacks.',
    lineage: 'Independent (Related to SUSE Linux Enterprise)',
    audience: 'Power users, KDE Plasma fans, reliability-minded enthusiasts',
    difficulty: 'Intermediate',
    desktopEnvironments: ['KDE Plasma (Standout)', 'GNOME', 'XFCE'],
    packageManager: 'Zypper (.rpm) + Flatpak',
    packageFormats: ['.rpm', 'Flatpak'],
    releaseModel: 'Tumbleweed (Automated QA Rolling) or Leap (Enterprise-aligned Fixed)',
    kernelPolicy: 'Latest tested mainline kernel on Tumbleweed; LTS enterprise kernel on Leap',
    tags: ['Developer', 'Gaming', 'Stability', 'Customisation'],
    description:
      'openSUSE combines openQA automated testing with Btrfs + Snapper out of the box: every update creates an automatic snapshot you can boot back into directly from the startup menu if anything breaks.',
    advantages: [
      'Best-in-class Btrfs + Snapper rollback protection built in by default.',
      'Tumbleweed delivers rolling freshness with rigorous automated openQA testing.',
      'YaST graphical administration suite exposes deep system controls cleanly.',
    ],
    limitations: [
      'Proprietary multimedia codecs require adding the Packman repository.',
      'Tumbleweed rolling updates can be large and frequent compared to fixed-release distros.',
    ],
    officialUrl: 'https://www.opensuse.org/',
    docsUrl: 'https://doc.opensuse.org/',
    accentHex: '#22C55E',
    weights: {
      easeOfUse: 7,
      freshness: 9,
      stability: 9,
      gamingReady: 8,
      lowResource: 6,
      customization: 9,
      devEcosystem: 9,
    },
  },
  {
    id: 'zorin-os',
    name: 'Zorin OS',
    tagline: 'Design-forward transitional desktop crafted specifically for Windows and macOS switchers.',
    lineage: 'Ubuntu LTS -> Debian',
    audience: 'Complete beginners, schools, families, older PC revivals (Lite)',
    difficulty: 'Beginner',
    desktopEnvironments: ['Zorin Desktop (GNOME-based)', 'XFCE (Lite)'],
    packageManager: 'APT (.deb) + Flatpak + Snap',
    packageFormats: ['.deb', 'Flatpak', 'Snap'],
    releaseModel: 'Fixed LTS aligned with Ubuntu LTS',
    kernelPolicy: 'Ubuntu LTS HWE kernel for broad tested hardware support',
    tags: ['Beginner', 'General Desktop', 'Older Hardware'],
    description:
      'Zorin OS prioritizes approachability and visual cohesion, offering an Appearance switcher for familiar layouts, curated Software catalog, and helpful guidance when users click Windows .exe files.',
    advantages: [
      'Exceptionally welcoming onboarding and visual polish for first-time Linux users.',
      'Supports APT, Flathub, and Snap directly from one unified Software app.',
      'Zorin OS Lite breathes life into aging laptops smoothly.',
    ],
    limitations: [
      'Core edition is free, but additional desktop layouts (like macOS-style) require the paid Pro edition.',
      'Lags slightly behind Ubuntu’s newest LTS release schedule while polishing its desktop extensions.',
    ],
    officialUrl: 'https://zorin.com/os/',
    docsUrl: 'https://help.zorin.com/',
    accentHex: '#60A5FA',
    weights: {
      easeOfUse: 10,
      freshness: 5,
      stability: 8,
      gamingReady: 7,
      lowResource: 8,
      customization: 6,
      devEcosystem: 6,
    },
  },
  {
    id: 'arch-linux',
    name: 'Arch Linux',
    tagline: 'Minimal, do-it-yourself rolling distribution paired with the finest wiki in Linux.',
    lineage: 'Independent',
    audience: 'Advanced learners, customizers, enthusiasts who want total architectural clarity',
    difficulty: 'Advanced',
    desktopEnvironments: ['User-selected (GNOME, KDE, Hyprland, Sway, or CLI-only)'],
    packageManager: 'Pacman (.pkg.tar.zst) + AUR (Community Build Scripts)',
    packageFormats: ['Pacman pkg', 'Flatpak', 'AUR'],
    releaseModel: 'Pure Rolling Release (continuous upstream packages)',
    kernelPolicy: 'Latest stable upstream Linux kernel (plus optional linux-lts)',
    tags: ['Customisation', 'Developer', 'Gaming', 'Older Hardware'],
    description:
      'Arch Linux starts with a clean command-line base and puts you in full charge of choosing your bootloader, filesystem, desktop, and services — rewarding hands-on learners with unmatched transparency and speed.',
    advantages: [
      'Zero unwanted pre-installed software; you understand every single component on your machine.',
      'Pacman is remarkably fast, and the ArchWiki is the gold-standard Linux technical manual.',
      'Immediate access to newest kernels, Mesa drivers, and niche packages via the AUR.',
    ],
    limitations: [
      'Requires manual setup (or archinstall CLI) and reading Arch News before major updates.',
      'Not recommended if you want a zero-maintenance computer that never asks for manual intervention.',
    ],
    officialUrl: 'https://archlinux.org/',
    docsUrl: 'https://wiki.archlinux.org/',
    accentHex: '#8B5CF6',
    weights: {
      easeOfUse: 3,
      freshness: 10,
      stability: 6,
      gamingReady: 9,
      lowResource: 9,
      customization: 10,
      devEcosystem: 9,
    },
  },
  {
    id: 'bazzite',
    name: 'Bazzite',
    tagline: 'Immutable gaming-first Fedora Atomic OS with Proton, Steam & GPU drivers preconfigured.',
    lineage: 'Universal Blue -> Fedora Atomic (Kinoite / Silverblue)',
    audience: 'PC gamers, handheld owners, and newcomers wanting unbreakable rollback updates',
    difficulty: 'Beginner',
    desktopEnvironments: ['KDE Plasma 6 (Wayland)', 'GNOME', 'Steam Gaming Mode'],
    packageManager: 'rpm-ostree (atomic image) + Flatpak (Flathub) + Distrobox',
    packageFormats: ['Flatpak', 'OCI Atomic Image', 'Distrobox'],
    releaseModel: 'Atomic image-based releases synced cleanly with upstream Fedora',
    kernelPolicy: 'Custom gaming-tuned Fedora kernel with Valve/fsync & handheld patches baked in',
    tags: ['Gaming', 'Beginner', 'Stability'],
    description:
      'Built on Fedora Atomic via Universal Blue, Bazzite ships GPU drivers (including NVIDIA Explicit Sync images), Steam/Proton, and audio tweaks out of the box while keeping the core OS read-only so updates roll back cleanly on failure.',
    advantages: [
      'Virtually unbreakable read-only base OS with 1-click boot rollback on update issues.',
      'Dedicated NVIDIA images pre-bundle open-kernel drivers, Wayland Explicit Sync, and Gamescope.',
      'Full Flatpak desktop store plus Distrobox containers for APT/AUR CLI packages without risking host stability.',
    ],
    limitations: [
      'Traditional dnf/apt root mutations are discouraged; CLI dev tools belong inside Distrobox/Toolbx containers.',
      'Kernel-level Windows anti-cheat titles (Valorant, kernel EA AC) still block Linux regardless of distro.',
    ],
    officialUrl: 'https://bazzite.gg/',
    docsUrl: 'https://docs.bazzite.gg/',
    accentHex: '#A855F7',
    weights: {
      easeOfUse: 8,
      freshness: 9,
      stability: 9,
      gamingReady: 10,
      lowResource: 5,
      customization: 7,
      devEcosystem: 8,
    },
  },
];

export const DISTRO_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'experience',
    prompt: 'How comfortable are you configuring an operating system?',
    helper: 'Be honest — choosing a calm starting point saves hours later.',
    options: [
      {
        id: 'new',
        label: 'Brand new to Linux — I want everything ready out of the box',
        detail: 'Graphical setup, familiar taskbar, zero terminal required.',
        scores: { easeOfUse: 3, stability: 2 },
      },
      {
        id: 'comfortable',
        label: 'Comfortable learning — I enjoy clean modern tech and occasional CLI',
        detail: 'Balanced polish with up-to-date kernels and dev workflows.',
        scores: { freshness: 2, devEcosystem: 2, easeOfUse: 1 },
      },
      {
        id: 'tinkerer',
        label: 'Hands-on tinkerer — I want to assemble and customize every layer',
        detail: 'Happy reading documentation and owning full system configuration.',
        scores: { customization: 3, freshness: 2 },
      },
    ],
  },
  {
    id: 'primary-use',
    prompt: 'What is your primary daily workload?',
    helper: 'All distributions handle browsing and documents; pick your heaviest demand.',
    options: [
      {
        id: 'everyday',
        label: 'Everyday browsing, office docs, media & family use',
        detail: 'Predictable updates and low friction.',
        scores: { easeOfUse: 3, stability: 2 },
      },
      {
        id: 'dev',
        label: 'Software development, containers, cloud & CS studies',
        detail: 'Fresh compilers, Podman/Docker, clean terminal ergonomics.',
        scores: { devEcosystem: 3, freshness: 2 },
      },
      {
        id: 'gaming',
        label: 'PC gaming (Steam/Proton) & GPU-heavy tasks',
        detail: 'Recent Mesa/NVIDIA drivers and up-to-date kernels.',
        scores: { gamingReady: 3, freshness: 2 },
      },
      {
        id: 'revive',
        label: 'Reviving an older laptop or low-RAM PC (4–8 GB RAM)',
        detail: 'Lightweight desktop defaults and lean background services.',
        scores: { lowResource: 3, stability: 2 },
      },
    ],
  },
  {
    id: 'updates',
    prompt: 'Which software update rhythm matches your temperament?',
    helper: 'Stability and bleeding-edge freshness sit on opposite ends of a spectrum.',
    options: [
      {
        id: 'lts',
        label: 'Calm & predictable (major changes only every 2+ years)',
        detail: 'Security patches arrive quietly without altering workflows.',
        scores: { stability: 3, easeOfUse: 1 },
      },
      {
        id: 'balanced',
        label: 'Balanced semi-annual updates (every 6 months)',
        detail: 'Fresh desktop & kernels while still curated and tested.',
        scores: { freshness: 2, stability: 2 },
      },
      {
        id: 'rolling',
        label: 'Continuous rolling updates (always newest software)',
        detail: 'Latest kernels and desktop releases as soon as tested.',
        scores: { freshness: 3, customization: 2 },
      },
    ],
  },
  {
    id: 'hardware',
    prompt: 'How recent is your computer hardware and graphics card?',
    helper: 'Brand-new GPUs and Wi-Fi chips benefit strongly from recent kernels.',
    options: [
      {
        id: 'brand-new',
        label: 'Very new (< 18 months) or latest AMD/Intel laptop',
        detail: 'Needs recent upstream Linux kernel and firmware.',
        scores: { freshness: 3, gamingReady: 1 },
      },
      {
        id: 'nvidia',
        label: 'Dedicated NVIDIA GeForce / RTX graphics card',
        detail: 'Benefits from smooth proprietary driver onboarding.',
        scores: { gamingReady: 3, easeOfUse: 2 },
      },
      {
        id: 'mature',
        label: '2–6 years old mainstream laptop or desktop',
        detail: 'Broadly supported across every Linux kernel.',
        scores: { stability: 2, easeOfUse: 2 },
      },
      {
        id: 'aging',
        label: 'Older hardware (7+ years old or limited RAM)',
        detail: 'Prioritizes lightweight desktops like XFCE.',
        scores: { lowResource: 3, stability: 2 },
      },
    ],
  },
  {
    id: 'interface',
    prompt: 'What desktop layout feels most natural to you?',
    helper: 'You can customize any desktop, but great defaults matter.',
    options: [
      {
        id: 'windows-like',
        label: 'Classic bottom taskbar, app menu & system tray',
        detail: 'Cinnamon, KDE Plasma, or Zorin layouts.',
        scores: { easeOfUse: 2, stability: 1 },
      },
      {
        id: 'minimal-gnome',
        label: 'Clean top bar, trackpad gestures & distraction-free overview',
        detail: 'Modern GNOME / COSMIC style.',
        scores: { devEcosystem: 2, freshness: 1 },
      },
      {
        id: 'custom-tiling',
        label: 'Deep customization or keyboard-driven tiling',
        detail: 'KDE Plasma power controls, auto-tiling, or custom WM.',
        scores: { customization: 3 },
      },
    ],
  },
  {
    id: 'safety-net',
    prompt: 'What matters most when maintaining your system long-term?',
    helper: 'Every distro handles recovery and support differently.',
    options: [
      {
        id: 'huge-community',
        label: 'Largest beginner documentation & vendor compatibility',
        detail: 'Easy answers whenever you search a question.',
        scores: { easeOfUse: 3, devEcosystem: 1 },
      },
      {
        id: 'snapshots',
        label: 'Built-in snapshot rollbacks & rock-solid reliability',
        detail: 'Ability to undo updates cleanly.',
        scores: { stability: 3, customization: 1 },
      },
      {
        id: 'minimal-control',
        label: 'Minimal bloat & complete understanding of every package',
        detail: 'No opinionated abstractions getting in the way.',
        scores: { customization: 3, lowResource: 1 },
      },
    ],
  },
];

export interface RankedDistroMatch {
  distro: Distribution;
  score: number;
  matchPercent: number;
  whyItFits: string;
  keyTradeoff: string;
}

export function scoreDistributions(
  answers: Record<string, string>,
  distros: Distribution[] = DISTRIBUTIONS,
): RankedDistroMatch[] {
  const preferenceVector: Record<keyof Distribution['weights'], number> = {
    easeOfUse: 0,
    freshness: 0,
    stability: 0,
    gamingReady: 0,
    lowResource: 0,
    customization: 0,
    devEcosystem: 0,
  };

  for (const question of DISTRO_QUIZ_QUESTIONS) {
    const selectedId = answers[question.id];
    const opt = question.options.find((o) => o.id === selectedId);
    if (!opt) continue;
    for (const [key, val] of Object.entries(opt.scores)) {
      const k = key as keyof Distribution['weights'];
      preferenceVector[k] += val ?? 0;
    }
  }

  const totalWeight = Object.values(preferenceVector).reduce((a, b) => a + b, 0);
  const maxPossible = totalWeight > 0 ? totalWeight * 10 : 100;

  const ranked = distros
    .map((distro) => {
      let raw = 0;
      if (totalWeight === 0) {
        raw = distro.weights.easeOfUse * 5 + distro.weights.stability * 5;
      } else {
        for (const key of Object.keys(preferenceVector) as Array<keyof Distribution['weights']>) {
          raw += preferenceVector[key] * distro.weights[key];
        }
      }

      // Apply transparent guardrail: avoid ranking Arch #1 for users who requested beginner out-of-the-box setup
      if (answers.experience === 'new' && distro.difficulty === 'Advanced') {
        raw *= 0.55;
      }

      const matchPercent = Math.min(99, Math.max(42, Math.round((raw / maxPossible) * 100)));
      const topTraits = (Object.keys(preferenceVector) as Array<keyof Distribution['weights']>)
        .filter((k) => preferenceVector[k] > 0)
        .sort((a, b) => preferenceVector[b] * distro.weights[b] - preferenceVector[a] * distro.weights[a])
        .slice(0, 2);

      const traitLabels: Record<keyof Distribution['weights'], string> = {
        easeOfUse: 'approachable onboarding',
        freshness: 'modern kernels & drivers',
        stability: 'predictable long-term stability',
        gamingReady: 'out-of-the-box GPU/gaming readiness',
        lowResource: 'lean memory footprint',
        customization: 'deep system customization',
        devEcosystem: 'strong developer ecosystem',
      };

      const whyItFits =
        topTraits.length > 0
          ? `Strong alignment with your priority for ${topTraits.map((t) => traitLabels[t]).join(' and ')}.`
          : distro.tagline;

      return {
        distro,
        score: raw,
        matchPercent,
        whyItFits,
        keyTradeoff: distro.limitations[0],
      };
    })
    .sort((a, b) => b.score - a.score);

  return ranked;
}
