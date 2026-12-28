import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  FlaskConical,
  HelpCircle,
  Info,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  COMPATIBILITY_CATEGORIES,
  COMPATIBILITY_ENTRIES,
  COMPATIBILITY_STATUSES,
  SELF_CHECK_STEPS,
} from '../data/compatibility';
import {
  decodeHardwareProbe,
  mapDecodedItemToGuide,
  SAMPLE_LSPCI_AMD_INTEL,
  SAMPLE_LSPCI_NVIDIA_REALTEK,
  type DecodedHardwareItem,
} from '../engines/hardwareDecoder';
import type { CompatibilityCategory, CompatibilityStatus } from '../types';
import { useAppStore } from '../store/AppStoreContext';
import { SpotlightCard } from '../components/MotionPrimitives';

function StatusIndicator({ status }: { status: CompatibilityStatus }) {
  switch (status) {
    case 'Verified compatible':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Verified compatible</span>
        </span>
      );
    case 'Reported compatible':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-kernel-light">
          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Reported compatible</span>
        </span>
      );
    case 'Known issues':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F59E0B]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Known issues</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-userspace">
          <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Unknown / insufficient evidence</span>
        </span>
      );
  }
}

export const CompatibilityPage: React.FC = () => {
  const { askMentor } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramCat = searchParams.get('category') as CompatibilityCategory | null;
  const selectedCategory: CompatibilityCategory | 'All' =
    paramCat && COMPATIBILITY_CATEGORIES.includes(paramCat) ? paramCat : 'All';

  const [selectedStatus, setSelectedStatus] = useState<CompatibilityStatus | 'All'>('All');
  const [query, setQuery] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [probeInput, setProbeInput] = useState(SAMPLE_LSPCI_AMD_INTEL);

  const decodedHardware = useMemo<DecodedHardwareItem[]>(
    () => decodeHardwareProbe(probeInput),
    [probeInput],
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMPATIBILITY_ENTRIES.filter((entry) => {
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (selectedStatus !== 'All' && entry.status !== selectedStatus) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q) ||
        (entry.workaround ?? '').toLowerCase().includes(q) ||
        entry.sourceLabel.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, selectedStatus, query]);

  const statusCounts = useMemo(() => {
    const counts: Record<CompatibilityStatus, number> = {
      'Verified compatible': 0,
      'Reported compatible': 0,
      'Known issues': 0,
      'Unknown / insufficient evidence': 0,
    };
    for (const item of COMPATIBILITY_ENTRIES) {
      counts[item.status] += 1;
    }
    return counts;
  }, []);

  const handleCategoryChange = (cat: CompatibilityCategory | 'All') => {
    if (cat === 'All') {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  };

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd((curr) => (curr === cmd ? null : curr)), 1800);
    } catch {
      // Clipboard blocked in restricted contexts; fail quietly
    }
  };

  return (
    <div className="site-width work-page py-10 sm:py-14 space-y-12">
      {/* Header */}
      <header className="space-y-4 border-b border-subtle pb-8">
        <p className="reader-tag">
          {COMPATIBILITY_CATEGORIES.length} categories
        </p>
        <h1>Compatibility guide</h1>
        <p className="text-base text-slate-300 max-w-3xl leading-relaxed">
          Check Linux support for your apps and devices. Filter by evidence level or look up the hardware IDs on your computer.
        </p>

        <Link to="/games/" className="inline-link">Check game and anti-cheat support <ArrowRight size={16} /></Link>

        {/* Explicit Status Filter Bar (Icon + Color + Text — WCAG compliant) */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2"
          role="group"
          aria-label="Filter by compatibility status"
        >
          <button
            type="button"
            onClick={() => setSelectedStatus('All')}
            aria-pressed={selectedStatus === 'All'}
            className={`text-left p-3 rounded-lg border transition-colors ${
              selectedStatus === 'All'
                ? 'bg-elevated border-kernel text-paper'
                : 'bg-surface border-subtle text-userspace hover:border-active'
            }`}
          >
            <div className="text-xs font-medium text-paper">All Statuses</div>
            <div className="text-[11px] font-mono text-muted mt-0.5">
              {COMPATIBILITY_ENTRIES.length} entries
            </div>
          </button>

          {COMPATIBILITY_STATUSES.map((status) => {
            const active = selectedStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setSelectedStatus(status)}
                aria-pressed={active}
                className={`text-left p-3 rounded-lg border transition-colors ${
                  active
                    ? 'bg-elevated border-kernel'
                    : 'bg-surface border-subtle hover:border-active'
                }`}
              >
                <StatusIndicator status={status} />
                <div className="text-[11px] font-mono text-muted mt-1">
                  {statusCounts[status]} documented
                </div>
              </button>
            );
          })}
        </div>
      </header>

      {/* Offline Hardware Probe Decoder (lspci / lsusb / Windows HW IDs) — Tool First */}
      <section
        aria-labelledby="hardware-decoder-heading"
        className="rounded-lg border border-active bg-surface p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-subtle pb-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#10B981] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Offline Hardware Probe Parser</span>
            </p>
            <h2 id="hardware-decoder-heading" className="text-xl font-semibold text-paper">
              Decode <code className="text-kernel-light">lspci</code>, <code className="text-kernel-light">lsusb</code>, or Windows Hardware IDs
            </h2>
            <p className="text-xs sm:text-sm text-userspace max-w-2xl">
              Paste device IDs (<code className="text-kernel-light">lspci -nnk</code>, <code className="text-kernel-light">lsusb</code>, or <code className="text-kernel-light">PCI\VEN_...&amp;DEV_...</code>) to inspect expected Linux kernel drivers locally without uploading anything.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setProbeInput(SAMPLE_LSPCI_AMD_INTEL)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-elevated hover:bg-subtle border border-active text-xs font-medium text-paper transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#34D399]" />
              AMD / Intel Sample
            </button>
            <button
              type="button"
              onClick={() => setProbeInput(SAMPLE_LSPCI_NVIDIA_REALTEK)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-elevated hover:bg-subtle border border-active text-xs font-medium text-paper transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#F59E0B]" />
              NVIDIA / Realtek Sample
            </button>
            <button
              type="button"
              onClick={() => setProbeInput('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-canvas hover:bg-elevated border border-subtle text-xs font-medium text-userspace transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-2">
            <label htmlFor="hardware-probe-input" className="block text-xs font-mono text-userspace">
              Paste lspci -nnk, lsusb, or Windows PCI\VEN_xxxx&amp;DEV_xxxx lines:
            </label>
            <textarea
              id="hardware-probe-input"
              value={probeInput}
              onChange={(e) => setProbeInput(e.target.value)}
              rows={8}
              spellCheck={false}
              placeholder="Example: 03:00.0 VGA compatible controller [0300]: AMD Radeon RX 7800 XT [1002:747e]&#10;  Kernel driver in use: amdgpu"
              className="w-full rounded-lg bg-canvas border border-subtle p-3 font-mono text-xs text-paper placeholder-muted focus:outline-none focus:border-kernel leading-relaxed"
            />
          </div>

          <div className="lg:col-span-7 space-y-2.5 max-h-[340px] overflow-y-auto pr-1" data-testid="hardware-decoder-results">
            {decodedHardware.length === 0 ? (
              <div className="rounded-lg border border-dashed border-active bg-canvas p-6 text-xs text-userspace space-y-2">
                <p className="font-medium text-paper">No recognized PCI, USB, or driver lines detected yet.</p>
                <p>
                  Click a sample preset or paste lines with PCI IDs (<code className="text-kernel-light">[8086:2725]</code>), USB IDs (<code className="text-kernel-light">ID 0bda:8153</code>), or Windows strings (<code className="text-kernel-light">PCI\VEN_10DE&amp;DEV_25A0</code>).
                </p>
              </div>
            ) : (
              decodedHardware.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-subtle bg-canvas p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-muted">
                        <span className="px-2 py-0.5 rounded bg-elevated text-userspace">
                          {item.subsystem}
                        </span>
                        {item.vendorId && (
                          <span className="px-2 py-0.5 rounded bg-elevated text-kernel-light">
                            {item.deviceId ? `${item.vendorId}:${item.deviceId}` : item.vendorId}
                          </span>
                        )}
                        <span className="text-userspace">
                          Driver: <code className="text-[#34D399]">{item.kernelDriver}</code>
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-paper">{item.deviceLabel}</h3>
                    </div>
                    <StatusIndicator status={item.status} />
                  </div>

                  <p className="text-xs text-userspace leading-relaxed">{item.guidance}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-elevated text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-kernel-light hover:underline"
                      >
                        {item.sourceLabel}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {item.probeLookupUrl && item.vendorId && item.deviceId && (
                        <a
                          href={item.probeLookupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-userspace hover:text-paper hover:underline"
                        >
                          linux-hardware.org [{item.vendorId}:{item.deviceId}]
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                      <Link
                        to={mapDecodedItemToGuide(item)}
                        onClick={() => { setSelectedStatus('All'); setQuery(''); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-elevated hover:bg-subtle border border-active text-[11px] font-mono text-kernel-light transition-colors"
                      >
                        What to test →
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          askMentor(
                            `Analyze this decoded hardware entry for Linux driver support and Live USB checks:\n${item.rawLine}`,
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-elevated hover:bg-subtle border border-active text-[11px] text-paper transition-colors"
                      >
                        <Terminal className="w-3 h-3 text-kernel-light" />
                        Ask Mentor
                      </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-subtle text-xs">
          <span className="font-mono text-muted">
            Companion Databases &amp; Live Testing:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'ProtonDB (Steam Games)', href: 'https://www.protondb.com/' },
              { label: 'AreWeAntiCheatYet (Multiplayer)', href: 'https://areweanticheatyet.com/' },
              { label: 'Linux Hardware DB (Probes)', href: 'https://linux-hardware.org/' },
              { label: 'DistroSea (Remote Live VMs)', href: 'https://distrosea.com/' },
            ].map((ext) => (
              <a
                key={ext.href}
                href={ext.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-canvas hover:bg-elevated border border-subtle hover:border-active text-userspace hover:text-paper transition-colors"
              >
                {ext.label}
                <ExternalLink className="w-3 h-3 text-kernel-light" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Category Tabs & Search */}
      <section id="compatibility-results" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hardware, GPUs, Wi-Fi chipsets, Adobe, Proton..."
              aria-label="Search compatibility entries"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-surface border border-subtle text-paper placeholder-muted focus:outline-none focus:border-kernel"
            />
          </div>
          <div className="text-xs font-mono text-userspace">
            Showing {filteredEntries.length} of {COMPATIBILITY_ENTRIES.length} verified records
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Hardware and software categories"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === 'All'}
            onClick={() => handleCategoryChange('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              selectedCategory === 'All'
                ? 'bg-kernel border-kernel text-ink'
                : 'bg-surface border-subtle text-userspace hover:text-paper'
            }`}
          >
            All Categories
          </button>
          {COMPATIBILITY_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => handleCategoryChange(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  active
                    ? 'bg-kernel border-kernel text-ink'
                    : 'bg-surface border-subtle text-userspace hover:text-paper'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Entries Grid */}
        {filteredEntries.length === 0 ? (
          <div className="rounded-lg border border-subtle bg-surface p-8 text-center space-y-3">
            <p className="text-sm text-userspace">
              No compatibility records match your current category, status, and search query.
            </p>
            <button
              type="button"
              onClick={() => {
                handleCategoryChange('All');
                setSelectedStatus('All');
                setQuery('');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-elevated border border-active text-paper hover:bg-subtle"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEntries.map((entry) => (
              <SpotlightCard
                key={entry.id}
                className="rounded-lg border border-subtle bg-surface hover:border-active"
              >
                <article id={entry.id} className="p-5 h-full flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-subtle">
                      <span className="text-[11px] font-mono uppercase text-muted">
                        {entry.category}
                      </span>
                      <StatusIndicator status={entry.status} />
                    </div>

                    <h2 className="text-base font-semibold text-paper leading-snug">
                      {entry.name}
                    </h2>

                    <p className="text-xs sm:text-sm text-userspace leading-relaxed">
                      {entry.notes}
                    </p>

                    {entry.workaround && (
                      <div className="rounded-lg bg-canvas border border-subtle p-3 text-xs text-paper leading-relaxed">
                        <span className="font-mono text-[11px] uppercase text-kernel-light block mb-1">
                          Practical Guidance / Workaround
                        </span>
                        {entry.workaround}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-subtle text-xs">
                    <span className="font-mono text-muted">
                      Checked {entry.verifiedDate}
                    </span>
                    <a
                      href={entry.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-kernel-light hover:underline"
                    >
                      {entry.sourceLabel}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              </SpotlightCard>
            ))}
          </div>
        )}
      </section>

      {/* Hardware Self-Check Guide */}
      <section
        aria-labelledby="self-check-heading"
        className="rounded-lg border border-active bg-surface p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-subtle pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase tracking-wider text-kernel-light">
              Zero-Risk Pre-Install Verification
            </p>
            <h2 id="self-check-heading" className="text-2xl font-semibold text-paper">
              4-Step Hardware Self-Check Guide
            </h2>
            <p className="text-sm text-userspace max-w-2xl">
              Because laptop OEMs often change internal Wi-Fi or webcam chipsets mid-generation, the gold standard is
              testing your exact machine in a live environment—via a Live USB stick or a temporary internal FAT32
              staging partition (no USB required)—before touching your main OS volume.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              askMentor(
                'How do I check if my specific laptop Wi-Fi card, GPU, and webcam will work on Linux using lspci and lsusb?',
              )
            }
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-elevated hover:bg-subtle border border-active text-paper transition-colors shrink-0"
          >
            Ask Mentor About My Hardware
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SELF_CHECK_STEPS.map((step) => (
            <div
              key={step.step}
              className="rounded-lg border border-subtle bg-canvas p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs font-mono text-kernel-light">STEP {step.step}</div>
                <h3 className="text-sm font-semibold text-paper">{step.title}</h3>
                <p className="text-xs text-userspace leading-relaxed">{step.detail}</p>
              </div>
              <div className="rounded-md bg-surface border border-subtle px-3 py-2 flex items-center justify-between gap-2">
                <code className="text-[11px] font-mono text-[#34D399] break-all">
                  <Terminal className="w-3 h-3 inline mr-1.5 text-muted" />
                  {step.command}
                </code>
                <button
                  type="button"
                  onClick={() => void copyCommand(step.command)}
                  className="p-1.5 rounded text-userspace hover:text-paper shrink-0"
                  aria-label={`Copy command for step ${step.step}`}
                >
                  {copiedCmd === step.command ? (
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-userspace">
          <span>Checked your hardware and essential apps? Practice lspci in the sandbox or build your checklist.</span>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/terminal?run=${encodeURIComponent('lspci -nnk')}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-elevated hover:bg-subtle border border-active text-paper font-medium transition-colors"
            >
              <Terminal className="w-3.5 h-3.5 text-kernel-light" />
              Try lspci in Sandbox
            </Link>
            <Link
              to="/migration"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-kernel hover:bg-[#d3ff8f] text-ink font-medium transition-colors"
            >
              Continue to Migration Planner
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
