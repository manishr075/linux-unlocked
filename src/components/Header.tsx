import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { m } from 'motion/react';
import { Code2, Menu, Search, User, X } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';

const PRIMARY_GOALS = [
  { label: 'Discover', devLabel: '01 Kernel', to: '/discover', matchPrefixes: ['/discover'] },
  { label: 'Experience', devLabel: '02 Sandbox', to: '/experience', matchPrefixes: ['/experience', '/terminal'] },
  { label: 'Learn', devLabel: '03 Atlas', to: '/learn', matchPrefixes: ['/learn'] },
  { label: 'Choose', devLabel: '04 Hardware', to: '/distributions', matchPrefixes: ['/distributions', '/compatibility'] },
  { label: 'Switch', devLabel: '05 Migrate', to: '/migration', matchPrefixes: ['/migration'] },
];

const ALL_MOBILE_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Discover Linux', to: '/discover' },
  { label: 'Desktop Simulator', to: '/experience' },
  { label: 'Terminal Playground', to: '/terminal' },
  { label: 'Linux Atlas', to: '/learn' },
  { label: 'Distribution Explorer', to: '/distributions' },
  { label: 'Compatibility Guide', to: '/compatibility' },
  { label: 'Migration Planner', to: '/migration' },
  { label: 'Source Registry', to: '/sources' },
  { label: 'About & Local Data', to: '/about' },
];

export const Header: React.FC = () => {
  const { state, setSiteMode, setSearchOpen } = useAppStore();
  const isDev = state.siteMode === 'dev';
  const [openPath, setOpenPath] = useState<string | null>(null);
  const location = useLocation();
  const mobileOpen = openPath === location.pathname;

  const prefetchSearch = () => {
    void import('../engines/search');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/92 backdrop-blur-md border-b border-[#27272A]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[#FAFAFA] font-display font-semibold text-sm sm:text-base tracking-tight whitespace-nowrap shrink-0 hover:text-white transition-colors"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 transition-transform duration-200 group-hover:scale-105"
          >
            <rect x="2" y="2" width="20" height="20" rx="4" stroke={isDev ? '#60A5FA' : '#3B82F6'} strokeWidth="1.75" />
            <path d="M7 9L11 12L7 15" stroke="#FAFAFA" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="12.5" y1="15" x2="17" y2="15" stroke={isDev ? '#10B981' : '#60A5FA'} strokeWidth="1.75" strokeLinecap="round" />
          </svg>
          <span>Linux Unlocked</span>
          {isDev && (
            <span className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-[#18181B] border border-[#3F3F46] text-[#60A5FA]">
              DEV
            </span>
          )}
        </Link>

        {/* Zone 2: 5 Primary Goal Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className={`hidden md:flex items-center gap-3.5 lg:gap-6 ${isDev ? 'font-mono text-xs' : 'text-sm font-medium'}`}
        >
          {PRIMARY_GOALS.map((item) => {
            const isActive = item.matchPrefixes.some((p) => location.pathname.startsWith(p));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative py-4 transition-colors whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#FAFAFA]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {isDev ? item.devLabel : item.label}
                {isActive && (
                  <m.span
                    layoutId="header-nav-indicator"
                    transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 right-0 h-px ${isDev ? 'bg-[#60A5FA]' : 'bg-[#FAFAFA]'}`}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Zone 3: Mode Switch (User | Dev) + Search + Mobile Drawer */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Interface mode switcher"
            data-testid="site-mode-switcher"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#101012] border border-[#27272A] text-[11px] font-medium"
          >
            <button
              type="button"
              onClick={() => setSiteMode('user')}
              aria-pressed={!isDev}
              title="User Mode — Calm plain-English PC switcher guide"
              className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                !isDev ? 'text-[#09090B] font-semibold' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {!isDev && (
                <m.span
                  layoutId="header-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-md bg-[#FAFAFA]"
                />
              )}
              <User className="w-3 h-3 relative z-10" />
              <span className="relative z-10">User</span>
            </button>
            <button
              type="button"
              onClick={() => setSiteMode('dev')}
              aria-pressed={isDev}
              title="Dev Mode — Kernel telemetry, GLSL shaders, Cannon.js physics & GSAP scrollytelling (Alt+M)"
              className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-mono transition-colors whitespace-nowrap ${
                isDev ? 'text-white font-semibold' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {isDev && (
                <m.span
                  layoutId="header-mode-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-md bg-[#3B82F6]"
                />
              )}
              <Code2 className="w-3 h-3 relative z-10" />
              <span className="relative z-10">Dev</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            onMouseEnter={prefetchSearch}
            onFocus={prefetchSearch}
            aria-label="Open global search (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-2 text-xs font-medium text-[#FAFAFA] bg-[#18181B] hover:bg-[#27272A] border border-[#27272A] hover:border-[#3F3F46] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden xl:inline-block ml-1 text-[10px] font-mono text-[#A1A1AA] px-1.5 py-0.5 rounded bg-[#09090B] border border-[#27272A]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenPath((prev) => (prev === location.pathname ? null : location.pathname))
            }
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#27272A] bg-[#101012] text-[#FAFAFA] hover:bg-[#18181B]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#27272A] bg-[#101012] px-4 py-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {ALL_MOBILE_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpenPath(null)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#3B82F6] text-white'
                      : 'bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
