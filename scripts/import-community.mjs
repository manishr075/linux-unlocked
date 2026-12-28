/**
 * Rebuild the reviewed snapshots from local clones or forks. No network requests,
 * upstream scripts or unreviewed shell commands run in the app or during a build.
 * Usage: node scripts/import-community.mjs ../AreWeAntiCheatYet ../tldr
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [games, tldr] = process.argv.slice(2);
assert(games && tldr, 'Pass paths to the two local checkouts. See README.md.');
const gamesRef = '5e711e4ef336cbad6b03d25913aa0213db515461';
const examplesRef = 'd45a9a9ab7ea07a1c97d49eb82943cc0368deadd';

function git(repo, ...args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 5_000_000 });
}
const read = (repo, ref, file) => git(repo, 'show', ref + ':' + file);
const entries = JSON.parse(read(games, gamesRef, 'games.json'));
const statuses = ['Supported', 'Running', 'Planned', 'Broken', 'Denied'];
const slugs = new Set();
const rows = entries.map(({ name, slug, status, anticheats, dateChanged, storeIds }) => {
  assert(typeof name === 'string' && name.trim());
  assert(typeof slug === 'string' && slug && !/[?#/\\]/.test(slug) && !slugs.has(slug));
  assert(!['.', '..'].includes(decodeURIComponent(slug)));
  slugs.add(slug);
  assert(statuses.includes(status), 'Review new status for ' + name);
  assert(Array.isArray(anticheats) && anticheats.every((s) => typeof s === 'string'));
  assert(
    /^\d{4}-\d{2}-\d{2}T/.test(dateChanged) &&
      new Date(dateChanged.slice(0, 10)).toISOString().slice(0, 10) === dateChanged.slice(0, 10),
  );
  const steam = String(storeIds?.steam || '');
  assert(!steam || /^\d+$/.test(steam));
  // Keep only what the lookup needs. External URLs are built from known hosts.
  return [name.trim(), slug, status, anticheats.join(' · '), steam, dateChanged.slice(0, 10)];
});
assert(rows.length > 0);
rows.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
const snapshot = git(games, 'show', '-s', '--format=%cs', gamesRef).trim();

// Page, example number, reviewed simulator input. Upstream examples can contain
// placeholders or options the teaching shell does not implement.
const choices = [
  ['common/ls', 2, 'ls -a /home/learner'],
  ['common/ls', 4, 'ls -la /home/learner'],
  ['common/pwd', 1, 'pwd'],
  ['common/cat', 1, 'cat /etc/os-release'],
  ['common/echo', 1, 'echo "Hello Linux"'],
  ['common/grep', 1, 'grep "NAME" /etc/os-release'],
  ['common/grep', 1, 'grep "PipeWire" /var/log/syslog'],
  ['common/head', 1, 'head -n 3 /var/log/syslog'],
  ['common/tail', 3, 'tail -n 3 /var/log/syslog'],
  ['common/wc', 1, 'wc -l /var/log/syslog'],
  ['common/wc', 2, 'wc -w /etc/os-release'],
  ['common/uname', 1, 'uname'],
  ['common/uname', 2, 'uname -a'],
  ['common/fastfetch', 1, 'fastfetch'],
  ['common/ps', 1, 'ps aux'],
  ['linux/lspci', 1, 'lspci'],
  ['linux/lsusb', 1, 'lsusb'],
  ['linux/lscpu', 1, 'lscpu'],
  ['linux/lsblk', 1, 'lsblk'],
  ['linux/lsblk', 4, 'lsblk -f'],
  ['linux/free', 3, 'free -h'],
  ['linux/apt', 2, 'apt search obs'],
  ['linux/flatpak', 3, 'flatpak list --app'],
  ['linux/systemctl', 3, 'systemctl status pipewire'],
];
const examples = choices.map(([page, index, command]) => {
  const raw = read(tldr, examplesRef, 'pages/' + page + '.md');
  const lines = raw.split('\n');
  const position = lines.map((line, i) => (line.startsWith('- ') ? i : -1)).filter((i) => i !== -1)[
    index - 1
  ];
  const name = page.split('/')[1];
  assert(lines[position + 2]?.startsWith('\x60' + name), 'Review example ' + index + ' for ' + name);
  assert.equal(command.split(' ')[0], name);
  let task = lines[position]
    .slice(2)
    .replace(/[\x60\[\]]/g, '')
    .replace(/:$/, '');
  // Narrow general descriptions to the specific action performed here.
  const adaptations = {
    'grep "NAME" /etc/os-release': 'Find the distribution name in the OS release file',
    'grep "PipeWire" /var/log/syslog': 'Find PipeWire messages in the system log',
    'tail -n 3 /var/log/syslog': 'Read the last three lines of the system log',
    'systemctl status pipewire': 'Check the status of the PipeWire audio service',
    'free -h': 'Read memory usage in human-friendly units',
    'echo "Hello Linux"': 'Print a message in the terminal',
    'cat /etc/os-release': 'Read the file that identifies this Linux distribution',
    'ls -la /home/learner': 'Show owners, permissions and sizes, including hidden files',
  };
  task = adaptations[command] ?? task;
  return { name, task, command, source: page + '.md#L' + (position + 1) };
});
const license = read(games, gamesRef, 'LICENSE').trim();
assert(license.startsWith('MIT License'));
const attribution = read(tldr, examplesRef, 'LICENSE.md');
assert(attribution.includes('creativecommons.org/licenses/by/4.0/'));
const save = (file, data) => writeFileSync(new URL('../' + file, import.meta.url), data.trim() + '\n');
const gameData =
  '{"commit":"' +
  gamesRef +
  '","snapshot":"' +
  snapshot +
  '","rows":[\n' +
  rows.map((row) => JSON.stringify(row)).join(',\n') +
  '\n]}';
save('src/data/gameReports.json', gameData);
save('src/data/commandExamples.json', JSON.stringify({ commit: examplesRef, examples }, null, 2));
save(
  'public/community-credits.txt',
  [
    'Linux Unlocked | Community sources',
    'COMMAND REFERENCE',
    'Examples adapted from tldr-pages. Selected examples have shorter explanations, concrete arguments and simulator paths.',
    'https://github.com/tldr-pages/tldr/tree/' + examplesRef + '/pages',
    attribution
      .split('----')[0]
      .replace(/<!--.*?-->/, '')
      .trim(),
    'GAME REPORTS',
    'Selected fields from Are We Anti-Cheat Yet? Shortened dates and combined anti-cheat names. Status labels preserved.',
    'https://github.com/AreWeAntiCheatYet/AreWeAntiCheatYet/blob/' + gamesRef + '/games.json',
    license,
  ].join('\n\n'),
);
console.log(rows.length, 'games and', examples.length, 'commands imported.');
