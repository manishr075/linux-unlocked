import React, { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  Lightbulb,
  Terminal,
} from 'lucide-react';
import { DISCOVER_MODULES } from '../data/discover';
import { SOURCE_BY_ID } from '../data/sources';
import { useAppStore } from '../store/AppStoreContext';
import {
  DepthSwitcher,
  DiscoverDiagram,
  QuickAiExplainButton,
} from '../components/SharedVisuals';
import { smoothScrollToTop } from '../utils/motionPrefs';
import { SpotlightCard } from '../components/MotionPrimitives';
import { LessonCheck } from '../components/LessonCheck';

export const DiscoverPage: React.FC = () => {
  const { state, setPreferredDepth, toggleDiscoverComplete, askMentor, setMentorContextHint } =
    useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeModuleId = searchParams.get('module') ?? DISCOVER_MODULES[0].id;
  const activeIndex = useMemo(() => {
    const idx = DISCOVER_MODULES.findIndex((mItem) => mItem.id === activeModuleId);
    return idx >= 0 ? idx : 0;
  }, [activeModuleId]);

  const mod = DISCOVER_MODULES[activeIndex];
  const depth = state.preferredDepth;
  const depthContent = mod.depths[depth];
  const isCompleted = state.completedDiscoverIds.includes(mod.id);
  const completedCount = DISCOVER_MODULES.filter(item => state.completedDiscoverIds.includes(item.id)).length;
  const progressPercent = Math.round((completedCount / DISCOVER_MODULES.length) * 100);

  useEffect(() => {
    setMentorContextHint(`Discover Module ${mod.number}: ${mod.title} (Depth: ${depth})`);
    return () => setMentorContextHint(null);
  }, [mod.number, mod.title, depth, setMentorContextHint]);

  const selectModule = (id: string) => {
    setSearchParams({ module: id });
    smoothScrollToTop();
  };

  return (
    <div className="site-width work-page reader-page">
      {/* Page Header & Overall Progress */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="page-intro">
          <div>
            <div className="reader-tag">01 / Lessons</div>
            <h1>Linux basics</h1>
            <p>Switch between three levels of detail and test each idea with a real scenario.</p>
          </div>
        </div>

        <div className="w-full lg:w-72 rounded-lg border border-subtle bg-surface p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-userspace">Lessons complete</span>
            <span className="text-paper tabular-nums">
              {completedCount} / {DISCOVER_MODULES.length} ({progressPercent}%)
            </span>
          </div>
          <div role="progressbar" aria-label="Lessons complete" aria-valuenow={progressPercent}
            className="h-2 rounded-full bg-canvas overflow-hidden">
            <div
              className="h-full bg-kernel transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {completedCount === DISCOVER_MODULES.length && (
            <Link className="inline-link" to="/terminal">All done! Try a terminal challenge <ArrowRight size={16} /></Link>
          )}
        </div>
      </div>

      {/* Main Layout: 12-Module Index + Active Module Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-start">
        {/* Sidebar Module Index */}
        <label className="lg:hidden block text-sm font-medium text-slate-300">
          Jump to a lesson
          <select value={mod.id} onChange={e => selectModule(e.target.value)}
            className="mt-2 w-full rounded-xl border border-subtle bg-surface px-3 py-3 text-base text-white">
            {DISCOVER_MODULES.map(item => (
              <option key={item.id} value={item.id}>
                {item.number}. {item.title}{state.completedDiscoverIds.includes(item.id) ? ' ✓' : ''}
              </option>
            ))}
          </select>
        </label>
        <aside className="hidden lg:block lg:sticky lg:top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto lg:col-span-4 rounded-xl border border-subtle bg-surface">
          <div className="px-4 py-3 border-b border-subtle bg-canvas text-xs font-mono text-muted">
            Lessons ({DISCOVER_MODULES.length})
          </div>
          <nav aria-label="Discover Linux modules" className="divide-y divide-subtle">
            {DISCOVER_MODULES.map((item) => {
              const active = item.id === mod.id;
              const done = state.completedDiscoverIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectModule(item.id)}
                  aria-current={active ? 'step' : undefined}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-kernel/10' : 'hover:bg-elevated/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        active ? 'text-kernel-light' : 'text-muted'
                      }`}
                    >
                      {String(item.number).padStart(2, '0')}
                    </span>
                    <span
                      className={`text-sm truncate ${
                        active ? 'font-semibold text-paper' : 'text-userspace'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  {done ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[#10B981] shrink-0"
                      aria-label="Completed"
                    />
                  ) : (
                    <Circle className="w-4 h-4 text-active shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Module Content */}
        <article className="lg:col-span-8 min-w-0 space-y-8">
          <SpotlightCard className="rounded-lg border border-subtle bg-surface p-4 sm:p-8 space-y-6">
            {/* Module Top Metadata + Depth Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-subtle">
              <div className="text-xs font-mono text-muted">
                Lesson {mod.number} of {DISCOVER_MODULES.length} · {mod.readMinutes} min read
              </div>
              <DepthSwitcher value={depth} onChange={setPreferredDepth} />
            </div>

            <div className="space-y-3">
              <h2 aria-live="polite" className="font-display font-bold text-2xl sm:text-3xl text-paper">
                {mod.title}
              </h2>
              <p className="text-base text-userspace leading-relaxed">{mod.intro}</p>
            </div>

            {/* Depth-Specific Explanation Body */}
            <m.div
              key={`${mod.id}-${depth}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
              className="space-y-4 pt-2"
              data-testid="discover-depth-body"
              data-depth={depth}
            >
              <div className="text-xs font-mono text-kernel-light">
                {depth === 'beginner'
                  ? 'The basics'
                  : depth === 'practical'
                    ? 'In practice'
                    : 'Under the hood'}
              </div>
              <p className="text-sm font-medium text-paper">{depthContent.summary}</p>
              {depthContent.paragraphs.map((p, idx) => (
                <p key={idx} className="text-sm sm:text-base text-userspace leading-[1.7]">
                  {p}
                </p>
              ))}
            </m.div>

            {/* Depth-Specific Code Example */}
            {depthContent.codeExample && (
              <div className="rounded-lg border border-subtle bg-canvas overflow-hidden">
                <div className="px-4 py-2.5 border-b border-subtle flex items-center justify-between text-xs font-mono text-userspace">
                  <span>{depthContent.codeExample.title}</span>
                  <span className="text-muted">{depthContent.codeExample.language}</span>
                </div>
                <pre className="p-4 text-xs font-mono text-kernel-light overflow-x-auto leading-relaxed">
                  {depthContent.codeExample.snippet}
                </pre>
                <div className="px-4 py-2.5 border-t border-subtle bg-canvas text-xs text-userspace">
                  {depthContent.codeExample.caption}
                </div>
              </div>
            )}

            <LessonCheck key={mod.id} moduleId={mod.id} />

            {/* Mental-Model Analogy */}
            <div className="rounded-lg border border-subtle bg-elevated p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-[#A78BFA]">
                <Lightbulb className="w-4 h-4" />
                <span>{mod.analogy.title}</span>
              </div>
              <p className="text-sm text-paper leading-relaxed">{mod.analogy.explanation}</p>
            </div>

            {/* Architectural Visual Diagram */}
            <DiscoverDiagram type={mod.diagramType} />

            {/* Real-World Example */}
            <div className="space-y-1.5 pt-2">
              <h3 className="text-sm font-semibold text-paper">
                Real-World Example: {mod.realWorldExample.title}
              </h3>
              <p className="text-sm text-userspace leading-relaxed">{mod.realWorldExample.detail}</p>
            </div>

            {/* Key Concepts & Common Misconceptions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-subtle">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-paper">Key Concepts</h3>
                <dl className="space-y-2.5 text-xs">
                  {mod.keyConcepts.map((kc) => (
                    <div key={kc.term} className="p-3 rounded-lg bg-canvas border border-subtle">
                      <dt className="font-mono font-medium text-kernel-light">{kc.term}</dt>
                      <dd className="text-userspace mt-1 leading-relaxed">{kc.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-paper">Common Misconceptions</h3>
                <div className="space-y-2.5 text-xs">
                  {mod.misconceptions.map((mc) => (
                    <div key={mc.myth} className="p-3 rounded-lg bg-canvas border border-subtle space-y-1.5">
                      <div className="text-[#F59E0B] font-medium">Myth: {mc.myth}</div>
                      <div className="text-userspace leading-relaxed">Reality: {mc.reality}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick AI Summary & Ask Mentor */}
            <div className="pt-4 border-t border-subtle flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <QuickAiExplainButton
                topic={`${mod.title} — ${depthContent.summary}`}
                depth={depth}
                label="Summarise this lesson"
              />
              <button
                type="button"
                onClick={() =>
                  askMentor(`I am reading Discover Module "${mod.title}" at ${depth} depth. Give me a follow-up mental check question and deeper insight.`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-active text-userspace hover:text-paper hover:border-kernel-light transition-colors whitespace-nowrap self-start"
              >
                <Terminal className="w-3.5 h-3.5" />
                Discuss with Mentor
              </button>
            </div>

            {/* Upstream Sources & Related Topics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-subtle text-xs">
              <div className="space-y-2">
                <h3 className="font-mono text-muted">Upstream Sources</h3>
                <ul className="space-y-1.5">
                  {mod.sourceIds.map((sid) => {
                    const src = SOURCE_BY_ID[sid];
                    if (!src) return null;
                    return (
                      <li key={sid}>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-kernel-light hover:underline"
                        >
                          <span>{src.name}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-mono text-muted">Related Modules</h3>
                <div className="flex flex-wrap gap-2">
                  {mod.relatedIds.map((rid) => {
                    const rel = DISCOVER_MODULES.find((m) => m.id === rid);
                    if (!rel) return null;
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => selectModule(rel.id)}
                        className="px-2.5 py-1 rounded-md bg-elevated hover:bg-subtle border border-subtle text-paper transition-colors"
                      >
                        {String(rel.number).padStart(2, '0')}. {rel.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Completion Toggle & Prev/Next Navigation */}
            <div className="pt-6 border-t border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                aria-pressed={isCompleted}
                onClick={() => toggleDiscoverComplete(mod.id)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  isCompleted
                    ? 'bg-[#10B981]/15 border border-[#10B981]/50 text-[#10B981]'
                    : 'bg-kernel hover:bg-[#d3ff8f] text-ink'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isCompleted ? 'Completed — Mark Incomplete' : 'Mark Module Complete'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => selectModule(DISCOVER_MODULES[activeIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg bg-elevated hover:bg-subtle disabled:opacity-40 border border-subtle text-xs font-medium text-paper"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                {activeIndex < DISCOVER_MODULES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => selectModule(DISCOVER_MODULES[activeIndex + 1].id)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg bg-elevated hover:bg-subtle border border-subtle text-xs font-medium text-paper"
                  >
                    Next lesson
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <Link
                    to="/experience"
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg bg-kernel hover:bg-[#d3ff8f] text-xs font-medium text-ink"
                  >
                    Next: Experience Desktop
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </SpotlightCard>
        </article>
      </div>
    </div>
  );
};
