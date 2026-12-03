import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  RotateCcw,
  Scale,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { STORAGE_KEY, useAppStore } from '../store/AppStoreContext';
import { DISCOVER_MODULES } from '../data/discover';
import { GUIDED_TUTORIAL_STEPS } from '../engines/vfs';

export const AboutPage: React.FC = () => {
  const { state, exportStateJson, importStateJson, resetAllLocalData } = useAppStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const jsonSnapshot = exportStateJson();

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importStateJson(text);
      setImportStatus(
        res.ok
          ? { ok: true, msg: 'Local state snapshot imported and restored.' }
          : { ok: false, msg: res.error ?? 'Failed to import JSON.' },
      );
    } catch {
      setImportStatus({ ok: false, msg: 'Could not read selected file.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonSnapshot], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'linux-unlocked-local-state.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      {/* Header */}
      <header className="space-y-4 border-b border-[#27272A] pb-8">
        <p className="text-xs font-mono uppercase tracking-wider text-[#60A5FA]">
          About Linux Unlocked · Mission, Neutrality & Privacy
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAFAFA]">
          Your Computer. Your Freedom. Built on Clarity, Not Hype.
        </h1>
        <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-3xl">
          Linux Unlocked is a vendor-neutral educational platform designed to demystify how Linux works from
          silicon to desktop — giving newcomers, students, and developers safe hands-on labs, honest trade-offs,
          and transparent primary documentation.
        </p>
      </header>

      {/* Neutrality & Editorial Standards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="rounded-lg border border-[#27272A] bg-[#101012] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#60A5FA]">
            <Scale className="w-5 h-5" />
            <h2 className="text-base font-semibold text-[#FAFAFA]">Editorial Neutrality</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
            <li>• Zero sponsorships, affiliate commissions, or paid distribution placements.</li>
            <li>• Every distribution profile lists concrete limitations alongside its strengths.</li>
            <li>• Honest disclosure of Windows/macOS blockers (Adobe Creative Cloud, Excel VBA macros, kernel anti-cheat games).</li>
            <li>• Claims link directly to primary upstream documentation listed in the <Link to="/sources" className="text-[#60A5FA] hover:underline">Source Registry</Link>.</li>
          </ul>
        </article>

        <article className="rounded-lg border border-[#27272A] bg-[#101012] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#34D399]">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-base font-semibold text-[#FAFAFA]">Browser-First Safety & Privacy</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
            <li>• No user accounts, tracking pixels, analytics beacons, or third-party ad scripts.</li>
            <li>• The Terminal Playground and Desktop Simulator run 100% inside an isolated in-memory virtual filesystem in your browser.</li>
            <li>• Learning progress, bookmarks, quiz answers, and migration plans stay solely in your browser’s <code className="font-mono text-[#FAFAFA]">localStorage</code>.</li>
            <li>• Optional AI mentor queries proxy cleanly through server routes (or fall back automatically to offline documentation synthesis on static hosts) without storing logs.</li>
          </ul>
        </article>
      </section>

      {/* WCAG 2.2 AA Accessibility Statement */}
      <section className="rounded-lg border border-[#27272A] bg-[#101012] p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <Accessibility className="w-5 h-5 text-[#A78BFA]" />
          <h2 className="text-xl font-semibold text-[#FAFAFA]">WCAG 2.2 AA Accessibility Commitment</h2>
        </div>
        <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
          Linux Unlocked is engineered to meet WCAG 2.2 Level AA usability across desktop, tablet, and mobile devices:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-[#A1A1AA]">
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3.5">
            <strong className="text-[#FAFAFA] block mb-1">Keyboard-First Navigation</strong>
            Full tab order, visible focus outlines, Escape-to-close modals, <code className="font-mono">Ctrl+K</code> global search, and keyboard component selectors for the 3D motherboard.
          </div>
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3.5">
            <strong className="text-[#FAFAFA] block mb-1">No Color-Only Signalling</strong>
            Compatibility statuses and checklist alerts pair color with distinct icons and explicit text labels at ≥ 4.5:1 text contrast.
          </div>
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3.5">
            <strong className="text-[#FAFAFA] block mb-1">Reduced Motion & WebGL Fallback</strong>
            Respects <code className="font-mono">prefers-reduced-motion</code> and provides an interactive 2D isometric SVG hardware fallback whenever WebGL is unavailable.
          </div>
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3.5">
            <strong className="text-[#FAFAFA] block mb-1">Print-Ready Migration Plans</strong>
            Dedicated print CSS hides interactive navigation chrome so exported migration plans print cleanly on paper or PDF.
          </div>
        </div>
      </section>

      {/* Live Inspectable Local Storage Viewer */}
      <section className="rounded-lg border border-[#3F3F46] bg-[#101012] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#27272A] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#60A5FA]">
              <Database className="w-4 h-4" />
              <span className="text-xs font-mono uppercase">Transparent Local Persistence</span>
            </div>
            <h2 className="text-xl font-semibold text-[#FAFAFA]">
              Inspect or Reset Your Browser Data
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Storage key: <code className="font-mono text-[#FAFAFA]">{STORAGE_KEY}</code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportJson(e)}
              className="hidden"
              aria-label="Import local state JSON file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-[#FAFAFA]"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-[#FAFAFA]"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#09090B] hover:bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset All Local Data
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-[#EF4444] bg-[#EF4444]/15 text-xs">
                <span className="text-[#FCA5A5]">Erase saved progress?</span>
                <button
                  type="button"
                  onClick={() => {
                    resetAllLocalData();
                    setConfirmReset(false);
                    setResetDone(true);
                  }}
                  className="px-2 py-0.5 rounded bg-[#EF4444] text-white font-medium"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-0.5 rounded bg-[#18181B] text-[#FAFAFA]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {resetDone && (
          <div className="rounded-lg border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs text-[#34D399] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            All local progress, bookmarks, quiz answers, and virtual filesystem changes have been reset cleanly.
          </div>
        )}

        {importStatus && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-2.5 text-xs flex items-center gap-2 ${
              importStatus.ok
                ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#34D399]'
                : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
            }`}
          >
            {importStatus.msg}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3">
            <div className="text-[#71717A] font-mono">Discover Modules</div>
            <div className="text-lg font-mono font-semibold text-[#FAFAFA] mt-0.5">
              {state.completedDiscoverIds.length} / {DISCOVER_MODULES.length}
            </div>
          </div>
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3">
            <div className="text-[#71717A] font-mono">Atlas Bookmarks</div>
            <div className="text-lg font-mono font-semibold text-[#FAFAFA] mt-0.5">
              {state.bookmarkedAtlasIds.length}
            </div>
          </div>
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3">
            <div className="text-[#71717A] font-mono">Terminal Lab Steps</div>
            <div className="text-lg font-mono font-semibold text-[#FAFAFA] mt-0.5">
              {state.completedTutorialSteps.length} / {GUIDED_TUTORIAL_STEPS.length}
            </div>
          </div>
          <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3">
            <div className="text-[#71717A] font-mono">Preferred Depth</div>
            <div className="text-lg font-mono font-semibold text-[#60A5FA] mt-0.5 capitalize">
              {state.preferredDepth}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#71717A]">
            Raw Stored JSON (Read-Only Live View)
          </div>
          <pre className="max-h-72 overflow-auto rounded-lg bg-[#09090B] border border-[#27272A] p-4 text-[11px] font-mono text-[#A1A1AA] leading-relaxed">
            {jsonSnapshot}
          </pre>
        </div>

        <div className="text-xs text-[#71717A] flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#27272A]">
          <span>Linux® is the registered trademark of Linus Torvalds in the U.S. and other countries.</span>
          <Link to="/sources" className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline">
            View Source Registry
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </section>
    </div>
  );
};
