import { ATLAS_ARTICLES } from './atlas.ts';
import { STORIES, type Story } from './chronicle.ts';
import { SOURCE_BY_ID } from './sources.ts';
import type { AtlasArticle, ExplanationDepth } from '../types';

export type Section = { id: string; heading: string; body: string[]; code?: string; sourceIds?: string[] };
type Feature = Omit<Story, 'sections'> & {
  slug: string;
  sections: Section[];
  sourceIds: string[];
  relatedIds: string[];
};
export type Entry = Feature | (AtlasArticle & { year?: never; highlight?: never });

export const indexViews = {
  overview: 'Overview',
  history: 'History',
  achievements: 'Achievements',
  articles: 'A–Z',
  saved: 'Saved',
} as const;
export type IndexView = keyof typeof indexViews;
export const indexPath = (view: IndexView) => (view === 'overview' ? '/learn/' : '/learn/' + view + '/');
export const articlePath = (entry: Entry) => '/learn/' + entry.slug + '/';

// Parse only our internal links. Article text is never treated as HTML.
export function parseText(text: string) {
  const parts: { text: string; target?: string }[] = [];
  let from = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\(([a-z0-9-]+)\)/g)) {
    if (match.index > from) parts.push({ text: text.slice(from, match.index) });
    parts.push({ text: match[1], target: match[2] });
    from = match.index + match[0].length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}

const features: Feature[] = STORIES.map(({ sections, ...story }) => ({
  ...story,
  slug: story.id,
  sections: sections.map(([heading, body, sourceIds], i) => ({
    id: 'part-' + (i + 1),
    heading,
    body: [body],
    sourceIds,
  })),
  sourceIds: Array.from(new Set(sections.flatMap(([, , refs]) => refs))),
  relatedIds: Array.from(
    new Set(sections.flatMap(([, body]) => parseText(body).flatMap((link) => link.target || []))),
  ),
}));

export const entries: Entry[] = [...features, ...ATLAS_ARTICLES];
export const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
export const byId = new Map(entries.map((entry) => [entry.id, entry]));
export const timeline = features
  .filter((story) => story.year !== undefined)
  .sort((a, b) => a.year! - b.year!);
export const achievements = features.filter((story) => story.highlight);
export const sortedEntries = [...entries].sort((a, b) => a.title.localeCompare(b.title, 'en'));
export const sectionsOf = (entry: Entry, depth: ExplanationDepth): Section[] =>
  'depths' in entry ? entry.depths[depth].sections : entry.sections;

export function seeAlso(entry: Entry) {
  const related = entry.relatedIds.map((id) => byId.get(id)!);
  const inbound = entries.filter((item) => item.relatedIds.includes(entry.id));
  return Array.from(new Set([...related, ...inbound])).slice(0, 5);
}

const plain = (text: string) =>
  parseText(text)
    .map((part) => part.text)
    .join('');
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
// Common questions and names people use before they know a project’s name.
const aliases: Record<string, string> = {
  'atlas-kernel-subsystems': 'Linux kernel internals syscall',
  'linus-torvalds': 'Who made created invented Linux founder inventor creator Linus Torvalds',
  'linux-gpl': 'licensing copyleft open source',
  ingenuity: 'space science NASA robot',
  frontier: 'science high performance computing HPC',
  top500: 'science fastest computers supercomputing',
  'kerala-schools': 'classroom education',
  proton: 'Windows games Valve Steam Deck',
};
const corpus = sortedEntries.map((entry) => {
  const sections =
    'depths' in entry ? Object.values(entry.depths).flatMap((d) => d.sections) : entry.sections;
  const content = sections.map((s) => [s.heading, ...s.body.map(plain), s.code].join(' ')).join(' ');
  const publishers = entry.sourceIds.map((id) => SOURCE_BY_ID[id]?.publisher);
  return {
    entry,
    title: normalize(entry.title),
    summary: normalize(
      [
        entry.category,
        entry.summary,
        entry.year,
        entry.highlight,
        ('location' in entry && entry.location) || '',
        aliases[entry.id],
      ].join(' '),
    ),
    body: normalize(content + ' ' + publishers.join(' ')),
  };
});

export function searchEntries(query: string): Entry[] {
  const q = normalize(query);
  if (!q) return query.trim() ? [] : sortedEntries;
  if (['history', 'linux history', 'history of linux', 'timeline'].includes(q)) return timeline;
  if (['achievements', 'linux achievements', 'milestones'].includes(q)) return achievements;
  const terms = q.split(' ');
  return corpus
    .map(({ entry, title, summary, body }) => {
      if (
        entry.id === q ||
        title === q ||
        (entry.year && String(entry.year) === q) ||
        (q.includes(' ') && aliases[entry.id]?.toLowerCase().startsWith(q + ' '))
      )
        return { entry, score: 100 };
      const weight = terms.map((word) =>
        title.includes(word) ? 6 : summary.includes(word) ? 3 : body.includes(word) ? 1 : 0,
      );
      const score = weight.includes(0)
        ? 0
        : weight.reduce<number>((a, b) => a + b, 0) + (title.includes(q) ? 20 : 0);
      return { entry, score };
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.entry);
}

export function atlasMeta(slug: string) {
  const article = bySlug.get(slug);
  if (article) return { title: article.title + ' — Linux Unlocked', description: article.summary };
  const labels: Record<IndexView, [string, string]> = {
    overview: [
      'Linux Atlas — Linux Unlocked',
      'A searchable Linux encyclopedia with a timeline, achievements, technical guides and original sources.',
    ],
    history: [
      'History of Linux — Linux Unlocked',
      'Explore the timeline from Unix at Bell Labs and the first Linux release to the present day.',
    ],
    achievements: [
      'Linux achievements — Linux Unlocked',
      'Discover Linux in education, gaming, mobile computing, science and space.',
    ],
    articles: [
      'A–Z article index — Linux Unlocked',
      'Browse the Linux encyclopedia by article title and subject.',
    ],
    saved: [
      'Saved articles — Linux Unlocked',
      'Find articles you bookmarked or recently read on this device.',
    ],
  };
  const [title, description] = Object.hasOwn(labels, slug) ? labels[slug as IndexView] : labels.overview;
  return { title, description };
}
