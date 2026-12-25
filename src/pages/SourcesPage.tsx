import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { SOURCES, SOURCE_BY_ID } from '../data/sources';
import '../styles/sources.css';

const sections = Array.from(new Set(SOURCES.map((item) => item.domain))).sort();
const picks = [
  ['tlcl', 'Learn the shell'],
  ['man-pages', 'Look up a command'],
  ['mint-guide', 'Try a live USB'],
  ['arch-wiki', 'Troubleshoot Linux'],
  ['linux4noobs', 'Ask a question'],
  ['kernel-patches', 'Contribute a patch'],
];

export function SourcesPage() {
  const [params, setParams] = useSearchParams();
  const filter = sections.find((domain) => domain === params.get('group')) || '';
  const query = params.get('q') || '';
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = SOURCES.filter((src) => {
    if (filter && src.domain !== filter) return false;
    const text = [src.name, src.publisher, src.scope, src.domain, src.url].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const pages = sections
    .map((domain) => ({ domain, items: matches.filter((src) => src.domain === domain) }))
    .filter((section) => section.items.length);
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === 'q' });
  }
  return (
    <div className="site-width work-page registry">
      <header>
        <Link className="inline-link" to="/learn/">
          <ArrowLeft size={16} /> Linux Atlas
        </Link>
        <h1>Sources &amp; documentation</h1>
        <p>
          Start with the manual for your version. Community answers are useful leads when you can compare
          the hardware, software and date.
        </p>
      </header>
      <div className="source-options">
        <label>
          <Search size={19} />
          <input
            type="search"
            value={query}
            onChange={(e) => change('q', e.target.value)}
            placeholder="Title, publisher or topic"
            aria-label="Search source registry"
          />
        </label>
        <select
          aria-label="Filter sources by topic"
          value={filter}
          onChange={(e) => change('group', e.target.value)}
        >
          <option value="">All topics</option>
          {sections.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <span role="status">
          {matches.length} of {SOURCES.length} sources
        </span>
        {(filter || query) && <button onClick={() => setParams({})}>Reset</button>}
      </div>
      {!filter && !query && (
        <nav className="source-picks" aria-label="Start with a task">
          {picks.map(([id, label]) => {
            const src = SOURCE_BY_ID[id];
            return (
              <a href={src.url} target="_blank" rel="noopener noreferrer" key={id}>
                <span>
                  {label} <ArrowUpRight size={16} />
                </span>
                {src.name}
              </a>
            );
          })}
        </nav>
      )}
      {pages.map(({ domain, items }) => (
        <section key={domain}>
          <h2>{domain}</h2>
          <ul>
            {items.map((item) => (
              <li id={'source-' + item.id} key={item.id}>
                <a target="_blank" rel="noopener noreferrer" href={item.url}>
                  <div>
                    <h3>{item.name}</h3>
                    <small>{item.publisher}</small>
                  </div>
                  <p>{item.scope}</p>
                  <ArrowUpRight size={21} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!pages.length && <p>No sources match. Try a publisher such as NASA, or clear the filters.</p>}
    </div>
  );
}
