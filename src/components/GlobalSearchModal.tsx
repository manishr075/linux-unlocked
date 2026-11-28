import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { SearchDocument } from '../types';

const QUICK_SUGGESTIONS = [
  'kernel',
  'Wayland',
  'Fedora',
  'NVIDIA',
  'BitLocker',
  'grep',
  'permissions',
  'Flatpak',
];

type SearchEngineFn = (query: string) => Record<SearchDocument['domain'], SearchDocument[]>;

const EMPTY_GROUPED: Record<SearchDocument['domain'], SearchDocument[]> = {
  'Discover Lessons': [],
  'Linux Atlas': [],
  Distributions: [],
  'Terminal Commands': [],
  Compatibility: [],
  'Migration Resources': [],
};

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen } = useAppStore();
  if (!searchOpen) return null;
  return <GlobalSearchDialog onClose={() => setSearchOpen(false)} />;
};

const GlobalSearchDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [query, setQuery] = useState('');
  const [searchFn, setSearchFn] = useState<SearchEngineFn | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();

  // Lazily load Fuse.js + 6-domain search corpus when modal mounts, restoring focus cleanly on close
  useEffect(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    let mounted = true;
    void import('../engines/search').then((mod) => {
      if (mounted) {
        setSearchFn(() => mod.searchAllDomains);
      }
    });
    return () => {
      mounted = false;
      window.clearTimeout(focusTimer);
      restoreFocusRef.current?.focus();
    };
  }, []);

  const grouped = useMemo(
    () => (searchFn ? searchFn(query) : EMPTY_GROUPED),
    [searchFn, query],
  );
  const domainsWithHits = useMemo(
    () =>
      (Object.keys(grouped) as Array<SearchDocument['domain']>).filter(
        (d) => grouped[d].length > 0,
      ),
    [grouped],
  );

  const flatHits = useMemo(
    () => domainsWithHits.flatMap((d) => grouped[d].slice(0, 5)),
    [domainsWithHits, grouped],
  );

  const safeActiveIdx =
    flatHits.length === 0 ? -1 : Math.min(Math.max(activeIdx, 0), flatHits.length - 1);

  const handleNavigate = (route: string) => {
    onClose();
    navigate(route);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown' && flatHits.length > 0) {
        e.preventDefault();
        setActiveIdx((prev) => (prev < 0 ? 0 : (prev + 1) % flatHits.length));
        return;
      }
      if (e.key === 'ArrowUp' && flatHits.length > 0) {
        e.preventDefault();
        setActiveIdx((prev) => (prev <= 0 ? flatHits.length - 1 : prev - 1));
        return;
      }
      if (e.key === 'Enter' && safeActiveIdx >= 0 && flatHits[safeActiveIdx]) {
        e.preventDefault();
        handleNavigate(flatHits[safeActiveIdx].route);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flatHits, safeActiveIdx]);

  let runningFlatIndex = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl rounded-xl border border-[#354156] bg-[#11151C] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#232B3A]">
          <Search className="w-4 h-4 text-[#60A5FA] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Search lessons, Linux Atlas, distros, commands, hardware, or migration..."
            aria-label="Search across all 6 Linux Unlocked domains"
            className="w-full bg-transparent text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search modal"
            className="p-1.5 rounded-md text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#171C26]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {!query.trim() ? (
            <div className="space-y-4">
              <p className="text-xs font-mono text-[#6B7280]">
                Search across Discover, Linux Atlas, Distributions, Terminal, Compatibility & Migration
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3 py-1.5 text-xs font-mono rounded-md bg-[#171C26] text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#232B3A] border border-[#232B3A] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : !searchFn ? (
            <div className="py-10 text-center text-xs font-mono text-[#9CA3AF]">
              Loading local search index...
            </div>
          ) : domainsWithHits.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-[#F3F4F6]">No results found for “{query}”.</p>
              <p className="text-xs text-[#6B7280]">
                Try terms like kernel, Wayland, Fedora, NVIDIA, BitLocker, grep, or Flatpak.
              </p>
            </div>
          ) : (
            domainsWithHits.map((domain) => (
              <div key={domain} className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#6B7280] px-1">
                  <span>{domain}</span>
                  <span className="tabular-nums">{grouped[domain].length}</span>
                </div>
                <div className="divide-y divide-[#232B3A] rounded-lg border border-[#232B3A] bg-[#0A0C10] overflow-hidden">
                  {grouped[domain].slice(0, 5).map((item) => {
                    const idx = runningFlatIndex++;
                    const isFocused = idx === safeActiveIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.route)}
                        onMouseEnter={() => setActiveIdx(idx)}
                        className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 group ${
                          isFocused ? 'bg-[#171C26]' : 'hover:bg-[#171C26]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium truncate ${
                              isFocused ? 'text-[#60A5FA]' : 'text-[#F3F4F6] group-hover:text-[#60A5FA]'
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="text-xs text-[#9CA3AF] truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 ${
                            isFocused ? 'text-[#60A5FA]' : 'text-[#6B7280] group-hover:text-[#60A5FA]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#232B3A] bg-[#0D1016] flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
          <span>↑/↓ navigate · Enter open · Esc close</span>
          <span>6 indexed domains · Lazy Fuse.js</span>
        </div>
      </div>
    </div>
  );
};
