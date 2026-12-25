import fs from 'node:fs';
import path from 'node:path';
import {
  articlePath,
  atlasMeta,
  byId,
  entries,
  indexPath,
  indexViews,
  parseText,
  sectionsOf,
  sortedEntries,
  timeline,
  achievements,
  type Entry,
  type IndexView,
} from '../src/data/library.ts';
import { SOURCES, SOURCE_BY_ID } from '../src/data/sources.ts';

const escapeHtml = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Real directories let GitHub Pages serve stable article links, including when
// a reader opens a footnote directly. The same data supplies the no-JS edition.
export function writeReferencePages(distDir: string, base: string) {
  const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const href = (route: string) => base + route.slice(1);
  const nav = (['overview', 'history', 'achievements', 'articles'] as const)
    .map(
      (view) =>
        '<a href="' +
        href(indexPath(view)) +
        '">' +
        (view === 'overview' ? 'Linux Atlas' : indexViews[view]) +
        '</a>',
    )
    .join(' · ');
  const list = (items: Entry[]) =>
    '<ul>' +
    items
      .map(
        (item) =>
          '<li><a href="' +
          href(articlePath(item)) +
          '">' +
          (item.year ? item.year + ' · ' : '') +
          escapeHtml(item.title) +
          '</a></li>',
      )
      .join('') +
    '</ul>';
  const source = (id: string) => {
    const ref = SOURCE_BY_ID[id];
    return (
      '<li id="ref-' +
      id +
      '"><a href="' +
      escapeHtml(ref.url) +
      '">' +
      escapeHtml(ref.name) +
      '</a> · ' +
      escapeHtml(ref.publisher) +
      '</li>'
    );
  };

  function emit(route: string, meta: { title: string; description: string }, html: string) {
    const dir = path.join(distDir, route.slice(1));
    fs.mkdirSync(dir, { recursive: true });
    const title = escapeHtml(meta.title);
    const desc = escapeHtml(meta.description);
    const page = template
      .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>')
      .replace(
        /(<meta\s+(?:property="og:description"|name="description")\s+content=")[^"]*"/g,
        (_match, tag: string) => tag + desc + '"',
      )
      .replace(
        /(<meta\s+property="og:title"\s+content=")[^"]*"/,
        (_match, tag: string) => tag + title + '"',
      )
      .replace(
        '</body>',
        () =>
          '<noscript><main class="atlas-static"><nav>' +
          nav +
          '</nav>' +
          html +
          '<p><a href="' +
          href('/sources/') +
          '">Source directory</a></p></main></noscript></body>',
      );
    fs.writeFileSync(path.join(dir, 'index.html'), page);
  }

  const resources = '<ol>' + SOURCES.map((s) => source(s.id)).join('') + '</ol>';
  emit(
    '/sources/',
    {
      title: 'Sources and documentation — Linux Unlocked',
      description: 'Books, manuals, historical archives, project documentation and community help.',
    },
    '<h1>Sources and documentation</h1>' + resources,
  );
  for (const view of Object.keys(indexViews) as IndexView[]) {
    const meta = atlasMeta(view);
    const directory =
      view === 'saved'
        ? '<p>Enable JavaScript to access bookmarks on this device.</p>'
        : list(view === 'history' ? timeline : view === 'achievements' ? achievements : sortedEntries);
    emit(indexPath(view), meta, '<h1>' + escapeHtml(meta.title.split(' — ')[0]) + '</h1>' + directory);
  }
  for (const entry of entries) {
    const sections = sectionsOf(entry, 'beginner')
      .map((section) => {
        const body = section.body
          .map(
            (text) =>
              '<p>' +
              parseText(text)
                .map((part) =>
                  part.target
                    ? '<a href="' +
                      href(articlePath(byId.get(part.target)!)) +
                      '">' +
                      escapeHtml(part.text) +
                      '</a>'
                    : escapeHtml(part.text),
                )
                .join('') +
              '</p>',
          )
          .join('');
        const citations = (section.sourceIds || [])
          .map(
            (id) => '<sup><a href="#ref-' + id + '">[' + (entry.sourceIds.indexOf(id) + 1) + ']</a></sup>',
          )
          .join(' ');
        return (
          '<h2 id="' +
          section.id +
          '">' +
          escapeHtml(section.heading) +
          '</h2>' +
          body.replace(/<\/p>$/, () => citations + '</p>') +
          (section.code ? '<pre>' + escapeHtml(section.code) + '</pre>' : '')
        );
      })
      .join('');
    emit(
      articlePath(entry),
      atlasMeta(entry.slug),
      '<article><h1>' +
        escapeHtml(entry.title) +
        '</h1><p>' +
        escapeHtml(entry.summary) +
        '</p>' +
        sections +
        '<h2 id="references">References</h2><ol>' +
        entry.sourceIds.map(source).join('') +
        '</ol></article>',
    );
  }
}
