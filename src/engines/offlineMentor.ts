import type { ExplanationDepth } from '../types';
import type { MigrationAuditPlanPayload } from '../types/api';
import { ATLAS_ARTICLES } from '../data/atlas';
import { DISCOVER_MODULES } from '../data/discover';
import { DISTRIBUTIONS } from '../data/distributions';
import { decodeHardwareProbe } from './hardwareDecoder';
import { searchAllDomains } from './search';

interface OfflineChatInput {
  messages: Array<{ role: 'user' | 'model'; text: string }>;
  context?: string;
}

/**
 * Deterministic, local educational fallback when static hosting (GitHub Pages /
 * Cloudflare Pages) or an unconfigured server lacks a live Gemini API proxy.
 */
export function generateOfflineMentorReply(input: OfflineChatInput): {
  text: string;
  model: string;
} {
  const latestUser =
    [...input.messages].reverse().find((m) => m.role === 'user')?.text.trim() ?? '';
  const lower = latestUser.toLowerCase();

  // 1. Hardware probe snippet pasted directly into Ask Mentor
  const probed = decodeHardwareProbe(latestUser);
  if (probed.length > 0) {
    const bullets = probed
      .slice(0, 4)
      .map(
        (hw) =>
          `- **${hw.subsystem}** (\`${hw.vendorId ?? '?'}:${hw.deviceId ?? '?'}\`) — **${hw.status}** · Driver: \`${hw.kernelDriver}\`. ${hw.guidance}`,
      )
      .join('\n');
    return {
      model: 'Offline Knowledge Engine',
      text: `### Offline Hardware Probe Match\n${bullets}\n\n> *Static offline mode — cross-check exact IDs on [linux-hardware.org](https://linux-hardware.org/) or boot a Live session to verify real-world peripherals.*`,
    };
  }

  // 2. Targeted high-frequency architecture & migration questions
  const tips: string[] = [];
  if (/\b(bitlocker|fast startup|dual[- ]boot|no[- ]usb|fat32|grub|partition|shrink)\b/.test(lower)) {
    tips.push(
      '### Pre-Install & Partition Safety\n- **Suspend BitLocker** and back up the 48-digit Microsoft recovery key before shrinking any Windows volume.\n- Disable Windows **Fast Startup** (`powercfg /h off`) so the NTFS journal closes cleanly.\n- Keep the existing **FAT32 EFI System Partition (`/boot/efi`)** untouched (never format it).\n- For **No-USB Partition Install**, stage the ISO onto a separate ~10 GB `FAT32` partition (`LIVE_ISO`) or configure **GRUB2 loopback** with `toram`, and format *only* your separate target `ext4`/`Btrfs` partition.',
    );
  }
  if (/\b(ring ?0|ring ?3|kernel|syscall|distro|distribution|nvme|dma)\b/.test(lower)) {
    tips.push(
      '### Kernel vs User Space Architecture\n- Applications execute unprivileged in **Ring 3 (User Space)** and invoke kernel capabilities safely via **system calls (`open()`, `read()`, `execve()`)**.\n- **Ring 0 (Linux Kernel)** owns CPU scheduling, virtual memory, block I/O (NVMe DMA into the Linux page cache), and hardware drivers.\n- **Distributions** share that same upstream Linux kernel architecture while swapping desktop environments (GNOME, KDE, Cinnamon), package formats (`apt`, `dnf`, `pacman`), and update cadences.',
    );
  }
  if (/\b(nvidia|amd|radeon|wi-?fi|realtek|broadcom|intel|gpu|gaming|proton|anti-?cheat)\b/.test(lower)) {
    tips.push(
      '### Hardware & Compatibility Reality Check\n- **AMD & Intel GPUs / Intel AX Wi-Fi**: In-tree drivers (`amdgpu`, `i915`/`xe`, `iwlwifi`) ship pre-loaded in every modern ISO.\n- **NVIDIA**: Choose the Pop!_OS NVIDIA ISO, enable Ubuntu Additional Drivers, or install RPM Fusion on Fedora for signed proprietary/open-kernel modules.\n- **Realtek / Broadcom Wi-Fi & Anti-Cheat**: Keep Ethernet/USB tethering handy on setup, and verify titles on **ProtonDB** and **AreWeAntiCheatYet.com** before deleting Windows.',
    );
  }

  // 3. Curated corpus search hits across all 6 platform domains
  const terms = latestUser
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 4)
    .join(' ');
  const grouped = searchAllDomains(terms || 'linux kernel');
  const flatHits = Object.values(grouped)
    .flat()
    .slice(0, 4);

  const referencesSection =
    flatHits.length > 0
      ? `### Related Platform References\n${flatHits
          .map((hit) => `- **${hit.title}** (${hit.domain}): ${hit.subtitle}`)
          .join('\n')}`
      : '';

  const body = [
    tips.join('\n\n'),
    referencesSection,
    '### Next Hands-On Step\n- Test Linux risk-free in our in-memory **Terminal Playground** (`lsblk`, `lspci -nnk`, `dmesg`) or simulate BIOS/EFI boot flags in `/migration#live-usb-lab`.',
    '> *Generated offline from local Linux Unlocked reference datasets (no external Gemini API server required).*',
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    model: 'Offline Knowledge Engine',
    text: body,
  };
}

/**
 * Generates an instant local explanation summary matching depth when /api/ai/explain
 * is unavailable on static hosting.
 */
export function generateOfflineQuickExplain(
  topic: string,
  depth: ExplanationDepth,
): { text: string; model: string } {
  const lower = topic.trim().toLowerCase();
  const discover = DISCOVER_MODULES.find((m) => {
    const t = m.title.toLowerCase();
    const slug = m.id.replace(/-/g, ' ');
    return lower.includes(t) || t.includes(lower) || lower.includes(slug);
  });
  if (discover) {
    const d = discover.depths[depth];
    return {
      model: 'Offline Knowledge Engine',
      text: `**${discover.title} (${depth})**\n\n${d.summary}\n\n- ${d.paragraphs.slice(0, 2).join('\n- ')}`,
    };
  }

  const atlas = ATLAS_ARTICLES.find((a) => {
    const t = a.title.toLowerCase();
    const cat = a.category.toLowerCase();
    return lower.includes(t) || t.includes(lower) || lower.includes(cat);
  });
  if (atlas) {
    const firstSection = atlas.depths[depth]?.sections[0];
    const detail = firstSection ? `${firstSection.heading}: ${firstSection.body[0] ?? ''}` : atlas.summary;
    return {
      model: 'Offline Knowledge Engine',
      text: `**${atlas.title} (${depth})**\n\n${detail}\n\n- ${atlas.keyTakeaways.slice(0, 2).join('\n- ')}`,
    };
  }

  const distro = DISTRIBUTIONS.find((d) => lower.includes(d.name.toLowerCase()));
  if (distro) {
    return {
      model: 'Offline Knowledge Engine',
      text: `**${distro.name}** — ${distro.tagline}\n\n- Package manager: \`${distro.packageManager}\` (${distro.releaseModel})\n- Trade-off: ${distro.limitations[0]}`,
    };
  }

  const hits = Object.values(searchAllDomains(topic)).flat().slice(0, 3);
  if (hits.length > 0) {
    return {
      model: 'Offline Knowledge Engine',
      text: `### Offline Summary: ${topic}\n${hits
        .map((h) => `- **${h.title}**: ${h.subtitle}`)
        .join('\n')}`,
    };
  }

  return {
    model: 'Offline Knowledge Engine',
    text: `**${topic}**: Inspect related architecture lessons in /discover, command references in /terminal, or hardware status cards in /compatibility.`,
  };
}

/**
 * Produces a structured, deterministic pre-flight risk & rollback audit from a
 * MigrationAuditPlanPayload when static hosting has no live Gemini backend.
 */
export function generateOfflineMigrationAudit(plan: Partial<MigrationAuditPlanPayload>): {
  text: string;
  model: string;
} {
  const blockers: string[] = [];
  const actions: string[] = [];
  const appsText = (plan.selectedSoftware ?? []).join(' ').toLowerCase();

  if (appsText.includes('proctored exams') || appsText.includes('lockdown browser')) {
    blockers.push('**Proctored exams** may require a supported physical device. Confirm the approved operating systems with your school and complete a practice exam before switching.');
  }
  if (appsText.includes('adobe')) {
    blockers.push('**Adobe Creative Cloud selected**: Keep a supported system until you have tested alternatives with real projects.');
  }
  if (appsText.includes('anti-cheat') || appsText.includes('anticheat')) {
    blockers.push('**Kernel Anti-Cheat Multiplayer selected**: Check every competitive title on **AreWeAntiCheatYet.com** before removing Windows.');
  }
  if (appsText.includes('office')) {
    blockers.push('**Microsoft Office desktop workflows**: Test documents in LibreOffice. Excel for the web cannot run VBA macros.');
  }

  if ((plan.gpuVendor ?? '').includes('NVIDIA')) {
    actions.push('Use **Pop!_OS NVIDIA ISO**, Ubuntu Additional Drivers, or RPM Fusion (`nvidia-open` / proprietary) instead of defaulting solely to `nouveau`.');
  }
  if ((plan.wifiChipset ?? '').includes('Realtek') || (plan.wifiChipset ?? '').includes('Broadcom')) {
    actions.push('Test **Wi-Fi in Live Session first** and keep USB phone tethering or Ethernet available in case proprietary firmware blobs are needed.');
  }

  if (plan.installMethod === 'No-USB Partition Install') {
    actions.push(
      'For **No-USB Partition Install**: disable Fast Startup (`powercfg /h off`), suspend BitLocker, verify FAT32 single-file 4 GiB limit (or use GRUB2 loopback with `toram`), and **never format** the `LIVE_ISO` partition or `/boot/efi` during setup.',
    );
  } else if (plan.installMethod === 'Dual Boot') {
    actions.push(
      'For **Dual Boot**: record your **48-digit BitLocker recovery key**, confirm NVMe is on **AHCI** (not Intel VMD/RST), and mount the shared `/boot/efi` ESP without formatting it.',
    );
  } else if (plan.installMethod === 'Full Clean Install') {
    actions.push(
      'For **Full Clean Install**: confirm verified **3-2-1 offline backups** are physically unplugged before formatting the target SSD.',
    );
  }

  actions.push(`Inspect live kernel detection via \`lspci -nnk && lsusb && lsblk\` inside **${plan.targetDistro ?? 'your chosen distribution'}** Live environment before committing changes.`);

  const blockerSection =
    blockers.length > 0
      ? blockers.map((b) => `- ${b}`).join('\n')
      : '- Review the requirements of each essential app directly with its publisher.';

  return {
    model: 'Offline Migration Auditor',
    text: `### 1. Top Software & Hardware Risks\n${blockerSection}\n\n### 2. Required Action Plan (${plan.installMethod ?? 'Selected Path'})\n${actions.map((a) => `- ${a}`).join('\n')}\n\n### 3. Readiness Snapshot\n- Backups verified: \`${plan.backupsCompleted ?? '0/5'}\` · Pre-install checks: \`${plan.readinessCompleted ?? '0/5'}\`\n- Recovery step: Always preserve a copy of your BitLocker key and offline data backup before changing disks. Test restoring a file before you proceed.\n\n> *Static offline pre-flight analysis — verify exact PCI/USB IDs on \`/compatibility\`.*`,
  };
}
