import test from 'node:test';
import assert from 'node:assert/strict';
import { DISTRIBUTIONS, scoreDistributions } from '../data/distributions';
import { DEFAULT_MIGRATION_STATE, generateMigrationMarkdown } from '../data/migration';
import { ATLAS_ARTICLES } from '../data/atlas';
import { ATLAS_FEATURED_PREVIEWS } from '../data/atlasFeatured';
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
