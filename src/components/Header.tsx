import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowRightLeft, BookOpen, Boxes, ChevronDown, Code2, Compass, ListChecks, FileText,
  Gamepad2, GraduationCap, History, Trophy, Home, Info, Menu, Monitor, Route, Search, CircleHelp, Terminal, User, X,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';

const PRIMARY = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Try Linux', to: '/try', icon: Monitor },
  { label: 'Lessons', to: '/discover', icon: GraduationCap },
  { label: 'Linux Atlas', to: '/learn', icon: BookOpen },
  { label: 'Terminal', to: '/terminal', icon: Terminal },
];

const SWITCH = [
  { label: 'Check my apps', to: '/#fit', icon: ListChecks },
  { label: 'Check my games', to: '/games/', icon: Gamepad2 },
  { label: 'Distro explorer', to: '/distributions', icon: Compass },
  { label: 'App alternatives', to: '/#apps', icon: ArrowRightLeft },
  { label: 'Compatibility', to: '/compatibility', icon: Boxes },
  { label: 'Migration planner', to: '/migration', icon: Route },
];

const REFERENCE = [
  { label: 'Linux history', to: '/learn/history/', icon: History },
  { label: 'Achievements', to: '/learn/achievements/', icon: Trophy },
  { label: 'Desktop layouts', to: '/experience', icon: Monitor },
  { label: 'Sources', to: '/sources', icon: FileText },
  { label: 'About & local data', to: '/about', icon: Info },
];

export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src={import.meta.env.BASE_URL + 'favicon.svg'} width="36" height="36" alt="" />
      Linux Unlocked
    </Link>
  );
}

function ModeSwitch() {
  const { state, setSiteMode } = useAppStore();
  return (
    <div role="group" aria-label="Interface mode" data-testid="site-mode-switcher" className="mode-switch">
      <button type="button" onClick={() => setSiteMode('user')} aria-pressed={state.siteMode === 'user'}
        title="Beginner lessons and interactive tools (Alt+M)">
        <User size={15} /> User
      </button>
      <button type="button" onClick={() => setSiteMode('dev')} aria-pressed={state.siteMode === 'dev'}
        title="Live Linux lab and system internals (Alt+M)">
        <Code2 size={16} /> Dev
      </button>
    </div>
  );
}

export function Header() {
  const { state, setSearchOpen, setMentorOpen, setSiteMode, searchOpen, mentorOpen } = useAppStore();
  const { pathname, key } = useLocation();
  const currentPath = pathname.replace(/\/$/, '') || '/';
  const isCurrent = (url: string) => (url.replace(/\/$/, '') || '/') === currentPath;
  const [menu, setMenu] = useState<'mobile' | 'explore' | null>(null);
  const root = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        opener.current?.focus();
      }
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMenu(null));
    return () => cancelAnimationFrame(raf);
  }, [key, mentorOpen, searchOpen]);

  const toggleMenu = (event: React.MouseEvent<HTMLButtonElement>, name: 'mobile' | 'explore') => {
    opener.current = event.currentTarget;
    setMenu(menu === name ? null : name);
  };

  const links = (group: string, items: typeof PRIMARY) => (
    <div className="menu-links" role="group" aria-label={group}>
      <span aria-hidden="true">{group}</span>
      {items.map(({ label, to, icon: Icon }) => (
        <Link key={to} to={to} aria-current={isCurrent(to) ? 'page' : undefined}
          onClick={() => {
            if ((to === '/#apps' || to === '/#fit') && state.siteMode === 'dev') setSiteMode('user');
            setMenu(null);
          }}>
          <Icon size={17} /> {label}
        </Link>
      ))}
    </div>
  );

  return (
    <header className="site-header" ref={root}>
      <div className="site-width header-row">
        <Brand />
        <nav className="desktop-links" aria-label="Primary navigation">
          {PRIMARY.map(({ to, label }) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <div className="relative flex">
            <button type="button" onClick={e => toggleMenu(e, 'explore')} aria-expanded={menu === 'explore'}
              className={!pathname.startsWith('/learn') && [...SWITCH, ...REFERENCE].some(item => isCurrent(item.to)) ? 'active' : ''}>
              Explore <ChevronDown size={15} />
            </button>
            {menu === 'explore' && <div className="explore-menu">
              {links('Plan a switch', SWITCH)}
              {links('Explore Linux', REFERENCE)}
            </div>}
          </div>
        </nav>
        <div className="header-actions">
          <button type="button" className="search-trigger" aria-keyshortcuts="Control+K Meta+K"
            onClick={() => setSearchOpen(true)} onFocus={() => void import('../engines/search').catch(() => {})}>
            <Search size={17} /><span className="sr-only min-[1241px]:not-sr-only">Search</span>{' '}<kbd>{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          <div className="hidden sm:block"><ModeSwitch /></div>
          <button type="button" className="mentor-trigger" onClick={() => setMentorOpen(true)}
            title="Ask Linux Mentor" aria-label="Open Linux Mentor chat">
            <CircleHelp size={18} />
          </button>
          <button type="button" className="mobile-trigger" onClick={e => toggleMenu(e, 'mobile')}
            aria-label={menu === 'mobile' ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menu === 'mobile'}>
            {menu === 'mobile' ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu === 'mobile' && (
        <nav aria-label="Mobile navigation" className="mobile-menu">
          <div className="sm:hidden flex items-center justify-between pb-3">
            <span className="text-sm text-slate-300">Interface mode</span><ModeSwitch />
          </div>
          {links('Start here', PRIMARY)}
          {links('Plan a switch', SWITCH)}
          {links('Explore Linux', REFERENCE)}
        </nav>
      )}
    </header>
  );
}
