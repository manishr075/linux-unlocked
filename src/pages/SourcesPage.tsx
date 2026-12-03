import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { SOURCES } from '../data/sources';
import type { SourceReference } from '../types';

const DOMAINS: SourceReference['domain'][] = [
  'Kernel & Core',
  'Distributions',
  'Desktop & Packaging',
  'Hardware & Firmware',
  'Gaming & Compatibility',
  'Ecosystem & Standards',
];

export const SourcesPage: React.FC = () => {
  const [selectedDomain, setSelectedDomain] = useState<SourceReference['domain'] | 'All'>('All');
  const [query, setQuery] = useState('');

  const filteredSources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SOURCES.filter((src) => {
      if (selectedDomain !== 'All' && src.domain !== selectedDomain) return false;
      if (!q) return true;
      return (
        src.name.toLowerCase().includes(q) ||
        src.publisher.toLowerCase().includes(q) ||
        src.domain.toLowerCase().includes(q) ||
        src.scope.toLowerCase().includes(q)
      );
    });
  }, [selectedDomain, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Header */}
      <header className="space-y-4 border-b border-[#27272A] pb-8">
        <p className="text-xs font-mono uppercase tracking-wider text-[#60A5FA]">
          Central Source Registry · {SOURCES.length} Primary References
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAFAFA]">
          Primary Upstream Documentation & Verification Sources
        </h1>
        <p className="text-sm sm:text-base text-[#A1A1AA] max-w-3xl leading-relaxed">
          Every technical concept, hardware compatibility status, and distribution lifecycle note across
          Linux Unlocked cites primary upstream manuals, standards organizations, and open hardware databases.
        </p>
      </header>

      {/* Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-md">
            <Search className="w-4 h-4 text-[#8F8F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sources by project, publisher, or topic..."
              aria-label="Search source registry"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-[#101012] border border-[#27272A] text-[#FAFAFA] placeholder-[#8F8F99] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <span className="text-xs font-mono text-[#A1A1AA]">
            {filteredSources.length} of {SOURCES.length} sources displayed
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter sources by domain">
          <button
            type="button"
            aria-pressed={selectedDomain === 'All'}
            onClick={() => setSelectedDomain('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              selectedDomain === 'All'
                ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
          >
            All Domains
          </button>
          {DOMAINS.map((domain) => {
            const active = selectedDomain === domain;
            return (
              <button
                key={domain}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDomain(domain)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  active
                    ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                    : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {domain}
              </button>
            );
          })}
        </div>
      </section>

      {/* Sources Table / Cards */}
      {filteredSources.length === 0 ? (
        <div className="rounded-lg border border-[#27272A] bg-[#101012] p-8 text-center space-y-3">
          <p className="text-sm text-[#A1A1AA]">No sources match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedDomain('All');
              setQuery('');
            }}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#18181B] border border-[#3F3F46] text-[#FAFAFA]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-[#27272A] bg-[#101012] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#27272A] bg-[#09090B] text-[11px] font-mono uppercase text-[#8F8F99]">
                <th className="p-4 w-64">Source & Publisher</th>
                <th className="p-4 w-44">Domain</th>
                <th className="p-4">Verification Scope</th>
                <th className="p-4 w-36 text-right">Official URL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] text-xs sm:text-sm">
              {filteredSources.map((src) => (
                <tr key={src.id} className="hover:bg-[#18181B]/50 transition-colors align-top">
                  <td className="p-4">
                    <div className="font-semibold text-[#FAFAFA] flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                      <span>{src.name}</span>
                    </div>
                    <div className="text-xs font-mono text-[#8F8F99] mt-1 pl-6">
                      {src.publisher}
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-[#A78BFA] whitespace-nowrap">
                    {src.domain}
                  </td>
                  <td className="p-4 text-xs text-[#A1A1AA] leading-relaxed">
                    {src.scope}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:underline"
                    >
                      Visit Source
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
