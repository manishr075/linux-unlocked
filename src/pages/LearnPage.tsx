import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { m } from 'motion/react';
import { Bookmark, BookmarkCheck, ChevronRight, Clock, ExternalLink, Search } from 'lucide-react';
import { ATLAS_ARTICLES, ATLAS_CATEGORIES } from '../data/atlas';
import { SOURCE_BY_ID } from '../data/sources';
import { useAppStore } from '../store/AppStoreContext';
import { DepthSwitcher } from '../components/SharedVisuals';
import { smoothScrollToTop } from '../utils/motionPrefs';
import type { AtlasCategory } from '../types';

export const LearnPage: React.FC = () => {
  const { state, setPreferredDepth, toggleAtlasBookmark, recordAtlasView, setMentorContextHint } =
    useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<AtlasCategory | 'All' | 'Bookmarked'>('All');
  const [query, setQuery] = useState('');
  const [readProgress, setReadProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string>('');

  const activeArticleId = searchParams.get('article') ?? ATLAS_ARTICLES[0].id;
  const activeArticle =
    ATLAS_ARTICLES.find((a) => a.id === activeArticleId) ?? ATLAS_ARTICLES[0];

  useEffect(() => {
    recordAtlasView(activeArticle.id);
    setMentorContextHint(`Linux Atlas Article: ${activeArticle.title} (${activeArticle.category})`);
    return () => setMentorContextHint(null);
  }, [activeArticle.id, activeArticle.title, activeArticle.category, recordAtlasView, setMentorContextHint]);

  // Scrollspy for "On This Page" TOC
  useEffect(() => {
    const sections = activeArticle.toc
      .map((t) => document.getElementById(t.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveSectionId(visible.target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0.1 },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [activeArticle.id, activeArticle.toc, state.preferredDepth]);

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeArticle.id]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ATLAS_ARTICLES.filter((a) => {
      if (selectedCategory === 'Bookmarked') {
        if (!state.bookmarkedAtlasIds.includes(a.id)) return false;
      } else if (selectedCategory !== 'All' && a.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory, state.bookmarkedAtlasIds]);

  const isBookmarked = state.bookmarkedAtlasIds.includes(activeArticle.id);
  const depth = state.preferredDepth;
  const depthData = activeArticle.depths[depth];

  const openArticle = (id: string) => {
    setSearchParams({ article: id });
    smoothScrollToTop();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Thin top reading progress bar */}
      <div className="sticky top-14 z-30 h-0.5 bg-[#18181B] -mx-4 sm:-mx-6 lg:-mx-8">
        <div
          className="h-full bg-[#3B82F6] transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Header + Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#27272A]">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono text-[#71717A]">
            Linux Atlas · 14 Technical Categories
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#FAFAFA]">
            The Linux Knowledge Atlas
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Structured reference articles spanning kernels, filesystems, shells, networking,
            security, packaging, and open-source governance — complete with bookmarks and depth
            controls.
          </p>
        </div>

        <div className="w-full lg:w-80">
          <label htmlFor="atlas-search" className="sr-only">
            Filter Linux Atlas articles
          </label>
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#101012] border border-[#27272A] focus-within:border-[#3B82F6]">
            <Search className="w-4 h-4 text-[#71717A] shrink-0" />
            <input
              id="atlas-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter articles by topic or keyword..."
              className="w-full bg-transparent text-sm text-[#FAFAFA] placeholder-[#71717A] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Strip (All 14 Categories + Bookmarks) */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Atlas categories">
        <button
          type="button"
          aria-pressed={selectedCategory === 'All'}
          onClick={() => setSelectedCategory('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            selectedCategory === 'All'
              ? 'bg-[#3B82F6] text-white'
              : 'bg-[#101012] text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#27272A]'
          }`}
        >
          All Categories ({ATLAS_ARTICLES.length})
        </button>
        <button
          type="button"
          aria-pressed={selectedCategory === 'Bookmarked'}
          onClick={() => setSelectedCategory('Bookmarked')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            selectedCategory === 'Bookmarked'
              ? 'bg-[#FAFAFA] text-[#09090B] font-semibold'
              : 'bg-[#101012] text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#27272A]'
          }`}
        >
          Bookmarked ({state.bookmarkedAtlasIds.length})
        </button>
        {ATLAS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-[#3B82F6] text-white'
                : 'bg-[#101012] text-[#A1A1AA] hover:text-[#FAFAFA] border border-[#27272A]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 3-Column Atlas Workbench: Article List | Main Reader | TOC & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <aside className="lg:col-span-3 rounded-lg border border-[#27272A] bg-[#101012] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#27272A] bg-[#0C0C0F] text-xs font-mono text-[#71717A] flex items-center justify-between">
            <span>Articles</span>
            <span className="tabular-nums">{filteredArticles.length}</span>
          </div>
          {filteredArticles.length === 0 ? (
            <div className="p-5 text-xs text-[#A1A1AA]">
              No articles match your filter. Try clearing the search box or switching to All Categories.
            </div>
          ) : (
            <div className="divide-y divide-[#27272A] max-h-[620px] overflow-y-auto">
              {filteredArticles.map((art) => {
                const active = art.id === activeArticle.id;
                const saved = state.bookmarkedAtlasIds.includes(art.id);
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => openArticle(art.id)}
                    className={`w-full text-left p-3.5 transition-colors space-y-1 ${
                      active ? 'bg-[#18181B]' : 'hover:bg-[#18181B]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#71717A]">
                      <span>{art.category}</span>
                      {saved && <BookmarkCheck className="w-3.5 h-3.5 text-[#60A5FA]" />}
                    </div>
                    <div
                      className={`text-sm leading-snug ${
                        active ? 'font-semibold text-[#FAFAFA]' : 'text-[#A1A1AA]'
                      }`}
                    >
                      {art.title}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Center Article Reader */}
        <article className="lg:col-span-6 rounded-lg border border-[#27272A] bg-[#101012] p-6 sm:p-8 space-y-6">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-mono text-[#71717A]">
            <Link to="/" className="hover:text-[#FAFAFA]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Linux Atlas</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#60A5FA]">{activeArticle.category}</span>
          </nav>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#71717A]">
                {activeArticle.category} · {activeArticle.readMinutes} min read
              </span>
              <button
                type="button"
                onClick={() => toggleAtlasBookmark(activeArticle.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  isBookmarked
                    ? 'bg-[#3B82F6]/15 border-[#3B82F6] text-[#60A5FA]'
                    : 'bg-[#18181B] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {isBookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                {isBookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#FAFAFA]">
              {activeArticle.title}
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">{activeArticle.summary}</p>
          </div>

          <div className="pb-5 border-b border-[#27272A] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono text-[#71717A]">Explanation Depth</span>
            <DepthSwitcher value={depth} onChange={setPreferredDepth} />
          </div>

          {/* Article Sections */}
          <m.div
            key={`${activeArticle.id}-${depth}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {depthData.sections.map((sec) => (
              <section key={sec.id} id={sec.id} className="space-y-3 scroll-mt-24">
                <h3 className="text-lg font-semibold text-[#FAFAFA]">{sec.heading}</h3>
                {sec.body.map((para, i) => (
                  <p key={i} className="text-sm sm:text-[15px] text-[#A1A1AA] leading-[1.7]">
                    {para}
                  </p>
                ))}
                {sec.code && (
                  <pre className="rounded-lg bg-[#09090B] border border-[#27272A] p-4 text-xs font-mono text-[#60A5FA] overflow-x-auto leading-relaxed">
                    {sec.code}
                  </pre>
                )}
              </section>
            ))}
          </m.div>

          {/* Key Takeaways */}
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-5 space-y-2.5">
            <h3 className="text-xs font-mono text-[#60A5FA]">Key Takeaways</h3>
            <ul className="space-y-1.5 text-sm text-[#FAFAFA]">
              {activeArticle.keyTakeaways.map((kt) => (
                <li key={kt} className="flex items-start gap-2">
                  <span className="text-[#3B82F6] font-mono">·</span>
                  <span>{kt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Upstream Sources */}
          <div className="pt-4 border-t border-[#27272A] space-y-2 text-xs">
            <h3 className="font-mono text-[#71717A]">Upstream Reference Links</h3>
            <div className="flex flex-wrap gap-3">
              {activeArticle.sourceIds.map((sid) => {
                const src = SOURCE_BY_ID[sid];
                if (!src) return null;
                return (
                  <a
                    key={sid}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
                  >
                    {src.name} <ExternalLink className="w-3 h-3" />
                  </a>
                );
              })}
            </div>
          </div>
        </article>

        {/* Right Column: Table of Contents, Related, Recently Viewed */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-4 space-y-3">
            <h3 className="text-xs font-mono text-[#71717A]">On This Page</h3>
            <ul className="space-y-2 text-xs">
              {activeArticle.toc.map((entry) => {
                const isTocActive = activeSectionId === entry.id;
                return (
                  <li key={entry.id}>
                    <a
                      href={`#${entry.id}`}
                      className={`block pl-2.5 border-l-2 transition-colors ${
                        isTocActive
                          ? 'border-[#3B82F6] text-[#60A5FA] font-medium'
                          : 'border-transparent text-[#A1A1AA] hover:text-[#60A5FA]'
                      }`}
                    >
                      {entry.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-4 space-y-3">
            <h3 className="text-xs font-mono text-[#71717A]">Related Articles</h3>
            <div className="space-y-2">
              {activeArticle.relatedIds.map((rid) => {
                const rel = ATLAS_ARTICLES.find((a) => a.id === rid);
                if (!rel) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => openArticle(rel.id)}
                    className="w-full text-left text-xs text-[#60A5FA] hover:underline"
                  >
                    {rel.title}
                  </button>
                );
              })}
            </div>
          </div>

          {state.recentAtlasIds.length > 0 && (
            <div className="rounded-lg border border-[#27272A] bg-[#101012] p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-mono text-[#71717A]">
                <Clock className="w-3.5 h-3.5" />
                <span>Recently Viewed</span>
              </div>
              <div className="space-y-2">
                {state.recentAtlasIds.map((rid) => {
                  const rec = ATLAS_ARTICLES.find((a) => a.id === rid);
                  if (!rec) return null;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => openArticle(rec.id)}
                      className="w-full text-left text-xs text-[#A1A1AA] hover:text-[#FAFAFA] truncate"
                    >
                      {rec.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
