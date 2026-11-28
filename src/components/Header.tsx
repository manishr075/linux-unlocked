import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { m } from 'motion/react';
import { Menu, Search, X } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';

const PRIMARY_GOALS = [
  { label: 'Discover', to: '/discover', matchPrefixes: ['/discover'] },
  { label: 'Experience', to: '/experience', matchPrefixes: ['/experience', '/terminal'] },
  { label: 'Learn', to: '/learn', matchPrefixes: ['/learn'] },
  { label: 'Choose', to: '/distributions', matchPrefixes: ['/distributions', '/compatibility'] },
  { label: 'Switch', to: '/migration', matchPrefixes: ['/migration'] },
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
  const { setSearchOpen } = useAppStore();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const location = useLocation();
  const mobileOpen = openPath === location.pathname;

  const prefetchSearch = () => {
    void import('../engines/search');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A0C10]/90 backdrop-blur-md border-b border-[#232B3A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-[#F3F4F6] font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0 hover:text-[#60A5FA] transition-colors group"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 transition-transform duration-200 group-hover:scale-105"
          >
            <rect x="2" y="2" width="20" height="20" rx="4" stroke="#3B82F6" strokeWidth="1.75" />
            <path d="M7 9L11 12L7 15" stroke="#F3F4F6" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="12.5" y1="15" x2="17" y2="15" stroke="#60A5FA" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
          <span>Linux Unlocked</span>
        </Link>

        {/* Zone 2: 5 Primary Goal Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {PRIMARY_GOALS.map((item) => {
            const isActive = item.matchPrefixes.some((p) => location.pathname.startsWith(p));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#F3F4F6]' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {item.label}
                {isActive && (
                  <m.span
                    layoutId="header-nav-indicator"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3B82F6]"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action (Global Search Ctrl+K) + Mobile Drawer Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            onMouseEnter={prefetchSearch}
            onFocus={prefetchSearch}
            aria-label="Open global search (Ctrl+K)"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F3F4F6] bg-[#171C26] hover:bg-[#232B3A] border border-[#232B3A] hover:border-[#354156] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Search</span>
            <kbd className="hidden sm:inline-block ml-1 text-[10px] font-mono text-[#9CA3AF] px-1.5 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A]">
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
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#232B3A] bg-[#11151C] text-[#F3F4F6] hover:bg-[#171C26]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#232B3A] bg-[#11151C] px-4 py-4"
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
                      : 'bg-[#171C26] text-[#9CA3AF] hover:text-[#F3F4F6]'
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
