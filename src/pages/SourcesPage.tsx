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
      <header className="space-y-4 border-b border-[#232B3A] pb-8">
        <p className="text-xs font-mono uppercase tracking-wider text-[#60A5FA]">
          Central Source Registry · {SOURCES.length} Primary References
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3F4F6]">
          Primary Upstream Documentation & Verification Sources
        </h1>
        <p className="text-sm sm:text-base text-[#9CA3AF] max-w-3xl leading-relaxed">
          Every technical concept, hardware compatibility status, and distribution lifecycle note across
          Linux Unlocked cites primary upstream manuals, standards organizations, and open hardware databases.
        </p>
      </header>

      {/* Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sources by project, publisher, or topic..."
              aria-label="Search source registry"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-[#11151C] border border-[#232B3A] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <span className="text-xs font-mono text-[#9CA3AF]">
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
                : 'bg-[#11151C] border-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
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
                    : 'bg-[#11151C] border-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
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
        <div className="rounded-xl border border-[#232B3A] bg-[#11151C] p-8 text-center space-y-3">
          <p className="text-sm text-[#9CA3AF]">No sources match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedDomain('All');
              setQuery('');
            }}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#171C26] border border-[#354156] text-[#F3F4F6]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#232B3A] bg-[#11151C] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#232B3A] bg-[#0A0C10] text-[11px] font-mono uppercase text-[#6B7280]">
                <th className="p-4 w-64">Source & Publisher</th>
                <th className="p-4 w-44">Domain</th>
                <th className="p-4">Verification Scope</th>
                <th className="p-4 w-36 text-right">Official URL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232B3A] text-xs sm:text-sm">
              {filteredSources.map((src) => (
                <tr key={src.id} className="hover:bg-[#171C26]/50 transition-colors align-top">
                  <td className="p-4">
                    <div className="font-semibold text-[#F3F4F6] flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                      <span>{src.name}</span>
                    </div>
                    <div className="text-xs font-mono text-[#6B7280] mt-1 pl-6">
                      {src.publisher}
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs text-[#A78BFA] whitespace-nowrap">
                    {src.domain}
                  </td>
                  <td className="p-4 text-xs text-[#9CA3AF] leading-relaxed">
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
