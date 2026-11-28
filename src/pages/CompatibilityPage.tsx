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
  Sparkles,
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
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA]">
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
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF]">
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      {/* Header */}
      <header className="space-y-4 border-b border-[#232B3A] pb-8">
        <p className="text-xs font-mono uppercase tracking-wider text-[#60A5FA]">
          Evidence-Based Hardware & Software Matrix · 10 Categories
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F3F4F6]">
          Hardware & Software Compatibility
        </h1>
        <p className="text-sm sm:text-base text-[#9CA3AF] max-w-3xl leading-relaxed">
          Honest compatibility matters more than hype. Every entry below distinguishes verified upstream
          driver support from community reports, known blockers, and hardware where you should confirm
          your exact PCI or USB device ID first.
        </p>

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
                ? 'bg-[#171C26] border-[#3B82F6] text-[#F3F4F6]'
                : 'bg-[#11151C] border-[#232B3A] text-[#9CA3AF] hover:border-[#354156]'
            }`}
          >
            <div className="text-xs font-medium text-[#F3F4F6]">All Statuses</div>
            <div className="text-[11px] font-mono text-[#6B7280] mt-0.5">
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
                    ? 'bg-[#171C26] border-[#3B82F6]'
                    : 'bg-[#11151C] border-[#232B3A] hover:border-[#354156]'
                }`}
              >
                <StatusIndicator status={status} />
                <div className="text-[11px] font-mono text-[#6B7280] mt-1">
                  {statusCounts[status]} documented
                </div>
              </button>
            );
          })}
        </div>
      </header>

      {/* Category Tabs & Search */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hardware, GPUs, Wi-Fi chipsets, Adobe, Proton..."
              aria-label="Search compatibility entries"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-[#11151C] border border-[#232B3A] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <div className="text-xs font-mono text-[#9CA3AF]">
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
                ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                : 'bg-[#11151C] border-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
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
                    ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                    : 'bg-[#11151C] border-[#232B3A] text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Entries Grid */}
        {filteredEntries.length === 0 ? (
          <div className="rounded-xl border border-[#232B3A] bg-[#11151C] p-8 text-center space-y-3">
            <p className="text-sm text-[#9CA3AF]">
              No compatibility records match your current category, status, and search query.
            </p>
            <button
              type="button"
              onClick={() => {
                handleCategoryChange('All');
                setSelectedStatus('All');
                setQuery('');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#171C26] border border-[#354156] text-[#F3F4F6] hover:bg-[#232B3A]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEntries.map((entry) => (
              <SpotlightCard
                key={entry.id}
                className="rounded-xl border border-[#232B3A] bg-[#11151C] hover:border-[#354156]"
              >
                <article className="p-5 h-full flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#232B3A]">
                      <span className="text-[11px] font-mono uppercase text-[#6B7280]">
                        {entry.category}
                      </span>
                      <StatusIndicator status={entry.status} />
                    </div>

                    <h2 className="text-base font-semibold text-[#F3F4F6] leading-snug">
                      {entry.name}
                    </h2>

                    <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                      {entry.notes}
                    </p>

                    {entry.workaround && (
                      <div className="rounded-lg bg-[#0A0C10] border border-[#232B3A] p-3 text-xs text-[#F3F4F6] leading-relaxed">
                        <span className="font-mono text-[11px] uppercase text-[#60A5FA] block mb-1">
                          Practical Guidance / Workaround
                        </span>
                        {entry.workaround}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#232B3A] text-xs">
                    <span className="font-mono text-[#6B7280]">
                      Checked {entry.verifiedDate}
                    </span>
                    <a
                      href={entry.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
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

      {/* Offline Hardware Probe Decoder (lspci / lsusb / Windows HW IDs) */}
      <section
        aria-labelledby="hardware-decoder-heading"
        className="rounded-xl border border-[#354156] bg-[#11151C] p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#232B3A] pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase tracking-wider text-[#10B981] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>100% Offline Deterministic Parser</span>
            </p>
            <h2 id="hardware-decoder-heading" className="text-2xl font-semibold text-[#F3F4F6]">
              Hardware Probe Decoder (<code className="text-[#60A5FA]">lspci</code> /{' '}
              <code className="text-[#60A5FA]">lsusb</code> / Windows IDs)
            </h2>
            <p className="text-sm text-[#9CA3AF] max-w-2xl">
              Paste output from a Linux Live USB (<code className="text-[#60A5FA]">lspci -nnk</code> or{' '}
              <code className="text-[#60A5FA]">lsusb</code>) or Windows Device Manager Hardware IDs (
              <code className="text-[#60A5FA]">PCI\VEN_...&amp;DEV_...</code>) to map exact PCI/USB vendors and drivers
              without uploading anything.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setProbeInput(SAMPLE_LSPCI_AMD_INTEL)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-xs font-medium text-[#F3F4F6] transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#34D399]" />
              AMD / Intel Sample
            </button>
            <button
              type="button"
              onClick={() => setProbeInput(SAMPLE_LSPCI_NVIDIA_REALTEK)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-xs font-medium text-[#F3F4F6] transition-colors"
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#F59E0B]" />
              NVIDIA / Realtek Sample
            </button>
            <button
              type="button"
              onClick={() => setProbeInput('')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A0C10] hover:bg-[#171C26] border border-[#232B3A] text-xs font-medium text-[#9CA3AF] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-2">
            <label htmlFor="hardware-probe-input" className="block text-xs font-mono text-[#9CA3AF]">
              Paste lspci -nnk, lsusb, or Windows PCI\VEN_xxxx&amp;DEV_xxxx lines:
            </label>
            <textarea
              id="hardware-probe-input"
              value={probeInput}
              onChange={(e) => setProbeInput(e.target.value)}
              rows={9}
              spellCheck={false}
              placeholder="Example: 03:00.0 VGA compatible controller [0300]: AMD Radeon RX 7800 XT [1002:747e]&#10;  Kernel driver in use: amdgpu"
              className="w-full rounded-lg bg-[#0A0C10] border border-[#232B3A] p-3 font-mono text-xs text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-[#3B82F6] leading-relaxed"
            />
          </div>

          <div className="lg:col-span-7 space-y-3" data-testid="hardware-decoder-results">
            {decodedHardware.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#354156] bg-[#0A0C10] p-6 text-xs text-[#9CA3AF] space-y-2">
                <p className="font-medium text-[#F3F4F6]">No recognized PCI, USB, or driver lines detected yet.</p>
                <p>
                  Click one of the sample presets above or paste output containing vendor brackets like{' '}
                  <code className="text-[#60A5FA]">[8086:2725]</code>, USB IDs (<code className="text-[#60A5FA]">ID 0bda:8153</code>), or Windows Device Manager strings (<code className="text-[#60A5FA]">PCI\VEN_10DE&amp;DEV_25A0</code>).
                </p>
              </div>
            ) : (
              decodedHardware.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#232B3A] bg-[#0A0C10] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#6B7280]">
                        <span className="px-2 py-0.5 rounded bg-[#171C26] text-[#9CA3AF]">
                          {item.subsystem}
                        </span>
                        {item.vendorId && (
                          <span className="px-2 py-0.5 rounded bg-[#171C26] text-[#60A5FA]">
                            {item.deviceId ? `${item.vendorId}:${item.deviceId}` : item.vendorId}
                          </span>
                        )}
                        <span className="text-[#9CA3AF]">
                          Driver: <code className="text-[#34D399]">{item.kernelDriver}</code>
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#F3F4F6]">{item.deviceLabel}</h3>
                    </div>
                    <StatusIndicator status={item.status} />
                  </div>

                  <p className="text-xs text-[#9CA3AF] leading-relaxed">{item.guidance}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#171C26] text-xs">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#60A5FA] hover:underline"
                    >
                      {item.sourceLabel}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        askMentor(
                          `Analyze this decoded hardware entry for Linux driver support and Live USB checks:\n${item.rawLine}`,
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-[11px] text-[#F3F4F6] transition-colors"
                    >
                      <Sparkles className="w-3 h-3 text-[#60A5FA]" />
                      Ask Mentor
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Hardware Self-Check Guide */}
      <section
        aria-labelledby="self-check-heading"
        className="rounded-xl border border-[#354156] bg-[#11151C] p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#232B3A] pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase tracking-wider text-[#60A5FA]">
              Zero-Risk Pre-Install Verification
            </p>
            <h2 id="self-check-heading" className="text-2xl font-semibold text-[#F3F4F6]">
              4-Step Hardware Self-Check Guide
            </h2>
            <p className="text-sm text-[#9CA3AF] max-w-2xl">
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
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-[#F3F4F6] transition-colors shrink-0"
          >
            Ask Mentor About My Hardware
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SELF_CHECK_STEPS.map((step) => (
            <div
              key={step.step}
              className="rounded-lg border border-[#232B3A] bg-[#0A0C10] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#60A5FA]">STEP {step.step}</div>
                <h3 className="text-sm font-semibold text-[#F3F4F6]">{step.title}</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">{step.detail}</p>
              </div>
              <div className="rounded-md bg-[#11151C] border border-[#232B3A] px-3 py-2 flex items-center justify-between gap-2">
                <code className="text-[11px] font-mono text-[#34D399] break-all">
                  <Terminal className="w-3 h-3 inline mr-1.5 text-[#6B7280]" />
                  {step.command}
                </code>
                <button
                  type="button"
                  onClick={() => void copyCommand(step.command)}
                  className="p-1.5 rounded text-[#9CA3AF] hover:text-[#F3F4F6] shrink-0"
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

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9CA3AF]">
          <span>Checked your hardware and essential apps? Practice lspci in the sandbox or build your checklist.</span>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/terminal?run=${encodeURIComponent('lspci -nnk')}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#171C26] hover:bg-[#232B3A] border border-[#354156] text-[#F3F4F6] font-medium transition-colors"
            >
              <Terminal className="w-3.5 h-3.5 text-[#60A5FA]" />
              Try lspci in Sandbox
            </Link>
            <Link
              to="/migration"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium transition-colors"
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
