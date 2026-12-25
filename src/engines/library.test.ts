import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  achievements,
  articlePath,
  byId,
  bySlug,
  entries,
  indexViews,
  searchEntries,
  seeAlso,
  timeline,
} from '../data/library';
import { SOURCE_BY_ID, SOURCES } from '../data/sources';
import { ATLAS_ARTICLES } from '../data/atlas';
import { searchAllDomains } from './search';
import { writeReferencePages } from '../../scripts/atlas-pages';

test('Atlas links, sources and article slugs are complete and unambiguous', () => {
  assert.equal(entries.length, byId.size);
  assert.equal(entries.length, bySlug.size);
  assert.equal(Object.keys(SOURCE_BY_ID).length, SOURCES.length);
  for (const source of SOURCES) {
    assert.match(source.id, /^[a-z0-9-]+$/);
    assert.equal(new URL(source.url).protocol, 'https:');
    assert.ok(source.name && source.publisher && source.scope);
  }
  for (const entry of entries) {
    assert.match(entry.slug, /^[a-z0-9-]+$/);
    assert.ok(!Object.hasOwn(indexViews, entry.slug));
    assert.ok(entry.sourceIds.length);
    for (const id of entry.sourceIds) assert.ok(SOURCE_BY_ID[id], entry.id + ' is missing ' + id);
    for (const id of entry.relatedIds)
      assert.ok(byId.has(id) && id !== entry.id, entry.id + ' links to ' + id);
    assert.ok(seeAlso(entry).length, entry.id);
    if ('depths' in entry) continue;
    for (const section of entry.sections) {
      assert.ok(section.sourceIds?.length, entry.id + ' needs a reference');
    }
  }
});
test('The chronology is ordered and every historical milestone or achievement opens a real entry', () => {
  const years = timeline.map((item) => item.year);
  assert.deepEqual(years, [...years].sort());
  assert.ok(years.includes(1991));
  assert.ok(years.includes(2021));
  assert.ok(achievements.some((a) => a.id === 'kerala-schools'));
  for (const item of [...achievements, ...timeline, ...ATLAS_ARTICLES]) {
    assert.equal(bySlug.get(item.slug)?.id, item.id);
  }
});
test('Atlas search understands years, names, phrases, subject words and historical collections', () => {
  for (const [query, expected] of [
    ['1991', 'linus-torvalds'],
    ['LINUX', 'linux'],
    ['Linux kernel', 'atlas-kernel-subsystems'],
    ['snapdragon', 'ingenuity'],
    ['Kerala', 'kerala-schools'],
    ['2024', 'real-time-linux'],
    ['ubuntu', 'ubuntu'],
    ['git', 'git'],
    ['Nása', 'ingenuity'],
    ['  GNU  ', 'gnu'],
  ])
    assert.equal(searchEntries(query)[0]?.id, expected, query);
  assert.deepEqual(searchEntries('History of Linux'), timeline);
  assert.deepEqual(searchEntries('Linux achievements'), achievements);
  assert.equal(searchEntries('   ').length, entries.length);
  assert.deepEqual(searchEntries('anunknownproject'), []);
  assert.equal(searchAllDomains('1991')['Linux Atlas'][0]?.route, '/learn/linus-torvalds/');
  assert.equal(searchAllDomains('Android')['Linux Atlas'][0]?.route, '/learn/android/');
});

test('Article URLs on a Pages subpath include readable HTML, references and route-specific metadata', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'atlas-'));
  try {
    writeFileSync(
      join(tmp, 'index.html'),
      '<html><head><title>Default</title><meta name="description" content="Home"></head><body></body></html>',
    );
    const base = '/linux-unlocked/';
    writeReferencePages(tmp, base);
    for (const entry of entries) {
      const html = readFileSync(join(tmp, articlePath(entry), 'index.html'), 'utf8');
      assert.ok(html.includes('<noscript>') && html.includes('<article>'));
      assert.ok(!html.includes('<title>Default') && !html.includes('content="Home"'));
      assert.ok(html.includes('href="' + base + 'learn/history/"'));
      for (const id of entry.sourceIds) assert.ok(html.includes('id="ref-' + id + '"'));
      assert.ok(!html.includes('[0]'));
      if (!('depths' in entry)) {
        for (const id of entry.relatedIds)
          assert.ok(html.includes('href="' + base + 'learn/' + byId.get(id)!.slug + '/"'));
      }
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
