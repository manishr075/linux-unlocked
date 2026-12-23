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
      const article = document.getElementById('atlas-reader');
      if (!article) return;
      const rect = article.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight + 96;
      if (scrollable <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, Math.round(((96 - rect.top) / scrollable) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeArticle.id, state.preferredDepth]);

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
    <div className="site-width reader-page">
      {/* Thin top reading progress bar */}
      <div className="fixed top-[64px] min-[991px]:top-[72px] inset-x-0 z-40 h-0.5 bg-transparent">
        <div
          className="h-full bg-kernel transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Header + Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-subtle">
        <div className="page-intro">
          <img src={import.meta.env.BASE_URL + 'book.webp'} alt="" />
          <div>
            <h1>Linux Atlas</h1>
            <p>Browse {ATLAS_CATEGORIES.length} topics, save articles and return to recent reads.</p>
          </div>
        </div>

        <div className="w-full lg:w-80">
          <label htmlFor="atlas-search" className="sr-only">
            Filter Linux Atlas articles
          </label>
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface border border-subtle focus-within:border-kernel">
            <Search className="w-4 h-4 text-muted shrink-0" />
            <input
              id="atlas-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter articles by topic or keyword..."
              className="w-full min-w-0 bg-transparent text-sm text-[#FAFAFA] placeholder-muted focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Strip (All 14 Categories + Bookmarks) */}
      <label className="lg:hidden block text-sm text-slate-300">
        Category
        <select className="w-full mt-2 rounded-xl border border-subtle p-3 bg-surface text-base"
          value={selectedCategory} onChange={e => setSelectedCategory(e.target.value as typeof selectedCategory)}>
          <option value="All">All categories</option>
          <option value="Bookmarked">Bookmarked ({state.bookmarkedAtlasIds.length})</option>
          {ATLAS_CATEGORIES.map(cat => <option key={cat}>{cat}</option>)}
        </select>
      </label>
      <div className="hidden lg:flex flex-wrap gap-1.5" role="group" aria-label="Atlas categories">
        <button
          type="button"
          aria-pressed={selectedCategory === 'All'}
          onClick={() => setSelectedCategory('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            selectedCategory === 'All'
              ? 'bg-kernel text-white'
              : 'bg-surface text-userspace hover:text-[#FAFAFA] border border-subtle'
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
              ? 'bg-[#FAFAFA] text-canvas font-semibold'
              : 'bg-surface text-userspace hover:text-[#FAFAFA] border border-subtle'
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
                ? 'bg-kernel text-white'
                : 'bg-surface text-userspace hover:text-[#FAFAFA] border border-subtle'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 3-Column Atlas Workbench: Article List | Main Reader | TOC & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:hidden">
          <label className="block text-sm text-slate-300">
            Articles ({filteredArticles.length})
            <select className="w-full mt-2 rounded-xl border border-subtle p-3 bg-surface text-base"
              disabled={!filteredArticles.length} value={filteredArticles.some(a => a.id === activeArticle.id) ? activeArticle.id : ''}
              onChange={e => openArticle(e.target.value)}>
              <option value="" disabled>{filteredArticles.length ? 'Choose an article' : 'No matches. Clear the filters.'}</option>
              {filteredArticles.map(article => <option key={article.id} value={article.id}>{article.title}</option>)}
            </select>
          </label>
        </div>
        <aside className="hidden lg:block lg:sticky lg:top-24 lg:col-span-3 rounded-lg border border-subtle bg-surface overflow-hidden">
          <div className="px-4 py-3 border-b border-subtle bg-[#0C0C0F] text-xs font-mono text-muted flex items-center justify-between">
            <span>Articles</span>
            <span className="tabular-nums">{filteredArticles.length}</span>
          </div>
          {filteredArticles.length === 0 ? (
            <div className="p-5 text-xs text-userspace">
              No articles match your filter. Try clearing the search box or switching to All Categories.
            </div>
          ) : (
            <div className="divide-y divide-subtle max-h-[calc(100dvh-10rem)] overflow-y-auto">
              {filteredArticles.map((art) => {
                const active = art.id === activeArticle.id;
                const saved = state.bookmarkedAtlasIds.includes(art.id);
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => openArticle(art.id)}
                    className={`w-full text-left p-3.5 transition-colors space-y-1 ${
                      active ? 'bg-elevated' : 'hover:bg-elevated/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted">
                      <span>{art.category}</span>
                      {saved && <BookmarkCheck className="w-3.5 h-3.5 text-kernel-light" />}
                    </div>
                    <div
                      className={`text-sm leading-snug ${
                        active ? 'font-semibold text-[#FAFAFA]' : 'text-userspace'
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
        <article id="atlas-reader" className="lg:col-span-6 min-w-0 rounded-lg border border-subtle bg-surface p-4 sm:p-6 space-y-6">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-mono text-muted">
            <Link to="/" className="hover:text-[#FAFAFA]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Linux Atlas</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-kernel-light">{activeArticle.category}</span>
          </nav>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-muted">
                {activeArticle.category} · {activeArticle.readMinutes} min read
              </span>
              <button
                type="button"
                aria-pressed={isBookmarked}
                onClick={() => toggleAtlasBookmark(activeArticle.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  isBookmarked
                    ? 'bg-kernel/15 border-kernel text-kernel-light'
                    : 'bg-elevated border-subtle text-userspace hover:text-[#FAFAFA]'
                }`}
              >
                {isBookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                {isBookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#FAFAFA]">
              {activeArticle.title}
            </h2>
            <p className="text-sm text-userspace leading-relaxed">{activeArticle.summary}</p>
          </div>

          <div className="pb-5 border-b border-subtle flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono text-muted">Explanation Depth</span>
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
              <section key={sec.id} id={sec.id} className="space-y-3">
                <h3 className="text-lg font-semibold text-[#FAFAFA]">{sec.heading}</h3>
                {sec.body.map((para, i) => (
                  <p key={i} className="text-sm sm:text-base text-userspace leading-[1.7]">
                    {para}
                  </p>
                ))}
                {sec.code && (
                  <pre className="rounded-lg bg-canvas border border-subtle p-4 text-xs font-mono text-kernel-light overflow-x-auto leading-relaxed">
                    {sec.code}
                  </pre>
                )}
              </section>
            ))}
          </m.div>

          {/* Key Takeaways */}
          <div className="rounded-lg bg-canvas border border-subtle p-5 space-y-2.5">
            <h3 className="text-xs font-mono text-kernel-light">Key Takeaways</h3>
            <ul className="space-y-1.5 text-sm text-[#FAFAFA]">
              {activeArticle.keyTakeaways.map((kt) => (
                <li key={kt} className="flex items-start gap-2">
                  <span className="text-kernel font-mono">·</span>
                  <span>{kt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Upstream Sources */}
          <div className="pt-4 border-t border-subtle space-y-2 text-xs">
            <h3 className="font-mono text-muted">Upstream Reference Links</h3>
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
                    className="inline-flex items-center gap-1 text-kernel-light hover:underline"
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
          <div className="rounded-lg border border-subtle bg-surface p-4 space-y-3">
            <h3 className="text-xs font-mono text-muted">On This Page</h3>
            <ul className="space-y-2 text-xs">
              {activeArticle.toc.map((entry) => {
                const isTocActive = activeSectionId === entry.id;
                return (
                  <li key={entry.id}>
                    <a
                      href={`#${entry.id}`}
                      className={`block pl-2.5 border-l-2 transition-colors ${
                        isTocActive
                          ? 'border-kernel text-kernel-light font-medium'
                          : 'border-transparent text-userspace hover:text-kernel-light'
                      }`}
                    >
                      {entry.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-lg border border-subtle bg-surface p-4 space-y-3">
            <h3 className="text-xs font-mono text-muted">Related Articles</h3>
            <div className="space-y-2">
              {activeArticle.relatedIds.map((rid) => {
                const rel = ATLAS_ARTICLES.find((a) => a.id === rid);
                if (!rel) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => openArticle(rel.id)}
                    className="w-full text-left text-xs text-kernel-light hover:underline"
                  >
                    {rel.title}
                  </button>
                );
              })}
            </div>
          </div>

          {state.recentAtlasIds.length > 0 && (
            <div className="rounded-lg border border-subtle bg-surface p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-mono text-muted">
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
                      className="w-full text-left text-xs text-userspace hover:text-[#FAFAFA] truncate"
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
