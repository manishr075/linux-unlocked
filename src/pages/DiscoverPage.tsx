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
  const completedCount = state.completedDiscoverIds.length;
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header & Overall Progress */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#232B3A]">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono text-[#6B7280]">
            Goal 01 · Discover Linux · 12 Structured Modules
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#F3F4F6]">
            Discover how Linux & operating systems actually work
          </h1>
          <p className="text-sm text-[#9CA3AF]">
            Switch between Beginner, Practical, and Technical explanation depths at any time — every
            module rewrites its body explanation and code examples to match your current level.
          </p>
        </div>

        <div className="w-full lg:w-72 rounded-xl border border-[#232B3A] bg-[#11151C] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#9CA3AF]">Course Progress</span>
            <span className="text-[#F3F4F6] tabular-nums">
              {completedCount} / {DISCOVER_MODULES.length} ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#0A0C10] overflow-hidden">
            <div
              className="h-full bg-[#3B82F6] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Layout: 12-Module Index + Active Module Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Module Index */}
        <aside className="lg:col-span-4 rounded-xl border border-[#232B3A] bg-[#11151C] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#232B3A] bg-[#0D1016] text-xs font-mono text-[#6B7280]">
            Curriculum Index (12 Modules)
          </div>
          <nav aria-label="Discover Linux modules" className="divide-y divide-[#232B3A]">
            {DISCOVER_MODULES.map((item) => {
              const active = item.id === mod.id;
              const done = state.completedDiscoverIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectModule(item.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-[#171C26]' : 'hover:bg-[#171C26]/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        active ? 'text-[#60A5FA]' : 'text-[#6B7280]'
                      }`}
                    >
                      {String(item.number).padStart(2, '0')}
                    </span>
                    <span
                      className={`text-sm truncate ${
                        active ? 'font-semibold text-[#F3F4F6]' : 'text-[#9CA3AF]'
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
                    <Circle className="w-4 h-4 text-[#354156] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Module Content */}
        <article className="lg:col-span-8 space-y-8">
          <SpotlightCard className="rounded-xl border border-[#232B3A] bg-[#11151C] p-6 sm:p-8 space-y-6">
            {/* Module Top Metadata + Depth Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#232B3A]">
              <div className="text-xs font-mono text-[#6B7280]">
                Module {String(mod.number).padStart(2, '0')} of 12 · {mod.readMinutes} min read
              </div>
              <DepthSwitcher value={depth} onChange={setPreferredDepth} />
            </div>

            <div className="space-y-3">
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#F3F4F6]">
                {mod.title}
              </h2>
              <p className="text-base text-[#9CA3AF] leading-relaxed">{mod.intro}</p>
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
              <div className="text-xs font-mono text-[#60A5FA]">
                {depth === 'beginner'
                  ? 'Beginner Explanation — Plain-Language Foundation'
                  : depth === 'practical'
                    ? 'Practical Explanation — Day-to-Day Workflows'
                    : 'Technical Explanation — Systems & Kernel Internals'}
              </div>
              <p className="text-sm font-medium text-[#F3F4F6]">{depthContent.summary}</p>
              {depthContent.paragraphs.map((p, idx) => (
                <p key={idx} className="text-sm sm:text-[15px] text-[#9CA3AF] leading-[1.7]">
                  {p}
                </p>
              ))}
            </m.div>

            {/* Depth-Specific Code Example */}
            {depthContent.codeExample && (
              <div className="rounded-lg border border-[#232B3A] bg-[#0A0C10] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#232B3A] flex items-center justify-between text-xs font-mono text-[#9CA3AF]">
                  <span>{depthContent.codeExample.title}</span>
                  <span className="text-[#6B7280]">{depthContent.codeExample.language}</span>
                </div>
                <pre className="p-4 text-xs font-mono text-[#60A5FA] overflow-x-auto leading-relaxed">
                  {depthContent.codeExample.snippet}
                </pre>
                <div className="px-4 py-2.5 border-t border-[#232B3A] bg-[#0D1016] text-xs text-[#9CA3AF]">
                  {depthContent.codeExample.caption}
                </div>
              </div>
            )}

            {/* Mental-Model Analogy */}
            <div className="rounded-lg border border-[#232B3A] bg-[#171C26] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-[#A78BFA]">
                <Lightbulb className="w-4 h-4" />
                <span>Mental Model Analogy — {mod.analogy.title}</span>
              </div>
              <p className="text-sm text-[#F3F4F6] leading-relaxed">{mod.analogy.explanation}</p>
            </div>

            {/* Architectural Visual Diagram */}
            <DiscoverDiagram type={mod.diagramType} />

            {/* Real-World Example */}
            <div className="space-y-1.5 pt-2">
              <h3 className="text-sm font-semibold text-[#F3F4F6]">
                Real-World Example: {mod.realWorldExample.title}
              </h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">{mod.realWorldExample.detail}</p>
            </div>

            {/* Key Concepts & Common Misconceptions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#232B3A]">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#F3F4F6]">Key Concepts</h3>
                <dl className="space-y-2.5 text-xs">
                  {mod.keyConcepts.map((kc) => (
                    <div key={kc.term} className="p-3 rounded-lg bg-[#0A0C10] border border-[#232B3A]">
                      <dt className="font-mono font-medium text-[#60A5FA]">{kc.term}</dt>
                      <dd className="text-[#9CA3AF] mt-1 leading-relaxed">{kc.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#F3F4F6]">Common Misconceptions</h3>
                <div className="space-y-2.5 text-xs">
                  {mod.misconceptions.map((mc) => (
                    <div key={mc.myth} className="p-3 rounded-lg bg-[#0A0C10] border border-[#232B3A] space-y-1.5">
                      <div className="text-[#F59E0B] font-medium">Myth: {mc.myth}</div>
                      <div className="text-[#9CA3AF] leading-relaxed">Reality: {mc.reality}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick AI Summary & Ask Mentor */}
            <div className="pt-4 border-t border-[#232B3A] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <QuickAiExplainButton
                topic={`${mod.title} — ${depthContent.summary}`}
                depth={depth}
                label="Instant 3-Sentence Recap"
              />
              <button
                type="button"
                onClick={() =>
                  askMentor(`I am reading Discover Module "${mod.title}" at ${depth} depth. Give me a follow-up mental check question and deeper insight.`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#354156] text-[#9CA3AF] hover:text-[#F3F4F6] hover:border-[#60A5FA] transition-colors whitespace-nowrap self-start"
              >
                <Terminal className="w-3.5 h-3.5" />
                Discuss with Mentor
              </button>
            </div>

            {/* Upstream Sources & Related Topics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#232B3A] text-xs">
              <div className="space-y-2">
                <h3 className="font-mono text-[#6B7280]">Upstream Sources</h3>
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
                          className="inline-flex items-center gap-1.5 text-[#60A5FA] hover:underline"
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
                <h3 className="font-mono text-[#6B7280]">Related Modules</h3>
                <div className="flex flex-wrap gap-2">
                  {mod.relatedIds.map((rid) => {
                    const rel = DISCOVER_MODULES.find((m) => m.id === rid);
                    if (!rel) return null;
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => selectModule(rel.id)}
                        className="px-2.5 py-1 rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#232B3A] text-[#F3F4F6] transition-colors"
                      >
                        {String(rel.number).padStart(2, '0')}. {rel.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Completion Toggle & Prev/Next Navigation */}
            <div className="pt-6 border-t border-[#232B3A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => toggleDiscoverComplete(mod.id)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  isCompleted
                    ? 'bg-[#10B981]/15 border border-[#10B981]/50 text-[#10B981]'
                    : 'bg-[#3B82F6] hover:bg-[#2563EB] text-white'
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171C26] hover:bg-[#232B3A] disabled:opacity-40 border border-[#232B3A] text-xs font-medium text-[#F3F4F6]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                {activeIndex < DISCOVER_MODULES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => selectModule(DISCOVER_MODULES[activeIndex + 1].id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171C26] hover:bg-[#232B3A] border border-[#232B3A] text-xs font-medium text-[#F3F4F6]"
                  >
                    Next Module
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <Link
                    to="/experience"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-medium text-white"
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
