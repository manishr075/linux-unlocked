import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  CircleSlash,
  Clock,
  Search,
  SlidersHorizontal,
  X,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import {
  filters,
  formatReportDate,
  gameMatches,
  games,
  reportSource,
  snapshot,
  statusInfo,
  type Filter,
  type Game,
} from '../engines/gameReports';
import '../styles/games.css';

const statusIcons = {
  Supported: Check,
  Running: SlidersHorizontal,
  Broken: Wrench,
  Denied: CircleSlash,
  Planned: Clock,
};
const perPage = 12;
const credits = import.meta.env.BASE_URL + 'community-credits.txt';

// The controller is an original decorative vector, with no game or cover assets.
function Controller() {
  return (
    <svg className="gamepad" viewBox="0 0 284 160" fill="none" aria-hidden="true">
      <defs>
        <pattern id="game-dots" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1" fill="#9bb18b" opacity=".24" />
        </pattern>
        <linearGradient id="shell" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#40473b" />
          <stop offset="1" stopColor="#1b201b" />
        </linearGradient>
      </defs>
      <path fill="url(#game-dots)" d="M0 10h284v147H0z" />
      <g stroke="#bafd58" strokeWidth="2.5">
        <path d="M38 46h14m-7-7v14m198 40h12m-6-6v12M68 123h8m-4-4v8" />
      </g>
      <g transform="rotate(-12 146 90)" strokeLinejoin="round">
        <path
          d="M146 60V36C146 9 205 39 205 14c0-17-34-5-21 8 11 11 54 12 84-5"
          stroke="#050605"
          strokeWidth="7"
        />
        <path
          d="M146 60V36C146 9 205 39 205 14c0-17-34-5-21 8 11 11 54 12 84-5"
          stroke="#8f9e87"
          strokeWidth="3"
        />
        <path d="M140 43h12v17h-12z" fill="#778168" stroke="#151814" strokeWidth="3" />
        <path
          d="M90 49h112q18 0 18 18l7 40q1 16-9 23-16 12-33-4l-15-16h-48l-15 16q-17 16-33 4-10-7-9-23l7-40q0-18 18-18Z"
          stroke="#050806"
          strokeWidth="5"
          fill="#070907"
          transform="translate(0 6)"
        />
        <path
          d="M90 49h112q18 0 18 18l7 40q1 16-9 23-16 12-33-4l-15-16h-48l-15 16q-17 16-33 4-10-7-9-23l7-40q0-18 18-18Z"
          stroke="#85937b"
          strokeWidth="1.7"
          fill="url(#shell)"
        />
        <path d="M77 69q0-15 15-15h107q14 0 15 13" stroke="#adb6a8" opacity=".7" strokeWidth="2" />
        <g fill="#151814" stroke="#090a09" strokeWidth="3">
          <circle cx="99" cy="83" r="22" />
          <circle cx="193" cy="83" r="22" />
        </g>
        <path
          fill="#bfc9b9"
          stroke="#10120f"
          strokeWidth="2"
          d="M93 65h12v12h12v12h-12v12H93V89H81V77h12z"
        />
        <g stroke="#0c110b" strokeWidth="2">
          <circle cx="193" cy="71" r="6.5" fill="#bafd58" />
          <circle cx="205" cy="83" r="6.5" fill="#e1ffab" />
          <circle cx="193" cy="95" r="6.5" fill="#869776" />
          <circle cx="181" cy="83" r="6.5" fill="#c7b1ff" />
        </g>
        <path d="M132 89h9m10 0h9" stroke="#0e110d" strokeLinecap="round" strokeWidth="6" />
        <path d="M132 87h9m10 0h9" stroke="#989f93" strokeLinecap="round" strokeWidth="3" />
        <path d="M138 65h16" stroke="#bafd58" strokeWidth="4" />
      </g>
    </svg>
  );
}

function GameRow({ game }: { game: Game }) {
  const { state, toggleGame } = useAppStore();
  const saved = state.savedGames.includes(game.slug);
  const { tone, note } = statusInfo[game.status];
  const Icon = statusIcons[game.status];
  const [open, setOpen] = useState(false);
  const infoId = 'details-' + game.slug;
  return (
    <li className="report" data-tone={tone}>
      <div className="report-line">
        <button
          className="report-toggle"
          aria-expanded={open}
          aria-controls={infoId}
          onClick={() => setOpen(!open)}
        >
          <span className="report-name">{game.name}</span>
          <span className="report-protection">{game.protection}</span>
          <span className="report-status">
            <Icon size={15} />
            {game.status}
          </span>
          <ChevronDown className="report-caret" size={17} />
        </button>
        <button
          className="game-save"
          aria-label={'Save ' + game.name}
          aria-pressed={saved}
          title={saved ? 'Remove from my games' : 'Save to my games'}
          onClick={() => toggleGame(game.slug)}
        >
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="report-details" hidden={!open} id={infoId}>
        <p>{note}</p>
        <div>
          <span>
            Entry changed <time dateTime={game.changed}>{formatReportDate(game.changed)}</time>
          </span>
          <a href={'https://areweanticheatyet.com/game/' + game.slug} target="_blank" rel="noreferrer">
            Full report <ArrowUpRight size={15} />
          </a>
          {game.steam && (
            <a href={'https://www.protondb.com/app/' + game.steam} target="_blank" rel="noreferrer">
              ProtonDB <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

export default function GamesPage() {
  const location = useLocation();
  // Keep focus while replacing search filters, but reset the input on a new
  // navigation (e.g. a second game chosen through global search).
  const session: string = location.state?.gameSession ?? location.key;
  return <GameChecker key={session} session={session} />;
}

function GameChecker({ session }: { session: string }) {
  const { state } = useAppStore();
  const [params, setParams] = useSearchParams();
  // Router transitions are deferred. Keep the input synchronous during fast typing.
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const filter = filters.find((f) => f === params.get('status')) ?? 'All';
  const savedOnly = params.get('view') === 'saved';
  const [offset, setOffset] = useState(0);
  const saved = useMemo(() => new Set(state.savedGames), [state.savedGames]);
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const matches = useMemo(
    () => gameMatches(query, savedOnly ? saved : undefined),
    [query, savedOnly, saved],
  );
  const results = filter === 'All' ? matches : matches.filter((g) => g.status === filter);
  const count = results.length;
  const start = Math.min(offset, Math.max(0, Math.floor((count - 1) / perPage) * perPage));
  const end = Math.min(start + perPage, count);
  const totalSaved = games.filter((g) => saved.has(g.slug)).length;

  function update(q: string, status: Filter, mine: boolean) {
    setQuery(q);
    setOffset(0);
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (status !== 'All') next.set('status', status);
    if (mine) next.set('view', 'saved');
    setParams(next, { replace: true, preventScrollReset: true, state: { gameSession: session } });
  }

  function page(next: number) {
    setOffset(next);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  return (
    <div className="games-page site-width">
      <header className="games-intro">
        <div>
          <div className="reader-tag">Game compatibility</div>
          <h1>
            Can I play it
            <br /> on Linux<span>?</span>
          </h1>
          <p>
            Check anti-cheat support for online play. The same game can work in one queue and be blocked in
            another.
          </p>
        </div>
        <Controller />
      </header>
      <div className="game-source">
        <span>
          <strong>{games.length.toLocaleString('en-US')}</strong> community reports
        </span>
        <span>
          Snapshot <time dateTime={snapshot}>{formatReportDate(snapshot)}</time>
        </span>
        <a href={reportSource} target="_blank" rel="noreferrer">
          Are We Anti-Cheat Yet? <ArrowUpRight size={14} />
        </a>
      </div>
      <section aria-label="Game search">
        <div className="game-search">
          <label>
            <Search size={21} />
            <input
              type="search"
              value={query}
              aria-label="Search games or anti-cheat"
              ref={input}
              placeholder="Search games or anti-cheat"
              maxLength={100}
              onChange={(event) => update(event.target.value, filter, savedOnly)}
            />
          </label>
          {query && (
            <button
              aria-label="Clear game search"
              onClick={() => {
                update('', filter, savedOnly);
                input.current?.focus();
              }}
            >
              <X size={19} />
            </button>
          )}
          <button
            className="my-games"
            aria-pressed={savedOnly}
            onClick={() => update('', 'All', !savedOnly)}
          >
            <Bookmark size={17} /> My games <span>{totalSaved}</span>
          </button>
        </div>
        <div className="game-filters" role="group" aria-label="Filter by reported status">
          {filters.map((status) => (
            <button
              key={status}
              aria-pressed={filter === status}
              onClick={() => update(query, status, savedOnly)}
            >
              {status}
            </button>
          ))}
        </div>
        <div className="reports-heading">
          <h2 ref={heading} tabIndex={-1} aria-live="polite" aria-atomic="true">
            {count ? start + 1 + '–' + end + ' of ' + count.toLocaleString('en-US') : 'No matches'}
          </h2>
          {!savedOnly && !query && filter === 'All' && (
            <button onClick={() => update('CS2', 'All', false)}>
              Compare CS2 modes <ArrowRight size={15} />
            </button>
          )}
          {savedOnly && <span>Saved on this device</span>}
        </div>
        <ul className="report-list">
          {results.slice(start, end).map((game) => (
            <GameRow key={game.slug} game={game} />
          ))}
        </ul>
        {!count && (
          <div className="game-empty">
            <p>
              {savedOnly && !totalSaved
                ? 'Use the bookmark beside a game to save it here.'
                : 'Try a shorter name or clear the filters. A missing report tells us nothing about support.'}
            </p>
            <button
              onClick={() => {
                update('', 'All', false);
                input.current?.focus();
              }}
            >
              Show all games <ArrowRight size={16} />
            </button>
          </div>
        )}
        {count > perPage && (
          <div className="game-paging">
            <button disabled={!start} onClick={() => page(start - perPage)}>
              <ArrowLeft size={16} /> Previous
            </button>
            <span>
              {start / perPage + 1} / {Math.ceil(count / perPage)}
            </span>
            <button disabled={end >= count} onClick={() => page(end)}>
              Next <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
      <footer className="game-note">
        <div>
          <h2>Before you switch</h2>
          <p>
            Open a game’s report for the setup and the source. Reports can go out of date. Confirm with the
            publisher and try your usual mode before giving up access to Windows.
          </p>
          <a href={credits} rel="noreferrer" target="_blank">
            Source credits and licences
          </a>
        </div>
        <Link className="action primary" to="/migration?step=3">
          Review my apps <ArrowRight size={17} />
        </Link>
      </footer>
    </div>
  );
}
