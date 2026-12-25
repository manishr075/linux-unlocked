import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Search,
  Shuffle,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import { SOURCES, SOURCE_BY_ID } from '../data/sources';
import {
  achievements,
  articlePath,
  byId,
  bySlug,
  entries,
  indexPath,
  indexViews,
  searchEntries,
  sortedEntries,
  timeline,
  type Entry,
  type IndexView,
} from '../data/library';
import { AtlasReader } from './AtlasReader';
import '../styles/atlas.css';

const coverImage = import.meta.env.BASE_URL + 'atlas/ingenuity.webp';
const featured = [
  { entry: byId.get('ingenuity')!, headline: 'Linux on Mars' },
  { entry: byId.get('linus-torvalds')!, headline: 'The first release' },
  { entry: byId.get('top500')!, headline: 'The TOP500' },
];
const eras = ['All years', 'Before 1991', '1990s', '2000s', '2010s', '2020s'];
const eraFor = (year: number) => (year < 1991 ? eras[1] : Math.floor(year / 10) * 10 + 's');

export function LearnPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  // Keep existing lesson links, bookmarks and shared URLs working.
  const oldArticle = params.get('article');
  if (oldArticle) {
    const item = byId.get(oldArticle);
    if (item) return <Navigate replace to={articlePath(item) + window.location.hash} />;
  }
  const article = slug && bySlug.get(slug);
  if (article) return <AtlasReader key={article.id} entry={article} />;
  const view = slug || 'overview';
  if (oldArticle || !Object.hasOwn(indexViews, view))
    return (
      <div className="site-width work-page">
        <h1>Article not found</h1>
        <p>
          Browse the{' '}
          <Link className="inline-link" to="/learn/articles/">
            A–Z index
          </Link>{' '}
          or{' '}
          <Link className="inline-link" to="/learn/">
            search the Atlas
          </Link>
          .
        </p>
      </div>
    );
  return <AtlasIndex view={view as IndexView} />;
}

function AtlasIndex({ view }: { view: IndexView }) {
  const { state } = useAppStore();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const searching = !!query.trim();
  const navigate = useNavigate();
  const currentFilter = params.get('topic');
  const topics = Array.from(new Set(entries.map((e) => e.category))).sort();
  const topic = topics.find((t) => t === currentFilter);
  const area = eras.find((e) => e === params.get('era')) || eras[0];
  const results = searching
    ? searchEntries(query)
    : sortedEntries.filter((e) => !topic || e.category === topic);
  const saved = state.bookmarkedAtlasIds.flatMap((id) => byId.get(id) || []);
  const recent = state.recentAtlasIds.flatMap((id) => byId.get(id) || []);

  function filter(key: string, value: string, replace = false) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace });
  }

  return (
    <div className="site-width work-page atlas">
      <div className="atlas-head">
        <div>
          <div className="reader-tag">Encyclopedia</div>
          <h1>Linux Atlas</h1>
        </div>
        <div className="atlas-find">
          <label>
            <Search size={19} />
            <input
              type="search"
              id="atlas-search"
              aria-label="Search all Atlas articles"
              autoComplete="off"
              placeholder="Topic, person or year"
              value={query}
              onChange={(e) => filter('q', e.target.value, true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searching && results.length && !e.nativeEvent.isComposing)
                  navigate(articlePath(results[0]));
              }}
            />
          </label>
          <button
            onClick={() => navigate(articlePath(entries[Math.floor(Math.random() * entries.length)]))}
            aria-label="Random article"
            title="Random article"
          >
            <Shuffle size={19} />
          </button>
        </div>
      </div>
      <nav aria-label="Atlas sections" className="atlas-nav">
        {(Object.keys(indexViews) as IndexView[]).map((v) => (
          <Link to={indexPath(v)} key={v} aria-current={view === v && !searching ? 'page' : undefined}>
            {v === 'saved' && <Bookmark size={15} />} {indexViews[v]}
            {v === 'saved' && saved.length > 0 ? ' (' + saved.length + ')' : ''}
          </Link>
        ))}
        <Link to="/sources/">
          Sources <ArrowUpRight size={15} />
        </Link>
      </nav>
      {searching ? (
        <section>
          <div className="atlas-section-head">
            <h2 role="status">
              {results.length} {results.length === 1 ? 'article' : 'articles'}
            </h2>
            <button className="inline-link" onClick={() => filter('q', '', true)}>
              Clear search
            </button>
          </div>
          {results.length ? (
            <Directory items={results} />
          ) : (
            <p className="atlas-empty">Try a shorter search, a name like Torvalds or a year like 1991.</p>
          )}
          <Link className="atlas-out" to={'/sources/?q=' + encodeURIComponent(query)}>
            Search the source directory <ArrowRight size={17} />
          </Link>
        </section>
      ) : view === 'history' ? (
        <section className="atlas-topic">
          <div className="atlas-section-head">
            <h2>A history of Linux</h2>
            <span className="atlas-kicker">{timeline.length} milestones</span>
          </div>
          <div role="group" aria-label="Filter timeline" className="atlas-filters">
            {eras.map((era) => (
              <button
                key={era}
                aria-pressed={area === era}
                onClick={() => filter('era', era === eras[0] ? '' : era)}
              >
                {era}
              </button>
            ))}
          </div>
          <ol className="atlas-line">
            {timeline
              .filter((t) => area === eras[0] || area === eraFor(t.year!))
              .map((item) => (
                <li key={item.id}>
                  <Link to={articlePath(item)}>
                    <time>{item.year}</time>
                    <span className="atlas-marker" />
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.summary}</p>
                    </div>
                    <ArrowUpRight size={21} />
                  </Link>
                </li>
              ))}
          </ol>
        </section>
      ) : view === 'achievements' ? (
        <section className="atlas-topic">
          <div className="atlas-section-head">
            <h2>Linux in the world</h2>
            <span className="atlas-kicker">{achievements.length} achievements</span>
          </div>
          <ul className="atlas-achievements">
            {[...achievements].reverse().map((item) => (
              <li key={item.id}>
                <Link to={articlePath(item)}>
                  <div className="atlas-kicker">
                    {item.year ?? item.location ?? item.category} <ArrowUpRight size={18} />
                  </div>
                  <strong>{item.highlight}</strong>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : view === 'articles' ? (
        <section className="atlas-topic">
          <div className="atlas-section-head">
            <h2>A–Z index</h2>
            <label className="atlas-select">
              Topic{' '}
              <select value={topic ?? ''} onChange={(e) => filter('topic', e.target.value)}>
                <option value="">All topics ({entries.length})</option>
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <Directory items={results} letters={!topic} />
        </section>
      ) : view === 'saved' ? (
        <section className="atlas-topic">
          <div className="atlas-section-head">
            <h2>Saved articles</h2>
            <span className="atlas-kicker">On this device</span>
          </div>
          {saved.length ? (
            <Directory items={saved} />
          ) : (
            <p className="atlas-empty">
              Use the bookmark button on an article to keep it here.{' '}
              <Link className="inline-link" to="/learn/articles/">
                Browse articles <ArrowRight size={16} />
              </Link>
            </p>
          )}
          <div className="atlas-section-head">
            <h2>Recently read</h2>
          </div>
          {recent.length ? (
            <Directory items={recent} />
          ) : (
            <p className="atlas-empty">The last six articles you open will appear here.</p>
          )}
        </section>
      ) : (
        <Overview />
      )}
    </div>
  );
}

function Cover() {
  const [number, setNumber] = useState(0);
  const item = featured[number].entry;
  const step = (delta: number) => setNumber((v) => (v + delta + featured.length) % featured.length);
  return (
    <section className="atlas-feature" aria-label="Featured articles">
      <div className="atlas-visual" key={item.id}>
        {item.id === 'ingenuity' ? (
          <figure>
            <img
              width="1600"
              height="939"
              src={coverImage}
              alt="NASA’s illustration of the Ingenuity helicopter above the Martian landscape"
            />
            <figcaption>
              <a href={SOURCE_BY_ID['mars-art'].url} target="_blank" rel="noopener noreferrer">
                Artist’s concept · NASA/JPL-Caltech <ArrowUpRight size={13} />
              </a>
            </figcaption>
          </figure>
        ) : item.id === 'top500' ? (
          <div
            className="atlas-chart"
            role="img"
            aria-label="All 500 systems listed in November 2017 ran Linux"
          >
            <div>
              {Array.from({ length: 500 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <p>
              TOP500 · Nov 2017 <span>500 / 500</span>
            </p>
          </div>
        ) : (
          <div className="atlas-message">
            <span>comp.os.minix</span>
            <span>25 Aug 1991</span>
            <blockquote>“What would you like to see most in minix?”</blockquote>
            <cite>Linus Torvalds</cite>
          </div>
        )}
      </div>
      <div className="atlas-lead">
        <div aria-live="polite" aria-atomic="true">
          <div className="atlas-kicker">
            Featured article <i /> {item.year}
          </div>
          <div className="atlas-headlines">
            {featured.map(({ entry, headline }) => (
              <div key={entry.id} inert={item !== entry}>
                <h2>
                  <Link to={articlePath(entry)}>{headline}</Link>
                </h2>
                <p>{entry.summary}</p>
              </div>
            ))}
          </div>
          <Link className="atlas-out" to={articlePath(item)}>
            Read the article <ArrowRight size={18} />
          </Link>
        </div>
        <div className="atlas-slide">
          <button aria-label="Previous feature" onClick={() => step(-1)}>
            <ChevronLeft size={19} />
          </button>
          <span>
            0{number + 1} / 0{featured.length}
          </span>
          <button aria-label="Next feature" onClick={() => step(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
    </section>
  );
}

function Overview() {
  const trails = [
    [
      'Start here',
      'linux',
      'atlas-kernel-subsystems',
      'atlas-distributions-guide',
      'atlas-desktop-environments',
    ],
    ['How it began', 'unix', 'gnu', 'linus-torvalds', 'linux-gpl'],
    ['Where Linux runs', 'android', 'kerala-schools', 'proton', 'frontier'],
  ];
  return (
    <>
      <Cover />
      <div className="atlas-section-head">
        <h2>Explore the Atlas</h2>
        <Link className="inline-link" to="/learn/articles/">
          All {entries.length} articles <ArrowRight size={17} />
        </Link>
      </div>
      <div className="atlas-trails">
        {trails.map(([title, ...ids]) => (
          <section key={title}>
            <h3>{title}</h3>
            {ids.map((id) => {
              const article = byId.get(id)!;
              return (
                <Link to={articlePath(article)} key={id}>
                  {article.title} <ArrowUpRight size={16} />
                </Link>
              );
            })}
          </section>
        ))}
      </div>
      <div className="atlas-footnotes">
        <Link to="/learn/history/">
          Follow the timeline <ArrowDownRight size={22} />
          <span>
            {timeline[0].year}–{timeline.at(-1)?.year}
          </span>
        </Link>
        <Link to="/sources/">
          Explore the sources <ArrowDownRight size={22} />
          <span>{SOURCES.length} references</span>
        </Link>
      </div>
    </>
  );
}

function Directory({ items, letters = false }: { items: Entry[]; letters?: boolean }) {
  const { state } = useAppStore();
  return (
    <ul className="atlas-results">
      {items.map((item, i) => {
        const letter = item.title[0].toUpperCase();
        return (
          <li key={item.id}>
            {letters && (
              <span aria-hidden="true">
                {items[i - 1]?.title[0].toUpperCase() !== letter ? letter : ''}
              </span>
            )}
            <Link to={articlePath(item)}>
              <div>
                <span className="atlas-kicker">
                  {item.category}
                  {item.year ? ' · ' + item.year : ''}
                </span>
                <h3>
                  {item.title}{' '}
                  {state.bookmarkedAtlasIds.includes(item.id) && <Bookmark size={17} aria-label="Saved" />}
                </h3>
                <p>{item.summary}</p>
              </div>
              <ArrowUpRight size={21} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
