import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  Link2,
  Printer,
} from 'lucide-react';
import { DepthSwitcher } from '../components/SharedVisuals';
import { useAppStore } from '../store/AppStoreContext';
import { SOURCE_BY_ID } from '../data/sources';
import { articlePath, byId, parseText, sectionsOf, seeAlso, timeline, type Entry } from '../data/library';

const flightPhoto = import.meta.env.BASE_URL + 'atlas/first-flight.jpg';
function Inline({ text }: { text: string }) {
  return parseText(text).map((part, i) =>
    part.target ? (
      <Link key={i} to={articlePath(byId.get(part.target)!)}>
        {part.text}
      </Link>
    ) : (
      part.text
    ),
  );
}

function Illustration({ id }: { id: string }) {
  if (id === 'ingenuity')
    return (
      <figure className="atlas-photo">
        <img
          width="640"
          height="480"
          src={flightPhoto}
          alt="The shadow of the Ingenuity helicopter cast on the ground on Mars"
        />
        <figcaption>
          Ingenuity’s downward-facing camera captured its own shadow on 19 April 2021.{' '}
          <a href={SOURCE_BY_ID['first-flight'].url} target="_blank" rel="noopener noreferrer">
            NASA/JPL-Caltech · PIA24584 <ArrowUpRight size={14} />
          </a>
        </figcaption>
      </figure>
    );
  if (id === 'linus-torvalds')
    return (
      <figure className="atlas-quote">
        <blockquote>“What would you like to see most in minix?”</blockquote>
        <figcaption>
          <a href={SOURCE_BY_ID['minix-post'].url} target="_blank" rel="noopener noreferrer">
            Linus Torvalds · comp.os.minix · 25 Aug 1991 <ArrowUpRight size={15} />
          </a>
        </figcaption>
      </figure>
    );
  return null;
}

export function AtlasReader({ entry }: { entry: Entry }) {
  const { state, recordAtlasView, toggleAtlasBookmark, setMentorContextHint, setPreferredDepth } =
    useAppStore();
  const saved = state.bookmarkedAtlasIds.includes(entry.id);
  const sections = sectionsOf(entry, state.preferredDepth);
  const correction = new URLSearchParams({
    title: 'Atlas correction — ' + entry.title,
    body:
      'Article — ' +
      articlePath(entry) +
      '\n\nWhich passage needs a correction?\n\nWhat should it say?\n\nLink to a supporting source\n',
  });
  const references = entry.sourceIds.map((id) => SOURCE_BY_ID[id]);
  const position = timeline.findIndex((a) => a.id === entry.id);
  const next = position >= 0 ? timeline[position + 1] : null;
  const prev = position >= 0 ? timeline[position - 1] : null;
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [current, setCurrent] = useState(sections[0].id);
  const progress = useRef<HTMLProgressElement>(null);
  const article = useRef<HTMLElement>(null);
  const contents = sections
    .map((s) => ({ id: s.id, title: s.heading }))
    .concat([{ id: 'references', title: 'References' }]);

  useEffect(() => {
    recordAtlasView(entry.id);
    setMentorContextHint('Linux Atlas — ' + entry.title);
    return () => setMentorContextHint(null);
  }, [entry, recordAtlasView, setMentorContextHint]);

  useEffect(() => {
    if (copy !== 'copied') return;
    const id = window.setTimeout(() => setCopy('idle'), 2400);
    return () => window.clearTimeout(id);
  }, [copy]);

  useEffect(() => {
    const headings = [...sections.map((s) => s.id), 'references'].map((id) => document.getElementById(id));
    function track() {
      const rect = article.current?.getBoundingClientRect();
      if (!rect || !progress.current) return;
      const done = rect.bottom <= window.innerHeight + 8;
      progress.current.value = done
        ? 1
        : Math.max(0, (95 - rect.top) / Math.max(rect.height - window.innerHeight + 95, 1));
      const active = headings.findLast((el) => el && el.getBoundingClientRect().top <= 148);
      setCurrent(done ? 'references' : active?.id || sections[0].id);
    }
    track();
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', track);
    return () => {
      window.removeEventListener('scroll', track);
      window.removeEventListener('resize', track);
    };
  }, [sections]);

  async function copyLink() {
    try {
      const link = new URL(window.location.href);
      link.hash = '';
      link.search = '';
      await navigator.clipboard.writeText(link.href);
      setCopy('copied');
    } catch {
      setCopy('manual');
    }
  }

  return (
    <div className="site-width atlas-reading work-page">
      <progress ref={progress} className="atlas-progress" max={1} aria-label="Article progress" />
      <div className="atlas-tools">
        <nav aria-label="Breadcrumb">
          <Link to="/learn/">Linux Atlas</Link>
          <ChevronRight size={15} />
          {entry.year ? (
            <Link to="/learn/history/">History · {entry.year}</Link>
          ) : (
            <Link to={'/learn/articles/?topic=' + encodeURIComponent(entry.category)}>
              {entry.category}
            </Link>
          )}
        </nav>
        <div>
          <button
            aria-pressed={saved}
            aria-label="Bookmark article"
            onClick={() => toggleAtlasBookmark(entry.id)}
          >
            {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />} {saved ? 'Saved' : 'Save'}
          </button>
          <button onClick={copyLink}>
            {copy === 'copied' ? <Check size={17} /> : <Link2 size={17} />}
            <span aria-live="polite">{copy === 'copied' ? 'Copied' : 'Copy link'}</span>
          </button>
          <button aria-label="Print article" title="Print article" onClick={() => window.print()}>
            <Printer size={17} />
          </button>
        </div>
      </div>
      {copy === 'manual' && (
        <label className="atlas-copy">
          Copy this address{' '}
          <input
            readOnly
            onFocus={(e) => e.target.select()}
            value={window.location.href.split(/[?#]/)[0]}
          />
        </label>
      )}
      <div className="atlas-layout">
        <article ref={article} id="atlas-reader" className="atlas-body">
          <div className="reader-tag">
            {entry.category} ·{' '}
            {'depths' in entry
              ? entry.readMinutes + ' min read'
              : entry.highlight || (entry.year ? 'Linux history' : 'Start here')}
          </div>
          <h1>{entry.title}</h1>
          <p className="atlas-summary">{entry.summary}</p>
          {'depths' in entry && (
            <div className="atlas-depth">
              <span>Explanation level</span>
              <DepthSwitcher value={state.preferredDepth} onChange={setPreferredDepth} />
            </div>
          )}
          <details className="atlas-contents-small">
            <summary>Contents</summary>
            {contents.map((item) => (
              <a key={item.id} href={'#' + item.id}>
                {item.title}
              </a>
            ))}
          </details>
          <Illustration id={entry.id} />
          {sections.map((section) => (
            <section key={section.id} id={section.id}>
              <h2>{section.heading}</h2>
              {section.body.map((text, i) => (
                <p key={i}>
                  <Inline text={text} />
                  {i === section.body.length - 1 &&
                    section.sourceIds?.map((id) => {
                      const n = entry.sourceIds.indexOf(id) + 1;
                      const name = SOURCE_BY_ID[id].name;
                      return (
                        <sup key={id}>
                          <a href={'#ref-' + id} title={name} aria-label={'Reference ' + n + ', ' + name}>
                            [{n}]
                          </a>
                        </sup>
                      );
                    })}
                </p>
              ))}
              {section.code && (
                <pre>
                  <code>{section.code}</code>
                </pre>
              )}
            </section>
          ))}
          {'depths' in entry && (
            <section className="atlas-takeaway">
              <h2>Key points</h2>
              <ul>
                {entry.keyTakeaways.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </section>
          )}
          {['linux', 'linux-1', 'raspberry-pi', 'atlas-terminal-basics', 'atlas-filesystem-fhs'].includes(
            entry.id,
          ) && (
            <Link to="/try" className="atlas-practice">
              Try a command in the live desktop <ArrowRight size={17} />
            </Link>
          )}
          {entry.id === 'proton' && (
            <Link to="/#fit" className="atlas-practice">
              Check your games and apps <ArrowRight size={17} />
            </Link>
          )}
          <section id="references" className="atlas-references">
            <h2>References</h2>
            <ol>
              {references.map((ref, i) => (
                <li key={ref.id} tabIndex={-1} id={'ref-' + ref.id}>
                  <span>[{i + 1}]</span>
                  <div>
                    <a target="_blank" rel="noopener noreferrer" href={ref.url}>
                      {ref.name} <ArrowUpRight size={15} />
                    </a>
                    <small>{ref.publisher}</small>
                  </div>
                </li>
              ))}
            </ol>
            <div className="atlas-reference-actions">
              <Link to="/sources/" className="inline-link">
                Source directory <ArrowRight size={16} />
              </Link>
              <a
                className="inline-link"
                href={'https://github.com/manishr075/linux-unlocked/issues/new?' + correction}
                target="_blank"
                rel="noopener noreferrer"
              >
                Suggest a correction on GitHub <ArrowUpRight size={16} />
              </a>
            </div>
          </section>
        </article>
        <aside>
          <nav aria-label="Table of contents" className="atlas-contents">
            <h2>On this page</h2>
            {contents.map((item) => (
              <a
                key={item.id}
                aria-current={current === item.id ? 'location' : undefined}
                href={'#' + item.id}
              >
                {item.title}
              </a>
            ))}
          </nav>
          <nav aria-label="See also" className="atlas-related">
            <h2>See also</h2>
            {seeAlso(entry).map((item) => (
              <Link key={item.id} to={articlePath(item)}>
                {item.title}
                <ArrowUpRight size={15} />
              </Link>
            ))}
          </nav>
        </aside>
      </div>
      {position !== -1 && (
        <nav aria-label="Adjacent milestones" className="atlas-adjacent">
          {prev ? (
            <Link to={articlePath(prev)}>
              <span>
                <ArrowLeft size={17} /> {prev.year}
              </span>
              {prev.title}
            </Link>
          ) : (
            <Link to="/learn/history/">Full timeline</Link>
          )}
          {next ? (
            <Link to={articlePath(next)}>
              <span>
                {next.year} <ArrowRight size={17} />
              </span>
              {next.title}
            </Link>
          ) : (
            <Link to="/learn/achievements/">
              All achievements <ArrowRight size={17} />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
