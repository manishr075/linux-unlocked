import data from '../data/gameReports.json';

export const reportSource =
  'https://github.com/AreWeAntiCheatYet/AreWeAntiCheatYet/blob/' + data.commit + '/games.json';
export const snapshot = data.snapshot;

export const statusInfo = {
  Supported: {
    tone: 'green',
    note: 'The tracker lists Linux support for online play, either directly or through a compatibility layer. Check the modes you use.',
  },
  Running: {
    tone: 'blue',
    note: 'Players report online play works. Extra setup or specific hardware may be required. Check the full report first.',
  },
  Planned: {
    tone: 'amber',
    note: 'The developer has announced plans for Linux support. Wait for a working release before relying on it.',
  },
  Broken: {
    tone: 'amber',
    note: 'The tracker lists online play as broken on Linux. A working single-player mode doesn’t guarantee multiplayer access.',
  },
  Denied: {
    tone: 'red',
    note: 'The tracker reports the developer has declined Linux support. Keep access to a supported system if you need this game.',
  },
} as const;
export type Status = keyof typeof statusInfo;

export const filters = ['All', 'Supported', 'Running', 'Planned', 'Broken', 'Denied'] as const;
export type Filter = (typeof filters)[number];

const featured = [
  'cstrike2',
  'valorant',
  'marvel-rivals',
  'pubg-battlegrounds',
  'overwatch-2',
  'apex-legends',
  'dota-2',
  'league-of-legends',
  'the-finals',
  'destiny-2',
  'cs2-faceit',
  'fortnite',
];
const aliases = new Map([
  ['league-of-legends', 'lol'],
  ['overwatch-2', 'ow2'],
  ['dota-2', 'dota2'],
  ['apex-legends', 'apex'],
  ['grand-theft-auto-v', 'gta5 gta v'],
]);

// Keep non-Latin names searchable and ignore punctuation in titles like Counter-Strike.
function normalize(s: string) {
  return s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export const games = data.rows
  .map(([name, slug, status, protection, steam, changed]) => {
    const title = normalize(name);
    const alias = title.startsWith('counter strike 2') ? 'cs2' : (aliases.get(slug) ?? '');
    const rank = featured.indexOf(slug);
    return {
      name,
      slug,
      status: status as Status,
      protection,
      steam,
      changed,
      title,
      rank: rank < 0 ? featured.length : rank,
      search: normalize([title, title.replaceAll(' ', ''), alias, slug, protection].join(' ')),
    };
  })
  .sort((a, b) => a.rank - b.rank);
export type Game = (typeof games)[number];

export function gameMatches(query: string, saved?: ReadonlySet<string>) {
  const q = normalize(query);
  if (q === 'lol')
    return games.filter((g) => (!saved || saved.has(g.slug)) && g.title.startsWith('league of legends'));
  const terms = q.split(' ');
  const hits = games.filter(
    (g) => (!saved || saved.has(g.slug)) && terms.every((t) => g.search.includes(t)),
  );
  if (!q) return query.trim() ? [] : hits;
  const rank = (game: Game) => (game.title === q ? 0 : game.title.startsWith(q) ? 1 : 2);
  return hits.sort((a, b) => rank(a) - rank(b));
}

export function formatReportDate(day: string) {
  return new Date(day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
