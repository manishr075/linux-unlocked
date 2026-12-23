import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal';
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
  const [activeIdx, setActiveIdx] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Lazily load Fuse.js + 6-domain search corpus when modal mounts, restoring focus cleanly on close
  useEffect(() => {
    let mounted = true;
    void import('../engines/search').then((mod) => {
      if (mounted) {
        setSearchFn(() => mod.searchAllDomains);
      }
    });
    return () => {
      mounted = false;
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

  const safeActiveIdx = Math.min(activeIdx, flatHits.length - 1);

  const handleNavigate = (route: string) => {
    onClose();
    navigate(route);
  };

  useEffect(() => {
    resultsRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({
      block: 'nearest', behavior: 'instant',
    });
  }, [safeActiveIdx, query, searchFn]);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!flatHits.length || e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIdx((safeActiveIdx + delta + flatHits.length) % flatHits.length);
    } else if (e.key === 'Enter' && safeActiveIdx >= 0) {
      e.preventDefault();
      handleNavigate(flatHits[safeActiveIdx].route);
    }
  }

  let runningFlatIndex = 0;

  return (
    <Modal label="Global Search" initialFocus={inputRef} onClose={onClose}
      className="search-dialog flex flex-col rounded-2xl border border-[#373d55] bg-[#101421] shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#27272A]">
          <Search className="w-4 h-4 text-[#60A5FA] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={flatHits.length > 0}
            aria-controls="search-results"
            aria-activedescendant={safeActiveIdx >= 0 ? 'search-hit-' + safeActiveIdx : undefined}
            onKeyDown={onKeyDown}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Search lessons, commands, distros…"
            aria-label="Search across all 6 Linux Unlocked domains"
            className="min-w-0 w-full bg-transparent text-base text-[#FAFAFA] placeholder-[#8F8F99] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search modal"
            className="p-1.5 rounded-md text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={resultsRef} id="search-results" role={flatHits.length ? 'listbox' : undefined}
          aria-label={flatHits.length ? 'Search results' : undefined} className="max-h-[62dvh] overflow-y-auto p-4 space-y-5">
          {!query.trim() ? (
            <div className="space-y-4">
              <p className="text-xs font-mono text-[#8F8F99]">
                Try a topic
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => { setQuery(term); setActiveIdx(0); inputRef.current?.focus(); }}
                    className="px-3 py-1.5 text-xs font-mono rounded-md bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#27272A] border border-[#27272A] transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : !searchFn ? (
            <div className="py-10 text-center text-xs font-mono text-[#A1A1AA]">
              Loading local search index...
            </div>
          ) : domainsWithHits.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-[#FAFAFA]">No results found for “{query}”.</p>
              <p className="text-xs text-[#8F8F99]">
                Try terms like kernel, Wayland, Fedora, NVIDIA, BitLocker, grep, or Flatpak.
              </p>
            </div>
          ) : (
            domainsWithHits.map((domain) => (
              <div key={domain} className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#8F8F99] px-1">
                  <span>{domain}</span>
                  <span className="tabular-nums">{grouped[domain].length}</span>
                </div>
                <div className="divide-y divide-[#27272A] rounded-lg border border-[#27272A] bg-[#09090B] overflow-hidden">
                  {grouped[domain].slice(0, 5).map((item) => {
                    const idx = runningFlatIndex++;
                    const isFocused = idx === safeActiveIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isFocused}
                        id={'search-hit-' + idx}
                        tabIndex={-1}
                        onClick={() => handleNavigate(item.route)}
                        onMouseMove={() => { if (idx !== activeIdx) setActiveIdx(idx); }}
                        className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 group ${
                          isFocused ? 'bg-[#282649]' : 'hover:bg-[#18181B]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium truncate ${
                              isFocused ? 'text-[#60A5FA]' : 'text-[#FAFAFA] group-hover:text-[#60A5FA]'
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="text-xs text-[#A1A1AA] truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 ${
                            isFocused ? 'text-[#60A5FA]' : 'text-[#8F8F99] group-hover:text-[#60A5FA]'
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

        <div className="px-4 py-2.5 border-t border-[#27272A] bg-[#0C0C0F] hidden sm:flex items-center justify-between text-[11px] font-mono text-[#8F8F99]">
          <span>↑/↓ navigate · Enter open · Esc close</span>
          <span>{flatHits.length ? flatHits.length + ' results' : ''}</span>
        </div>
    </Modal>
  );
};
