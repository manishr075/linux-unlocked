import test from 'node:test';
import assert from 'node:assert/strict';
import { DISTRIBUTIONS, scoreDistributions } from '../data/distributions';
import { DEFAULT_MIGRATION_STATE, generateMigrationMarkdown } from '../data/migration';
import { ATLAS_ARTICLES } from '../data/atlas';
import { ATLAS_FEATURED_PREVIEWS } from '../data/atlasFeatured';
import { filterTranslatorEntries } from '../data/appTranslator';
import { DEFAULT_FLATPAK_PERMISSIONS, resolveExeAdvice } from '../data/desktopApps';
import { GRAPHICS_STACK_SPECS } from '../data/graphicsStack';
import {
  probeBrowserGraphicsCapabilities,
  runInlineWasmSumBench,
} from './browserProbe';
import { calculatePartitionPlan, generateGrubLoopbackEntry } from './grubLoopback';
import {
  generateOfflineMentorReply,
  generateOfflineMigrationAudit,
  generateOfflineQuickExplain,
} from './offlineMentor';
import { searchAllDomains } from './search';

test('Quiz scoring ranks beginner-friendly distros ahead of Arch for brand-new users', () => {
  const ranked = scoreDistributions({
    experience: 'new',
    'primary-use': 'everyday',
    updates: 'lts',
    hardware: 'mature',
    interface: 'windows-like',
    'safety-net': 'huge-community',
  });

  assert.equal(ranked.length, DISTRIBUTIONS.length);
  const topIds = ranked.slice(0, 3).map((r) => r.distro.id);
  assert.ok(topIds.includes('linux-mint') || topIds.includes('zorin-os') || topIds.includes('ubuntu'));
  const archIndex = ranked.findIndex((r) => r.distro.id === 'arch-linux');
  assert.ok(archIndex >= 5, `Expected Arch Linux to rank near bottom for beginners, got index ${archIndex}`);
});

test('Quiz scoring surfaces Arch / openSUSE / Fedora for rolling power customizers', () => {
  const ranked = scoreDistributions({
    experience: 'tinkerer',
    'primary-use': 'dev',
    updates: 'rolling',
    hardware: 'brand-new',
    interface: 'custom-tiling',
    'safety-net': 'minimal-control',
  });

  const topTwo = ranked.slice(0, 2).map((r) => r.distro.id);
  assert.ok(topTwo.includes('arch-linux') || topTwo.includes('opensuse'));
});

test('Migration Markdown generator includes safety warning, blockers, No-USB partition notes, and checklist items', () => {
  const md = generateMigrationMarkdown({
    ...DEFAULT_MIGRATION_STATE,
    installMethod: 'No-USB Partition Install',
    selectedSoftware: ['adobe-cc', 'anticheat-games', 'dev-tools'],
    backupChecklist: { ...DEFAULT_MIGRATION_STATE.backupChecklist, 'backup-321': true },
  });

  assert.ok(md.includes('Safety Notice'));
  assert.ok(md.includes('Adobe Creative Cloud'));
  assert.ok(md.includes('Blockers Flagged (2)'));
  assert.ok(md.includes('No-USB Disk Partition & Formatting Notes'));
  assert.ok(md.includes('- [x] **Follow the 3-2-1 Backup Rule'));
});

test('Global search indexes all 6 domains including No-USB partition install guidance', () => {
  const grouped = searchAllDomains('kernel');
  const totalHits = Object.values(grouped).reduce((acc, list) => acc + list.length, 0);
  assert.ok(totalHits >= 4, `Expected >= 4 search hits for kernel, got ${totalHits}`);
  assert.ok(grouped['Discover Lessons'].length >= 1);

  const noUsbHits = searchAllDomains('fat32 partition');
  assert.ok(noUsbHits['Migration Resources'].some((item) => item.title.includes('No-USB')));
});

test('Atlas featured previews match first 4 entries in ATLAS_ARTICLES', () => {
  assert.equal(ATLAS_FEATURED_PREVIEWS.length, 4);
  ATLAS_FEATURED_PREVIEWS.forEach((preview, idx) => {
    const full = ATLAS_ARTICLES[idx];
    assert.equal(preview.id, full.id);
    assert.equal(preview.title, full.title);
    assert.equal(preview.category, full.category);
  });
});

test('GRUB2 loopback generator adapts kernel paths, iso params, and toram across distro families', () => {
  const mint = generateGrubLoopbackEntry({
    family: 'ubuntu-mint',
    isoFilename: 'mint.iso',
    partitionIndex: 4,
    copyToRam: true,
  });
  assert.ok(mint.menuEntry.includes('loopback loop ($root)$iso_path'));
  assert.ok(mint.menuEntry.includes('/casper/vmlinuz'));
  assert.ok(mint.menuEntry.includes('iso-scan/filename=$iso_path toram'));

  const fedora = generateGrubLoopbackEntry({
    family: 'fedora',
    isoFilename: '/fedora.iso',
    partitionIndex: 5,
    copyToRam: false,
  });
  assert.ok(fedora.menuEntry.includes('/images/pxeboot/vmlinuz'));
  assert.ok(!fedora.menuEntry.includes('rd.live.ram=1'));

  const debian = generateGrubLoopbackEntry({
    family: 'debian-live',
    isoFilename: '/debian.iso',
    partitionIndex: 4,
    copyToRam: true,
  });
  assert.ok(debian.menuEntry.includes('findiso=$iso_path'));

  const arch = generateGrubLoopbackEntry({
    family: 'arch',
    isoFilename: '/arch.iso',
    partitionIndex: 4,
    copyToRam: true,
  });
  assert.ok(arch.menuEntry.includes('probe --no-floppy --fs-uuid --set=isouuid ($root)'));
  assert.ok(arch.menuEntry.includes('img_dev=/dev/disk/by-uuid/$isouuid'));
});

test('Partition planner marks LIVE_ISO NO FORMAT and only Linux target as FORMAT', () => {
  const noUsb = calculatePartitionPlan(512, 160, 'No-USB Partition Install', 'Windows 11');
  const liveIso = noUsb.rows.find((r) => r.mountOrLabel.includes('LIVE_ISO'));
  const target = noUsb.rows.find((r) => r.mountOrLabel.includes('Linux Target'));
  const efi = noUsb.rows.find((r) => r.device === 'nvme0n1p1');
  assert.equal(liveIso?.action, 'NO FORMAT (SOURCE)');
  assert.equal(efi?.action, 'KEEP (DO NOT FORMAT)');
  assert.equal(target?.action, 'FORMAT -> LINUX TARGET');
  assert.equal(target?.sizeGb, 160);
});

test('Offline Mentor and Migration Auditor synthesize hardware, explain, and audit guidance locally', () => {
  const probeReply = generateOfflineMentorReply({
    messages: [
      {
        role: 'user',
        text: '01:00.0 VGA compatible controller [0300]: NVIDIA Corporation RTX 4060 [10de:2882]',
      },
    ],
  });
  assert.equal(probeReply.model, 'Offline Knowledge Engine');
  assert.ok(probeReply.text.includes('10de:2882'));

  const explain = generateOfflineQuickExplain('Linux kernel explained', 'technical');
  assert.ok(explain.text.includes('Linux kernel explained'));

  const explainPartial = generateOfflineQuickExplain('The Linux Kernel', 'beginner');
  assert.ok(explainPartial.text.toLowerCase().includes('linux kernel'));

  const audit = generateOfflineMigrationAudit({
    installMethod: 'No-USB Partition Install',
    gpuVendor: 'NVIDIA GeForce / RTX',
    selectedSoftware: ['Adobe Creative Cloud (Blocker / Trade-off)'],
    targetDistro: 'Pop!_OS',
  });
  assert.ok(audit.text.includes('Adobe Creative Cloud'));
  assert.ok(audit.text.includes('never format'));
});

test('Windows-to-Linux app translator filters Adobe/disk utilities cleanly', () => {
  const adobe = filterTranslatorEntries('photoshop');
  assert.equal(adobe.length, 1);
  assert.equal(adobe[0].verdict, 'Blocker / Dual-Boot Recommended');

  const sysTools = filterTranslatorEntries('', 'System Tools');
  assert.ok(sysTools.some((e) => e.linuxEquivalent.includes('lspci')));
  assert.ok(sysTools.some((e) => e.linuxEquivalent.includes('lsblk')));
});

test('Desktop Simulator Flatpak permission defaults and Windows .exe interceptor work cleanly', () => {
  assert.equal(DEFAULT_FLATPAK_PERMISSIONS.vlc.network, false);
  assert.equal(DEFAULT_FLATPAK_PERMISSIONS.firefox.homeFiles, false);

  const vlcExe = resolveExeAdvice('vlc-setup.exe');
  assert.equal(vlcExe.verdict, 'Native Package Available');
  assert.equal(vlcExe.recommendedPkgId, 'vlc');

  const adobeExe = resolveExeAdvice('photoshop-cc.exe');
  assert.equal(adobeExe.verdict, 'Blocker Warning');
});

test('Web graphics & motion stack registry covers all 19 engines and Linux GPU mappings', async () => {
  assert.equal(GRAPHICS_STACK_SPECS.length, 19);
  const names = GRAPHICS_STACK_SPECS.map((s) => s.name).join(' ');
  for (const required of [
    'Three.js',
    'GLSL',
    'GSAP',
    'Lenis',
    'Cannon-es',
    'Canvas UI',
    'Rive',
    'Lottie',
    'React Three Fiber',
    'PlayCanvas',
    'Babylon.js',
    'Spline',
    'WebGPU',
    'WebXR',
    'Web Audio',
    'WebAssembly',
    'CSS Scroll-Driven',
    'Variable Fonts',
    'Unicorn Studio',
  ]) {
    assert.ok(names.includes(required), `Missing graphics stack entry: ${required}`);
  }
  assert.ok(GRAPHICS_STACK_SPECS.every((s) => s.linuxStackNote.length > 10));
});

test('Inline 68-byte WebAssembly benchmark & browser runtime capability probes execute cleanly', async () => {
  const res = await runInlineWasmSumBench(100);
  assert.equal(res.ok, true);
  assert.equal(res.bytes, 68);
  assert.equal(res.result, 5050);

  const report = await probeBrowserGraphicsCapabilities();
  assert.equal(report.wasmSupported, true);
  assert.equal(typeof report.webgpuSupported, 'boolean');
  assert.equal(typeof report.cssScrollDrivenSupported, 'boolean');
});

test('Switch checks start empty and exam requirements survive export and the offline review', () => {
  assert.deepEqual(DEFAULT_MIGRATION_STATE.selectedSoftware, []);
  const markdown = generateMigrationMarkdown({ ...DEFAULT_MIGRATION_STATE, selectedSoftware: ['exam-tools'] });
  assert.match(markdown, /Blockers Flagged \(1\)/);
  assert.match(markdown, /LockDown Browser/);
  const audit = generateOfflineMigrationAudit({selectedSoftware:['Proctored exams and lockdown browsers']});
  assert.match(audit.text, /practice exam/);
  const results = searchAllDomains('Tiny Core');
  assert.ok(results['Discover Lessons'].some((item) => item.route === '/try'));
});
