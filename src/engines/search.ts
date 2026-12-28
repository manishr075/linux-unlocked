import Fuse from 'fuse.js';
import { gameMatches } from './gameReports';
import type { SearchDocument } from '../types';
import { DISCOVER_MODULES } from '../data/discover';
import { entries, articlePath } from '../data/library';
import { SOURCES } from '../data/sources';
import { DISTRIBUTIONS } from '../data/distributions';
import { COMPATIBILITY_ENTRIES } from '../data/compatibility';
import { TERMINAL_COMMAND_DOCS, TERMINAL_COMMANDS_LIST } from './vfs';
import { BACKUP_CHECKLIST_ITEMS, INSTALL_OPTIONS, MIGRATION_SOFTWARE_CATALOG } from '../data/migration';

export function buildSearchCorpus(): SearchDocument[] {
  const docs: SearchDocument[] = [
    {
      id: 'live-linux',
      domain: 'Discover Lessons',
      title: 'Try Linux in your browser',
      subtitle: 'Boot Tiny Core Linux and use a real terminal and file manager.',
      keywords: 'live linux virtual machine desktop sandbox v86 tiny core emulator',
      route: '/try',
    },
    {
      id: 'game-reports',
      domain: 'Compatibility',
      title: 'Check game compatibility',
      subtitle: 'Search multiplayer games and save anti-cheat reports.',
      keywords: 'games gaming steam proton anti-cheat',
      route: '/games/',
    },
    {
      id: 'tldr-examples',
      domain: 'Terminal Commands',
      title: 'Command examples from tldr-pages',
      subtitle: 'Find a task, try a command and inspect the output.',
      keywords: 'tldr terminal examples command reference cheat sheet',
      route: '/terminal/#command-reference',
    },
    {
      id: 'switch-fit',
      domain: 'Migration Resources',
      title: 'Check my apps',
      subtitle: 'Check your games, exam software and daily apps before switching.',
      keywords: 'app compatibility blockers migration school work games',
      route: '/#fit',
    },
  ];

  for (const m of DISCOVER_MODULES) {
    docs.push({
      id: `discover-${m.id}`,
      domain: 'Discover Lessons',
      title: `${String(m.number).padStart(2, '0')}. ${m.title}`,
      subtitle: m.intro,
      keywords: [m.title, m.intro, ...m.keyConcepts.map((k) => k.term)].join(' '),
      route: `/discover?module=${m.id}`,
    });
  }

  docs.push(
    {
      id: 'linux-history',
      domain: 'Linux Atlas',
      title: 'History of Linux',
      subtitle: 'Browse the Linux timeline by year and decade.',
      keywords: 'Linux history timeline origins Unix GNU Linus',
      route: '/learn/history/',
    },
    {
      id: 'linux-achievements',
      domain: 'Linux Atlas',
      title: 'Linux achievements',
      subtitle: 'Linux in schools, gaming, supercomputers and space.',
      keywords: 'achievements milestones Linux impact',
      route: '/learn/achievements/',
    },
    {
      id: 'linux-sources',
      domain: 'Linux Atlas',
      title: 'Sources and documentation',
      subtitle: 'Manuals, historical archives, communities and books.',
      keywords: 'sources guides help references books',
      route: '/sources/',
    },
  );
  for (const a of entries) {
    docs.push({
      id: 'atlas-' + a.id,
      domain: 'Linux Atlas',
      title: a.title,
      subtitle: [a.year, a.category, a.summary].filter(Boolean).join(' · '),
      keywords: [
        a.id,
        a.year,
        a.highlight,
        ...('depths' in a ? a.keyTakeaways : a.sections.map((s) => s.heading)),
      ].join(' '),
      route: articlePath(a),
    });
  }
  for (const src of SOURCES) {
    docs.push({
      id: 'source-' + src.id,
      domain: 'Linux Atlas',
      title: src.name,
      subtitle: 'Source · ' + src.publisher,
      keywords: [src.name, src.publisher].join(' '),
      route: '/sources/?q=' + encodeURIComponent(src.name),
    });
  }

  for (const d of DISTRIBUTIONS) {
    docs.push({
      id: `distro-${d.id}`,
      domain: 'Distributions',
      title: d.name,
      subtitle: `${d.difficulty} · ${d.tagline}`,
      keywords: [
        d.name,
        d.lineage,
        d.packageManager,
        d.releaseModel,
        ...d.tags,
        ...d.desktopEnvironments,
      ].join(' '),
      route: `/distributions?inspect=${d.id}#details`,
    });
  }

  for (const cmd of TERMINAL_COMMANDS_LIST) {
    const info = TERMINAL_COMMAND_DOCS[cmd];
    docs.push({
      id: `cmd-${cmd}`,
      domain: 'Terminal Commands',
      title: `${cmd} (${info.usage})`,
      subtitle: info.description,
      keywords: `${cmd} ${info.usage} ${info.description} shell terminal`,
      route: `/terminal?run=${encodeURIComponent(cmd === 'cat' ? 'cat welcome.txt' : 'help ' + cmd)}`,
    });
  }

  for (const c of COMPATIBILITY_ENTRIES) {
    docs.push({
      id: `compat-${c.id}`,
      domain: 'Compatibility',
      title: c.name,
      subtitle: `${c.category} · ${c.status}`,
      keywords: `${c.name} ${c.category} ${c.status} ${c.notes}`,
      route: `/compatibility?category=${encodeURIComponent(c.category)}#compatibility-results`,
    });
  }

  for (const sw of MIGRATION_SOFTWARE_CATALOG) {
    docs.push({
      id: `mig-sw-${sw.id}`,
      domain: 'Migration Resources',
      title: sw.name,
      subtitle: `${sw.linuxStatus} — ${sw.alternative}`,
      keywords: `${sw.name} ${sw.alternative} ${sw.honestNote} migration switch`,
      route: '/migration?step=3',
    });
  }

  for (const b of BACKUP_CHECKLIST_ITEMS) {
    docs.push({
      id: `mig-bk-${b.id}`,
      domain: 'Migration Resources',
      title: b.title,
      subtitle: b.detail,
      keywords: `${b.title} ${b.detail} backup bitlocker recovery`,
      route: '/migration?step=5',
    });
  }

  for (const opt of INSTALL_OPTIONS) {
    docs.push({
      id: `mig-opt-${opt.id}`,
      domain: 'Migration Resources',
      title: opt.title,
      subtitle: `${opt.riskLevel} — ${opt.bestFor}`,
      keywords: `${opt.title} ${opt.bestFor} ${opt.pros.join(' ')} install dual boot live usb vm no usb no-usb partition fat32 format shrink grub2win internal`,
      route: '/migration?step=6',
    });
  }

  return docs;
}

const CORPUS = buildSearchCorpus();
const FUSE = new Fuse(CORPUS, {
  keys: [
    { name: 'title', weight: 0.45 },
    { name: 'subtitle', weight: 0.3 },
    { name: 'keywords', weight: 0.25 },
  ],
  threshold: 0.38,
  ignoreLocation: true,
});

export function searchAllDomains(query: string): Record<SearchDocument['domain'], SearchDocument[]> {
  const trimmed = query.trim();
  const hits = trimmed ? FUSE.search(trimmed, { limit: 24 }).map((r) => r.item) : [];
  // Look up games separately so service variants keep their individual reports.
  if (trimmed.length >= 3) {
    const titles = gameMatches(trimmed).slice(0, 3).map((game): SearchDocument => ({
      id: 'game-' + game.slug,
      domain: 'Compatibility',
      title: game.name,
      subtitle: 'Game report · ' + game.status + ' · ' + game.protection,
      keywords: game.name,
      route: '/games/?q=' + encodeURIComponent(game.name),
    }));
    if (titles.length) hits.unshift(...titles);
  }
  // A command name should always come before lessons that mention the command.
  const q = trimmed.toLowerCase();
  const article = entries.find(
    (e) => e.id === q || e.title.toLowerCase() === q || (e.year && String(e.year) === q),
  );
  const exact =
    CORPUS.find((item) => item.id === (q === 'tldr' ? 'tldr-examples' : 'cmd-' + q)) ??
    (article && CORPUS.find((item) => item.id === 'atlas-' + article.id));
  if (exact) {
    const index = hits.indexOf(exact);
    if (index !== -1) hits.splice(index, 1);
    hits.unshift(exact);
  }

  const grouped: Record<SearchDocument['domain'], SearchDocument[]> = {
    'Discover Lessons': [],
    'Linux Atlas': [],
    Distributions: [],
    'Terminal Commands': [],
    Compatibility: [],
    'Migration Resources': [],
  };

  // Keep groups in relevance order, including empty domains for callers that index by name.
  const rankedDomains = new Set(hits.map((item) => item.domain));
  for (const item of hits) grouped[item.domain].push(item);
  const ranked = Object.fromEntries([...rankedDomains].map((key) => [key, grouped[key]]));
  return { ...ranked, ...grouped };
}
