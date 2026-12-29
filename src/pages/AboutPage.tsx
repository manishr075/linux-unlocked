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
    <div className="site-width max-w-5xl work-page py-10 sm:py-14 space-y-12">
      {/* Header */}
      <header className="space-y-4 border-b border-subtle pb-8">
        <p className="reader-tag">
          Privacy and local data
        </p>
        <h1>
          About Linux Unlocked
        </h1>
        <p className="text-sm sm:text-base text-userspace leading-relaxed max-w-3xl">
          See how we write the guides, what stays on this device and how to move your progress to another browser.
        </p>
      </header>

      {/* Neutrality & Editorial Standards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="rounded-lg border border-subtle bg-surface p-6 space-y-3">
          <div className="flex items-center gap-2 text-kernel-light">
            <Scale className="w-5 h-5" />
            <h2 className="text-base font-semibold text-paper">Editorial Neutrality</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-userspace leading-relaxed">
            <li>• Zero sponsorships, affiliate commissions, or paid distribution placements.</li>
            <li>• Every distribution profile lists concrete limitations alongside its strengths.</li>
            <li>• Honest disclosure of Windows/macOS blockers (Adobe Creative Cloud, Excel VBA macros, kernel anti-cheat games).</li>
            <li>• Claims link directly to primary upstream documentation listed in the <Link to="/sources" className="text-kernel-light underline">Source Registry</Link>.</li>
          </ul>
        </article>

        <article className="rounded-lg border border-subtle bg-surface p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#34D399]">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-base font-semibold text-paper">Browser-First Safety & Privacy</h2>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-userspace leading-relaxed">
            <li>• No user accounts, tracking pixels, analytics beacons, or third-party ad scripts.</li>
            <li>• Try Linux runs a disposable Tiny Core PC in a sandboxed frame. It has no network or shared folders. Leaving the page erases guest files. The Desktop Simulator and Terminal Playground share a separate practice filesystem.</li>
            <li>• Learning progress, bookmarks, quiz answers, and migration plans stay solely in your browser’s <code className="font-mono text-paper">localStorage</code>.</li>
            <li>• Optional AI mentor queries proxy cleanly through server routes (or fall back automatically to offline documentation synthesis on static hosts) without storing logs.</li>
          </ul>
        </article>
      </section>

      <section id="model" className="scroll-mt-28 space-y-3 text-sm text-userspace leading-relaxed">
        <h2 className="text-base font-semibold text-paper">The laptop on the homepage</h2>
        <p>
          The interactive model and stills use the{' '}
          <a className="text-kernel-light underline" href="https://github.com/FrameworkComputer/Framework-Laptop-13/blob/9680262347b80efe2314673bf1f26eb955165fca/Framework%20Laptop%2013%20CAD.stp">
            Framework Laptop 13 Classic CAD
          </a>{' '}
          © 2026 Framework Computer Inc, licensed under{' '}
          <a className="text-kernel-light underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          We simplified the geometry for the web and added materials, key labels and an illustrated boot sequence.
          The <Link className="text-kernel-light underline" to="/try">live Linux session</Link> runs separately.
        </p>
      </section>

      {/* WCAG 2.2 AA Accessibility Statement */}
      <section className="rounded-lg border border-subtle bg-surface p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5">
          <Accessibility className="w-5 h-5 text-[#A78BFA]" />
          <h2 className="text-xl font-semibold text-paper">WCAG 2.2 AA Accessibility Commitment</h2>
        </div>
        <p className="text-xs sm:text-sm text-userspace leading-relaxed">
          The site aims for WCAG 2.2 AA. The emulated desktop is a pixel display. For screen readers, use the text-based Terminal Playground and lessons.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-userspace">
          <div className="rounded-lg bg-canvas border border-subtle p-3.5">
            <strong className="text-paper block mb-1">Keyboard-First Navigation</strong>
            Full tab order, visible focus outlines, Escape-to-close modals, <code className="font-mono">Ctrl+K</code> global search, and arrow keys to rotate the laptop. Press Escape to leave the virtual desktop keyboard.
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-3.5">
            <strong className="text-paper block mb-1">No Color-Only Signalling</strong>
            Compatibility statuses and checklist alerts pair color with distinct icons and explicit text labels at ≥ 4.5:1 text contrast.
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-3.5">
            <strong className="text-paper block mb-1">Reduced Motion & WebGL Fallback</strong>
            Respects <code className="font-mono">prefers-reduced-motion</code> and provides static views of the laptop whenever WebGL is unavailable.
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-3.5">
            <strong className="text-paper block mb-1">Print-Ready Migration Plans</strong>
            Dedicated print CSS hides interactive navigation chrome so exported migration plans print cleanly on paper or PDF.
          </div>
        </div>
      </section>

      {/* Live Inspectable Local Storage Viewer */}
      <section className="rounded-lg border border-active bg-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-subtle pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-kernel-light">
              <Database className="w-4 h-4" />
              <span className="text-xs font-mono uppercase">Transparent Local Persistence</span>
            </div>
            <h2 className="text-xl font-semibold text-paper">
              Inspect or Reset Your Browser Data
            </h2>
            <p className="text-xs text-userspace">
              Storage key: <code className="font-mono text-paper">{STORAGE_KEY}</code>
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-elevated hover:bg-subtle border border-active text-paper"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-elevated hover:bg-subtle border border-active text-paper"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-canvas hover:bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#FCA5A5]"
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
                  className="px-2 py-0.5 rounded bg-elevated text-paper"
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
          <div className="rounded-lg bg-canvas border border-subtle p-3">
            <div className="text-muted font-mono">Discover Modules</div>
            <div className="text-lg font-mono font-semibold text-paper mt-0.5">
              {state.completedDiscoverIds.length} / {DISCOVER_MODULES.length}
            </div>
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-3">
            <div className="text-muted font-mono">Atlas Bookmarks</div>
            <div className="text-lg font-mono font-semibold text-paper mt-0.5">
              {state.bookmarkedAtlasIds.length}
            </div>
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-3">
            <div className="text-muted font-mono">Terminal Lab Steps</div>
            <div className="text-lg font-mono font-semibold text-paper mt-0.5">
              {state.completedTutorialSteps.length} / {GUIDED_TUTORIAL_STEPS.length}
            </div>
          </div>
          <div className="rounded-lg bg-canvas border border-subtle p-3">
            <div className="text-muted font-mono">Preferred Depth</div>
            <div className="text-lg font-mono font-semibold text-kernel-light mt-0.5 capitalize">
              {state.preferredDepth}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-mono text-muted">
            Raw Stored JSON (Read-Only Live View)
          </div>
          <textarea readOnly value={jsonSnapshot} aria-label="Saved preferences and progress" className="w-full h-72 overflow-auto rounded-lg bg-canvas border border-subtle p-4 text-[11px] font-mono text-userspace leading-relaxed" />
        </div>

        <div className="text-xs text-muted flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-subtle">
          <span>Linux® is the registered trademark of Linus Torvalds in the U.S. and other countries.</span>
          <Link to="/sources" className="inline-flex items-center gap-1 text-kernel-light hover:underline">
            View Source Registry
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </section>
    </div>
  );
};
