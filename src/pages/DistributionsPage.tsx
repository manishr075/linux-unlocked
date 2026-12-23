import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  GitCompare,
  RotateCcw,
  Search,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import {
  DISTRIBUTIONS,
  DISTRO_QUIZ_QUESTIONS,
  scoreDistributions,
} from '../data/distributions';
import type { DistroTag } from '../types';
import { useAppStore } from '../store/AppStoreContext';
import { DistroEmblem, QuickAiExplainButton } from '../components/SharedVisuals';
import { SpotlightCard } from '../components/MotionPrimitives';

const ALL_TAGS: DistroTag[] = [
  'Beginner',
  'Developer',
  'Gaming',
  'Older Hardware',
  'General Desktop',
  'Customisation',
  'Stability',
];

export const DistributionsPage: React.FC = () => {
  const {
    state,
    setQuizAnswer,
    resetQuizAnswers,
    toggleCompareDistro,
    updateMigration,
    askMentor,
    setMentorContextHint,
  } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<DistroTag[]>([]);
  const [migrationSavedId, setMigrationSavedId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [showManualLink, setShowManualLink] = useState(false);

  const navigate = useNavigate();
  const inspect = (id: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('inspect', id);
    navigate({ search: params.toString(), hash: '#details' });
  };

  const inspectIdParam = searchParams.get('inspect');
  const sharedCompareParam = searchParams.get('compare');
  const activeInspectDistro = useMemo(() => {
    return (
      DISTRIBUTIONS.find((d) => d.id === inspectIdParam) ??
      DISTRIBUTIONS[0]
    );
  }, [inspectIdParam]);

  const effectiveCompareIds = useMemo(() => {
    if (sharedCompareParam !== null) {
      const parsed = sharedCompareParam
        .split(',')
        .map((id) => id.trim())
        .filter((id) => DISTRIBUTIONS.some((d) => d.id === id))
        .slice(0, 4);
      return [...new Set(parsed)];
    }
    return state.compareDistroIds;
  }, [sharedCompareParam, state.compareDistroIds]);

  const handleToggleCompare = (distroId: string) => {
    setShowManualLink(false);
    setShareCopied(false);
    if (sharedCompareParam !== null) {
      const nextParams = new URLSearchParams(searchParams);
      const updated = effectiveCompareIds.includes(distroId)
        ? effectiveCompareIds.filter(id => id !== distroId)
        : [...effectiveCompareIds, distroId].slice(-4);
      nextParams.set('compare', updated.join(','));
      setSearchParams(nextParams, { replace: true });
      return;
    }
    toggleCompareDistro(distroId);
  };

  const compareList = effectiveCompareIds.join(',');
  const base = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL.slice(0, -1)
      : import.meta.env.BASE_URL;
  const comparisonUrl = `${window.location.origin}${base}/distributions?inspect=${encodeURIComponent(activeInspectDistro.id)}&compare=${encodeURIComponent(compareList)}#compare`;
  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(comparisonUrl);
      setShowManualLink(false);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    } catch {
      setShowManualLink(true);
    }
  };

  useEffect(() => {
    setMentorContextHint(`Inspecting Distribution: ${activeInspectDistro.name}`);
    return () => setMentorContextHint(null);
  }, [activeInspectDistro.name, setMentorContextHint]);

  const toggleTag = (tag: DistroTag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const filteredDistros = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DISTRIBUTIONS.filter((distro) => {
      const matchesTags =
        selectedTags.length === 0 ||
        selectedTags.every((tag) => distro.tags.includes(tag));
      if (!matchesTags) return false;
      if (!q) return true;
      return (
        distro.name.toLowerCase().includes(q) ||
        distro.tagline.toLowerCase().includes(q) ||
        distro.lineage.toLowerCase().includes(q) ||
        distro.packageManager.toLowerCase().includes(q) ||
        distro.audience.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedTags]);

  const comparedDistros = useMemo(
    () =>
      effectiveCompareIds
        .map((id) => DISTRIBUTIONS.find((d) => d.id === id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [effectiveCompareIds],
  );

  const answeredCount = Object.keys(state.quizAnswers).length;
  const rankedMatches = useMemo(
    () => scoreDistributions(state.quizAnswers),
    [state.quizAnswers],
  );

  const handleSelectForMigration = (distroId: string) => {
    updateMigration({ targetDistroId: distroId });
    setMigrationSavedId(distroId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-14">
      {/* Page Header */}
      <header className="space-y-4 border-b border-subtle pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="page-intro">
            <img src={import.meta.env.BASE_URL + 'compass.webp'} alt="" />
            <div>
              <h1>Distro explorer</h1>
              <p>Browse {DISTRIBUTIONS.length} Linux distributions, compare up to four, or take the quiz for a recommendation.</p>
            </div>
          </div>
          <nav aria-label="Page sections" className="flex flex-wrap items-center gap-2">
            <a
              href="#catalog"
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface hover:bg-elevated border border-subtle text-[#FAFAFA] transition-colors"
            >
              Catalog ({DISTRIBUTIONS.length})
            </a>
            <a
              href="#compare"
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface hover:bg-elevated border border-subtle text-[#FAFAFA] transition-colors"
            >
              Compare ({comparedDistros.length}/4)
            </a>
            <a
              href="#quiz"
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-kernel hover:bg-[#2563EB] text-white transition-colors"
            >
              Take the quiz
            </a>
          </nav>
        </div>
      </header>

      {/* Catalog + Filter Section */}
      <section id="catalog" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative w-full lg:max-w-sm">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name, package manager, lineage..."
              aria-label="Filter distributions"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-surface border border-subtle text-[#FAFAFA] placeholder-muted focus:outline-none focus:border-kernel"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter distributions by tag">
            <button
              type="button"
              onClick={() => setSelectedTags([])}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                selectedTags.length === 0
                  ? 'bg-kernel border-kernel text-white'
                  : 'bg-surface border-subtle text-userspace hover:text-[#FAFAFA]'
              }`}
            >
              All
            </button>
            {ALL_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                    active
                      ? 'bg-kernel border-kernel text-white'
                      : 'bg-surface border-subtle text-userspace hover:text-[#FAFAFA]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {filteredDistros.length === 0 ? (
          <div className="rounded-lg border border-subtle bg-surface p-8 text-center space-y-3">
            <p className="text-sm text-userspace">
              No distributions match all selected filters simultaneously.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedTags([]);
                setSearchQuery('');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-elevated border border-active text-[#FAFAFA] hover:bg-subtle"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {filteredDistros.map((distro) => {
              const isInspected = activeInspectDistro.id === distro.id;
              const isCompared = state.compareDistroIds.includes(distro.id);
              return (
                <SpotlightCard
                  key={distro.id}
                  tilt
                  className={`rounded-lg border transition-colors ${
                    isInspected
                      ? 'bg-elevated border-kernel'
                      : 'bg-surface border-subtle hover:border-active'
                  }`}
                >
                  <article className="p-5 h-full flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <DistroEmblem id={distro.id} size={38} />
                        <div className="min-w-0">
                          <h2 className="text-base font-semibold text-[#FAFAFA] truncate">
                            {distro.name}
                          </h2>
                          <p className="text-xs font-mono text-userspace truncate">
                            {distro.difficulty} · {distro.packageFormats.join(' / ')}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-userspace leading-relaxed">
                      {distro.tagline}
                    </p>

                    <dl className="space-y-1.5 pt-2 border-t border-subtle text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted shrink-0">Lineage</dt>
                        <dd className="text-[#FAFAFA] text-right truncate">{distro.lineage}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted shrink-0">Desktop</dt>
                        <dd className="text-[#FAFAFA] text-right truncate">
                          {distro.desktopEnvironments[0]}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => inspect(distro.id)}
                      className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        isInspected
                          ? 'bg-kernel text-white'
                          : 'bg-elevated hover:bg-subtle border border-active text-[#FAFAFA]'
                      }`}
                    >
                      {isInspected ? 'Inspecting' : 'Inspect'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCompare(distro.id)}
                      aria-pressed={isCompared}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1 ${
                        isCompared
                          ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-[#A78BFA]'
                          : 'bg-canvas border-subtle text-userspace hover:text-[#FAFAFA]'
                      }`}
                    >
                      {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompare className="w-3.5 h-3.5" />}
                      Compare
                    </button>
                  </div>
                  </article>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Detailed Distro Inspection Panel */}
      <section
        id="details" aria-label="Distribution technical dossier"
        className="rounded-lg border border-active bg-surface p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 border-b border-subtle pb-6">
          <div className="flex items-start gap-4">
            <DistroEmblem id={activeInspectDistro.id} size={48} />
            <div className="space-y-1.5">
              <p className="text-xs font-mono text-kernel-light">
                Technical Dossier · {activeInspectDistro.difficulty} · {activeInspectDistro.lineage}
              </p>
              <h2 className="text-2xl font-semibold text-[#FAFAFA]">
                {activeInspectDistro.name}
              </h2>
              <p className="text-sm text-userspace max-w-2xl leading-relaxed">
                {activeInspectDistro.description}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectForMigration(activeInspectDistro.id)}
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-kernel hover:bg-[#2563EB] text-white transition-colors inline-flex items-center gap-1.5"
            >
              {state.migration.targetDistroId === activeInspectDistro.id ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Selected for Migration Plan
                </>
              ) : (
                <>
                  Select for Migration Plan
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                askMentor(
                  `Compare ${activeInspectDistro.name} against other beginner and developer Linux distributions. What are its honest trade-offs?`,
                )
              }
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-elevated hover:bg-subtle border border-active text-[#FAFAFA] transition-colors inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
              Ask Mentor
            </button>
          </div>
        </div>

        {migrationSavedId === activeInspectDistro.id && (
          <div className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#34D399] flex flex-wrap items-center justify-between gap-2">
            <span>
              Updated your Migration Plan target distribution to <strong>{activeInspectDistro.name}</strong>.
            </span>
            <Link to="/migration" className="underline font-medium hover:text-white">
              Open Migration Planner
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg bg-canvas border border-subtle p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase text-muted">Desktop Environments</div>
            <div className="text-xs text-[#FAFAFA] leading-relaxed">
              {activeInspectDistro.desktopEnvironments.join(', ')}
            </div>
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase text-muted">Package Ecosystem</div>
            <div className="text-xs text-[#FAFAFA] leading-relaxed">
              {activeInspectDistro.packageManager}
            </div>
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase text-muted">Release Cadence</div>
            <div className="text-xs text-[#FAFAFA] leading-relaxed">
              {activeInspectDistro.releaseModel}
            </div>
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase text-muted">Kernel Policy</div>
            <div className="text-xs text-[#FAFAFA] leading-relaxed">
              {activeInspectDistro.kernelPolicy}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">Key Strengths</h3>
            <ul className="space-y-2">
              {activeInspectDistro.advantages.map((adv) => (
                <li key={adv} className="flex items-start gap-2.5 text-xs sm:text-sm text-userspace">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">Honest Limitations & Trade-Offs</h3>
            <ul className="space-y-2">
              {activeInspectDistro.limitations.map((lim) => (
                <li key={lim} className="flex items-start gap-2.5 text-xs sm:text-sm text-userspace">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-subtle">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a
              href={activeInspectDistro.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-kernel-light hover:underline"
            >
              Official Project Website
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={activeInspectDistro.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-kernel-light hover:underline"
            >
              Official Documentation
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <QuickAiExplainButton
            topic={`${activeInspectDistro.name} Linux distribution strengths and ideal user profile`}
            depth={state.preferredDepth}
            label={`Quick AI Brief: ${activeInspectDistro.name}`}
          />
        </div>
      </section>

      {/* Side-by-Side Comparison Matrix */}
      <section id="compare" className="space-y-4">
        {showManualLink && <label className="block text-sm text-slate-300">Copy this comparison link
          <input className="mt-2 w-full border border-active bg-surface rounded-lg p-3" readOnly
            onFocus={e => e.target.select()} value={comparisonUrl} />
        </label>}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-kernel-light">
              Side-by-Side Matrix · Up to 4 Distributions
            </p>
            <h2 className="text-2xl font-semibold text-[#FAFAFA]">
              Distribution Comparison Table
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopyShareLink()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface hover:bg-elevated border border-active text-xs font-medium text-[#FAFAFA] transition-colors"
            >
              {shareCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#34D399]" />
                  <span>Comparison Link Copied</span>
                </>
              ) : (
                <>
                  <ExternalLink className="w-3.5 h-3.5 text-kernel-light" />
                  <span>Copy Shareable Link</span>
                </>
              )}
            </button>
            <p className="text-xs text-userspace">
              Toggle “Compare” above to customize columns ({comparedDistros.length}/4 active).
            </p>
          </div>
        </div>

        {comparedDistros.length === 0 ? (
          <div className="rounded-lg border border-subtle bg-surface p-6 text-sm text-userspace">
            Select at least one distribution above using the Compare button to inspect columns side by side.
          </div>
        ) : (
          <div className="rounded-lg border border-subtle bg-surface overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-subtle bg-canvas">
                  <th className="p-4 text-xs font-mono uppercase text-muted w-44">
                    Attribute
                  </th>
                  {comparedDistros.map((d) => (
                    <th key={d.id} className="p-4 align-top">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <DistroEmblem id={d.id} size={28} />
                          <span className="text-sm font-semibold text-[#FAFAFA]">{d.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(d.id)}
                          className="text-[11px] text-muted hover:text-[#FAFAFA]"
                          aria-label={`Remove ${d.name} from comparison`}
                        >
                          Remove
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle text-xs">
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Difficulty</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-[#FAFAFA]">{d.difficulty}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Upstream Lineage</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-userspace">{d.lineage}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Default Desktop</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-userspace">{d.desktopEnvironments.join(', ')}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Package Manager</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 font-mono text-kernel-light">{d.packageManager}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Release Model</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-userspace">{d.releaseModel}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Kernel Policy</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-userspace">{d.kernelPolicy}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Ideal Audience</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-userspace">{d.audience}</td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-mono text-userspace font-medium">Primary Trade-Off</th>
                  {comparedDistros.map((d) => (
                    <td key={d.id} className="p-4 text-[#F59E0B]">{d.limitations[0]}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Interactive 6-Question Weighted Quiz */}
      <section id="quiz" className="space-y-6 pt-4 border-t border-subtle">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-wider text-[#A78BFA]">
              Deterministic Recommendation Engine · Saved Locally
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#FAFAFA] flex items-center gap-2.5">
              <Compass className="w-6 h-6 text-kernel-light" />
              Find your distro
            </h2>
            <p className="text-sm text-userspace">
              Answer how you actually use your computer. Every match shows its scoring rationale and primary trade-off transparently.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-userspace">
              {answeredCount} / {DISTRO_QUIZ_QUESTIONS.length} answered
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={resetQuizAnswers}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-surface hover:bg-elevated border border-subtle text-userspace hover:text-[#FAFAFA]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Quiz
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Questions Column */}
          <div className="lg:col-span-7 space-y-4">
            {DISTRO_QUIZ_QUESTIONS.map((q, index) => {
              const selected = state.quizAnswers[q.id];
              return (
                <fieldset
                  key={q.id}
                  className="rounded-lg border border-subtle bg-surface p-5 space-y-3"
                >
                  <legend className="text-sm font-semibold text-[#FAFAFA] leading-snug">
                    <span className="font-mono text-xs text-kernel-light mr-2">
                      0{index + 1}.
                    </span>
                    {q.prompt}
                  </legend>
                  <p className="text-xs text-muted">{q.helper}</p>
                  <div className="space-y-2 pt-1">
                    {q.options.map((opt) => {
                      const active = selected === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQuizAnswer(q.id, opt.id)}
                          aria-pressed={active}
                          className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                            active
                              ? 'bg-kernel/15 border-kernel text-[#FAFAFA]'
                              : 'bg-canvas border-subtle text-userspace hover:border-active hover:text-[#FAFAFA]'
                          }`}
                        >
                          <div className="text-xs sm:text-sm font-medium text-[#FAFAFA]">
                            {opt.label}
                          </div>
                          <div className="text-xs text-userspace mt-0.5">{opt.detail}</div>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>

          {/* Live Ranked Results Column */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-lg border border-active bg-surface p-5 sm:p-6 space-y-5">
              <div className="space-y-1">
                <div className="text-xs font-mono uppercase text-kernel-light">
                  Live Weighted Match Ranking
                </div>
                <h3 className="text-lg font-semibold text-[#FAFAFA]">
                  Top 3 Recommendations
                </h3>
                <p className="text-xs text-userspace">
                  {answeredCount === 0
                    ? 'Answer the questions to see your best matches.'
                    : `Calculated from ${answeredCount} of ${DISTRO_QUIZ_QUESTIONS.length} preferences.`}
                </p>
              </div>

              <div className="space-y-3.5">
                {rankedMatches.slice(0, 3).map((match, rank) => (
                  <div
                    key={match.distro.id}
                    className={`rounded-lg border p-4 space-y-3 ${
                      rank === 0
                        ? 'bg-elevated border-kernel'
                        : 'bg-canvas border-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DistroEmblem id={match.distro.id} size={32} />
                        <div className="min-w-0">
                          <div className="text-xs font-mono text-kernel-light">
                            #{rank + 1} Match
                          </div>
                          <div className="text-sm font-semibold text-[#FAFAFA] truncate">
                            {match.distro.name}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-mono font-semibold text-[#FAFAFA]">
                          {match.matchPercent}%
                        </div>
                        <div className="text-[10px] font-mono text-muted">FIT SCORE</div>
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                      <div
                        className="h-full bg-kernel transition-all duration-300"
                        style={{ width: `${match.matchPercent}%` }}
                      />
                    </div>

                    <p className="text-xs text-userspace leading-relaxed">
                      <strong className="text-[#FAFAFA]">Why it fits:</strong> {match.whyItFits}
                    </p>
                    <p className="text-xs text-[#F59E0B] leading-relaxed">
                      <strong>Trade-off:</strong> {match.keyTradeoff}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSelectForMigration(match.distro.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-kernel hover:bg-[#2563EB] text-white transition-colors"
                      >
                        {state.migration.targetDistroId === match.distro.id
                          ? 'Selected for Migration'
                          : 'Use in Migration Plan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          inspect(match.distro.id);
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-surface hover:bg-elevated border border-subtle text-[#FAFAFA] transition-colors"
                      >
                        Inspect Dossier
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-subtle flex items-center justify-between text-xs">
                <span className="text-userspace">Ready to verify hardware?</span>
                <Link
                  to="/compatibility"
                  className="text-kernel-light hover:underline inline-flex items-center gap-1 font-medium"
                >
                  Check Compatibility
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
