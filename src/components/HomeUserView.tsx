import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Code2, Monitor, Search, ShieldCheck, Terminal } from 'lucide-react';
import { LearningIntro } from './LearningIntro';
import { DISTRIBUTIONS } from '../data/distributions';
import { filterTranslatorEntries, type WindowsToLinuxEntry } from '../data/appTranslator';
import { useAppStore } from '../store/AppStoreContext';
import { DistroEmblem } from './SharedVisuals';

const MotherboardViewer = lazy(() => import('./MotherboardViewer').then(m => ({ default: m.MotherboardViewer })));

const QUICK_GOALS = [
  {
    id: 'beginner',
    label: 'Windows feel',
    recommended: ['linux-mint', 'zorin-os'],
    reason: 'Start with a familiar taskbar and app menu. Both options offer long-term support releases.',
  },
  {
    id: 'developer',
    label: 'Development',
    recommended: ['fedora', 'ubuntu'],
    reason: 'Try Fedora for newer development tools or Ubuntu LTS for a stable base. Both support containers.',
  },
  {
    id: 'gaming',
    label: 'Gaming',
    recommended: ['bazzite', 'pop-os'],
    reason: 'Compare a gaming-focused system with a general desktop. Check your games and graphics drivers before switching.',
  },
  {
    id: 'older',
    label: 'Older laptop',
    recommended: ['linux-mint', 'debian'],
    reason: 'Try the Xfce desktop on either distribution to keep memory use low.',
  },
];

const DESKTOP_LOOKS = [
  {
    id: 'cinnamon',
    label: 'Cinnamon Classic',
    distro: 'Linux Mint',
    note: 'A familiar app menu and bottom taskbar, much like Windows.',
  },
  {
    id: 'gnome',
    label: 'GNOME Minimal',
    distro: 'Fedora / Ubuntu',
    note: 'A top bar and an app overview keep the desktop clear.',
  },
  {
    id: 'kde',
    label: 'KDE Plasma',
    distro: 'openSUSE / Kubuntu',
    note: 'A traditional panel with many ways to customise your workspace.',
  },
  {
    id: 'tiling',
    label: 'Tiling / COSMIC',
    distro: 'Pop!_OS',
    note: 'Windows automatically fit together as you open more apps.',
  },
] as const;

interface HomeUserViewProps {
  initialComponent: string | null;
  initialDriverPreset: string | null;
}

function AppFinder() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<WindowsToLinuxEntry['category'] | 'All'>('All');
  const [expanded, setExpanded] = useState(false);
  const results = filterTranslatorEntries(query, category);
  const visible = expanded || query.trim() ? results : results.slice(0, 4);
  const categories = ['All', 'System Tools', 'Daily & Utilities', 'Productivity & Dev', 'Creative & Gaming'] as const;

  return (
    <section id="apps" aria-labelledby="apps-heading">
      <div className="chapter-label">05 / App alternatives</div>
      <div className="section-heading">
        <div>
          <h2 id="apps-heading">Find your apps on Linux<span>.</span></h2>
          <p className="tool-copy">Search for an app you use and see which Linux tools can do the same job.</p>
        </div>
        <label className="app-search">
          <Search size={18} />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search Word, Steam, Photoshop…"
            aria-label="Translate Windows or macOS app to Linux equivalent" />
        </label>
      </div>
      <div className="choices" role="group" aria-label="Filter app translator categories">
        {categories.map(cat => <button type="button" key={cat} aria-pressed={category === cat}
          onClick={() => { setCategory(cat); setExpanded(false); }}>{cat}</button>)}
      </div>
      <div className="app-results">
        <span className="sr-only" role="status">{results.length} matches</span>
        {visible.map(item => (
          <div className="app-result" key={item.id}>
            <div>
              <h3>{item.legacyApp}</h3>
              <span className={item.verdict === 'Native Linux App' ? 'text-emerald-300' :
                item.verdict === 'Open Alternative' ? 'text-sky-300' : 'text-amber-300'}>
                {item.verdict}
              </span>
            </div>
            <div>
              <p>{item.linuxEquivalent}</p>
              <p className="tool-copy">{item.note}</p>
            </div>
            {item.runnableInSandbox && (
              <Link className="inline-link" to={'/terminal?run=' + encodeURIComponent(item.runnableInSandbox)}>
                <Terminal size={16} /> Try {item.runnableInSandbox} <ArrowUpRight size={14} />
              </Link>
            )}
          </div>
        ))}
        {results.length === 0 && (
          <div className="p-6 text-sm text-center text-slate-300">
            No matches in this category.{' '}
            <button className="inline-link" onClick={() => { setQuery(''); setCategory('All'); }}>Clear filters</button>
          </div>
        )}
      </div>
      {results.length > 4 && !query.trim() && (
        <button className="inline-link mt-5" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show fewer apps' : 'Show all ' + results.length + ' app groups'}
        </button>
      )}
    </section>
  );
}

function SwitchTools() {
  const { state, updateDesktopPrefs } = useAppStore();
  const [goal, setGoal] = useState(QUICK_GOALS[0]);
  const [look, setLook] = useState(() =>
    DESKTOP_LOOKS.find(item => item.id === state.desktopPrefs.layoutPreset) ?? DESKTOP_LOOKS[0]);
  return (
    <section aria-labelledby="switch-heading">
      <div className="chapter-label">04 / Distributions & desktops</div>
      <div className="section-heading">
        <h2 id="switch-heading">Make Linux your own<span>.</span></h2>
        <Link className="inline-link" to="/distributions">Compare distributions <ArrowRight size={16} /></Link>
      </div>
      <div className="switch-tools">
        <div className="tool-panel">
          <h3>What will you use it for?</h3>
          <div className="choices" role="group" aria-label="Pick a goal">
            {QUICK_GOALS.map(item => <button key={item.id} type="button" aria-pressed={goal === item}
              onClick={() => setGoal(item)}>{item.label}</button>)}
          </div>
          <p className="tool-copy">{goal.reason}</p>
          <div className="recommendations">
            {goal.recommended.map(id => {
              const distro = DISTRIBUTIONS.find(d => d.id === id);
              return distro && (
                <Link key={id} to={'/distributions?inspect=' + id + '#details'}>
                  <DistroEmblem id={id} size={34} />{distro.name}<ArrowUpRight size={16} />
                </Link>
              );
            })}
          </div>
          <Link className="inline-link" to="/distributions#quiz">Take the six-question quiz <ArrowRight size={16} /></Link>
        </div>
        <div className="tool-panel">
          <h3>How should windows behave?</h3>
          <div className="choices" role="group" aria-label="Desktop layout">
            {DESKTOP_LOOKS.map(item => <button key={item.id} type="button" aria-pressed={look === item}
              onClick={() => setLook(item)}>{item.label}</button>)}
          </div>
          <p className="tool-copy"><strong>{look.distro}</strong> · {look.note}</p>
          <div aria-hidden="true" className={'layout-preview alpine-dusk ' + look.id}>
            <div className="preview-bar"><i /><i /><i /><i /></div>
            <div className="preview-window" /><div className="preview-window" />
          </div>
          <Link className="inline-link" to="/experience" onClick={() => updateDesktopPrefs({
            layoutPreset: look.id, taskbarPosition: look.id === 'gnome' || look.id === 'tiling' ? 'top' : 'bottom',
          })}><Monitor size={16} /> Try {look.label} <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
  );
}

function HardwareLab(props: HomeUserViewProps) {
  const { setSiteMode } = useAppStore();
  const container = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(Boolean(props.initialComponent) || !('IntersectionObserver' in window));
  useEffect(() => {
    if (!container.current || visible) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true);
    }, { rootMargin: '450px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [visible]);

  const loading = <div className="tool-panel min-h-[520px] text-slate-400" role="status">Loading hardware lab…</div>;
  return (
    <section id="hardware" ref={container} aria-labelledby="hardware-heading">
      <div className="chapter-label">06 / Hardware lab</div>
      <div className="section-heading">
        <div>
          <h2 id="hardware-heading">Inside your computer<span>.</span></h2>
          <p className="tool-copy">Select a component to see what it does and how Linux uses it.</p>
        </div>
        <button className="inline-link" onClick={() => { setSiteMode('dev'); window.scrollTo({ top: 0, behavior: 'instant' }); }}>
          <Code2 size={18} /> Open developer workbench <ArrowRight size={16} />
        </button>
      </div>
      {visible ? <Suspense fallback={loading}><MotherboardViewer {...props} /></Suspense> : loading}
    </section>
  );
}

export function HomeUserView(props: HomeUserViewProps) {
  return (
    <div data-testid="home-user-view" className="learning-home">
      <LearningIntro />
      <div className="home-tools site-width">
        <SwitchTools />
        <AppFinder />
        <HardwareLab {...props} />
        <section className="switch-plan">
          <div>
            <h2 className="tool-heading">Ready to switch?</h2>
            <p className="tool-copy">Check your hardware and plan your backups before changing your computer.</p>
          </div>
          <Link className="action" to="/compatibility"><ShieldCheck size={18} /> Check compatibility</Link>
          <Link className="action primary" to="/migration">Plan your switch <ArrowRight size={18} /></Link>
        </section>
      </div>
    </div>
  );
}
