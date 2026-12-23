import { useSearchParams } from 'react-router-dom';
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Download,
  HardDrive,
  Printer,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { DISTRIBUTIONS } from '../data/distributions';
import { COMPATIBILITY_ENTRIES } from '../data/compatibility';
import {
  BACKUP_CHECKLIST_ITEMS,
  generateMigrationMarkdown,
  INSTALL_OPTIONS,
  MIGRATION_SOFTWARE_CATALOG,
  READINESS_CHECKLIST_ITEMS,
} from '../data/migration';
import type { MigrationPlanState } from '../types';
import { useAppStore } from '../store/AppStoreContext';
import { DistroEmblem } from '../components/SharedVisuals';
import { SafeMarkdown } from '../components/SafeMarkdown';
import { LiveUsbBootSimulator } from '../components/LiveUsbBootSimulator';
import { GrubLoopbackBuilder } from '../components/GrubLoopbackBuilder';
import { calculatePartitionPlan } from '../engines/grubLoopback';
import { postJsonOrSse } from '../utils/aiStream';

const STEP_LABELS = [
  { num: 1, short: 'OS & Goals' },
  { num: 2, short: 'Hardware' },
  { num: 3, short: 'Software' },
  { num: 4, short: 'Target Distro' },
  { num: 5, short: 'Backups' },
  { num: 6, short: 'Install Path' },
  { num: 7, short: 'Readiness' },
  { num: 8, short: 'Export & Audit' },
];

const OS_OPTIONS: MigrationPlanState['currentOs'][] = [
  'Windows 11',
  'Windows 10',
  'macOS',
  'ChromeOS',
  'Other Linux',
];

const WORKFLOW_OPTIONS: MigrationPlanState['primaryWorkflow'][] = [
  'Everyday & Office',
  'Software Development',
  'Creative & Media',
  'PC Gaming',
  'Older Hardware Revival',
];

const FORM_FACTORS: MigrationPlanState['hardwareFormFactor'][] = [
  'Laptop',
  'Desktop PC',
  'Mini PC / NUC',
];

const GPU_OPTIONS: MigrationPlanState['gpuVendor'][] = [
  'AMD Radeon',
  'Intel Integrated / Arc',
  'NVIDIA GeForce / RTX',
  'Apple Silicon / Unknown',
];

const WIFI_OPTIONS: MigrationPlanState['wifiChipset'][] = [
  'Intel AX / BE',
  'AMD / MediaTek',
  'Realtek / Broadcom',
  'Unsure',
];

export const MigrationPage: React.FC = () => {
  const {
    state,
    updateMigration,
    toggleBackupItem,
    toggleReadinessItem,
    resetMigration,
  } = useAppStore();
  const plan = state.migration;
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    const step = Number(params.get('step'));
    if (!STEP_LABELS.some(item => item.num === step)) return;
    updateMigration({ currentStep: step });
    const next = new URLSearchParams(params);
    next.delete('step');
    setParams(next, { replace: true });
  }, [params, setParams, updateMigration]);

  const [copiedMd, setCopiedMd] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [simMediaOverride, setSimMediaOverride] = useState<'usb' | 'partition' | null>(null);
  const [driveCapacityGb, setDriveCapacityGb] = useState<number>(512);
  const [linuxAllocGb, setLinuxAllocGb] = useState<number>(120);
  const effectiveSimMedia: 'usb' | 'partition' =
    simMediaOverride ?? (plan.installMethod === 'No-USB Partition Install' ? 'partition' : 'usb');

  const partitionPlan = useMemo(
    () => calculatePartitionPlan(driveCapacityGb, linuxAllocGb, plan.installMethod, plan.currentOs),
    [driveCapacityGb, linuxAllocGb, plan.installMethod, plan.currentOs],
  );

  const selectedDistro = useMemo(
    () => DISTRIBUTIONS.find((d) => d.id === plan.targetDistroId) ?? DISTRIBUTIONS[0],
    [plan.targetDistroId],
  );

  const selectedApps = useMemo(
    () => MIGRATION_SOFTWARE_CATALOG.filter((item) => plan.selectedSoftware.includes(item.id)),
    [plan.selectedSoftware],
  );

  const blockers = useMemo(
    () => selectedApps.filter((a) => a.linuxStatus === 'Blocker / Trade-off'),
    [selectedApps],
  );

  const backupsDone = BACKUP_CHECKLIST_ITEMS.filter((i) => plan.backupChecklist[i.id]).length;
  const readinessDone = READINESS_CHECKLIST_ITEMS.filter((i) => plan.readinessChecklist[i.id]).length;

  const markdownPreview = useMemo(() => generateMigrationMarkdown(plan), [plan]);

  const toggleSoftware = (id: string) => {
    const exists = plan.selectedSoftware.includes(id);
    const next = exists
      ? plan.selectedSoftware.filter((item) => item !== id)
      : [...plan.selectedSoftware, id];
    updateMigration({ selectedSoftware: next });
  };

  const setStep = (step: number) => {
    const clamped = Math.max(1, Math.min(8, step));
    updateMigration({ currentStep: clamped });
    requestAnimationFrame(() => {
      const content = document.getElementById('step-content');
      content?.focus({ preventScroll: true });
      content?.scrollIntoView({ block: 'start' });
    });
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdownPreview], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linux-migration-plan-${selectedDistro.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdownPreview);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleRunDeepAudit = async () => {
    setAuditLoading(true);
    setAuditError(null);
    setAuditResult('');
    try {
      const { text } = await postJsonOrSse(
        '/api/ai/analyze-migration',
        {
          planSummary: markdownPreview,
          plan: {
            currentOs: plan.currentOs,
            primaryWorkflow: plan.primaryWorkflow,
            hardwareFormFactor: plan.hardwareFormFactor,
            gpuVendor: plan.gpuVendor,
            wifiChipset: plan.wifiChipset,
            selectedSoftware: selectedApps.map((a) => `${a.name} (${a.linuxStatus})`),
            targetDistro: selectedDistro.name,
            installMethod: plan.installMethod,
            backupsCompleted: `${backupsDone}/${BACKUP_CHECKLIST_ITEMS.length}`,
            readinessCompleted: `${readinessDone}/${READINESS_CHECKLIST_ITEMS.length}`,
          },
        },
        {
          onDelta: (accumulated) => {
            setAuditResult(accumulated);
          },
        },
      );
      setAuditResult(text || '');
    } catch (err) {
      setAuditResult(null);
      setAuditError(err instanceof Error ? err.message : 'Unable to reach deep-thinking audit service.');
    } finally {
      setAuditLoading(false);
    }
  };

  const matchedCompatHints = useMemo(() => {
    const ids: string[] = [];
    if (plan.gpuVendor === 'NVIDIA GeForce / RTX') ids.push('comp-gpu-nvidia');
    if (plan.gpuVendor === 'AMD Radeon') ids.push('comp-gpu-amd');
    if (plan.gpuVendor === 'Intel Integrated / Arc') ids.push('comp-gpu-intel');
    if (plan.wifiChipset === 'Intel AX / BE') ids.push('comp-wifi-intel');
    if (plan.wifiChipset === 'Realtek / Broadcom') ids.push('comp-wifi-realtek');
    if (plan.currentOs.startsWith('Windows')) ids.push('comp-storage-intel-rst');
    return COMPATIBILITY_ENTRIES.filter((c) => ids.includes(c.id));
  }, [plan.gpuVendor, plan.wifiChipset, plan.currentOs]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-subtle pb-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-muted">
            8-Step Migration Planner · Saved Locally
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#FAFAFA]">
            Plan your switch to Linux
          </h1>
          <p className="text-sm text-userspace max-w-2xl leading-relaxed">
            Check your hardware, apps and backups. Compare install options and export your checklist.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => setStep(6)}
            className="px-3 py-1.5 rounded-md bg-elevated hover:bg-subtle border border-active text-xs font-medium text-[#FAFAFA] transition-colors"
          >
            Step 6: Partitions &amp; No-USB
          </button>
          <a
            href="#live-usb-lab"
            className="px-3 py-1.5 rounded-md bg-kernel hover:bg-[#2563EB] text-xs font-medium text-white transition-colors"
          >
            Boot Simulator (USB / FAT32)
          </a>
        </div>
      </header>

      {/* Mandatory Prominent Safety Warning Banner */}
      <aside
        aria-label="Migration safety warning"
        className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/8 px-4 py-3 flex items-start sm:items-center gap-3"
      >
        <ShieldAlert className="w-5 h-5 text-[#F59E0B] shrink-0" aria-hidden="true" />
        <p className="text-xs text-[#FAFAFA]/90 leading-relaxed">
          <strong className="text-[#F59E0B]">Safety First:</strong> Back up offline and unplug external backup drives + save your Windows BitLocker key before shrinking or formatting partitions. Test hardware via Live Session first.
        </p>
      </aside>

      {/* 8-Step Horizontal Stepper */}
      <nav
        aria-label="Migration planner steps"
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 print:hidden"
      >
        {STEP_LABELS.map((step) => {
          const active = plan.currentStep === step.num;
          const completed = step.num < plan.currentStep;
          return (
            <button
              key={step.num}
              type="button"
              onClick={() => setStep(step.num)}
              aria-current={active ? 'step' : undefined}
              className={`p-2.5 rounded-lg border text-left transition-colors ${
                active
                  ? 'bg-kernel border-kernel text-white'
                  : completed
                    ? 'bg-[#18181B] border-[#3F3F46] text-[#FAFAFA]'
                    : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:border-[#3F3F46]'
              }`}
            >
              <div className="text-[11px] font-mono">STEP 0{step.num}</div>
              <div className="text-xs font-medium truncate mt-0.5">{step.short}</div>
            </button>
          );
        })}
      </nav>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step Content Panel */}
        <section id="step-content" tabIndex={-1} aria-label="Current step" className="lg:col-span-8 rounded-lg border border-[#27272A] bg-[#101012] p-4 sm:p-8 space-y-6">
          {/* STEP 1 */}
          {plan.currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">STEP 01 OF 08</div>
                <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                  Current Operating System & Primary Goals
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Identify where you are migrating from so checklists include relevant steps (such as BitLocker or Fast Startup on Windows).
                </p>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-mono uppercase text-[#A1A1AA] block">
                  Current Operating System
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {OS_OPTIONS.map((os) => (
                    <button
                      key={os}
                      type="button"
                      onClick={() => updateMigration({ currentOs: os })}
                      aria-pressed={plan.currentOs === os}
                      className={`p-3 rounded-lg border text-left text-sm font-medium transition-colors ${
                        plan.currentOs === os
                          ? 'bg-kernel/15 border-kernel text-[#FAFAFA]'
                          : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:border-[#3F3F46]'
                      }`}
                    >
                      {os}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-mono uppercase text-[#A1A1AA] block">
                  Primary Daily Workflow
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WORKFLOW_OPTIONS.map((wf) => (
                    <button
                      key={wf}
                      type="button"
                      onClick={() => updateMigration({ primaryWorkflow: wf })}
                      aria-pressed={plan.primaryWorkflow === wf}
                      className={`p-3 rounded-lg border text-left text-sm font-medium transition-colors ${
                        plan.primaryWorkflow === wf
                          ? 'bg-kernel/15 border-kernel text-[#FAFAFA]'
                          : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:border-[#3F3F46]'
                      }`}
                    >
                      {wf}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {/* STEP 2 */}
          {plan.currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">STEP 02 OF 08</div>
                <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                  Hardware & Driver Profile
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Graphics and Wi-Fi chipsets account for the majority of first-day driver differences on Linux.
                </p>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-mono uppercase text-[#A1A1AA] block">Form Factor</legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {FORM_FACTORS.map((ff) => (
                    <button
                      key={ff}
                      type="button"
                      onClick={() => updateMigration({ hardwareFormFactor: ff })}
                      aria-pressed={plan.hardwareFormFactor === ff}
                      className={`p-3 rounded-lg border text-left text-sm font-medium transition-colors ${
                        plan.hardwareFormFactor === ff
                          ? 'bg-kernel/15 border-kernel text-[#FAFAFA]'
                          : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:border-[#3F3F46]'
                      }`}
                    >
                      {ff}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-mono uppercase text-[#A1A1AA] block">Graphics Processor (GPU)</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {GPU_OPTIONS.map((gpu) => (
                    <button
                      key={gpu}
                      type="button"
                      onClick={() => updateMigration({ gpuVendor: gpu })}
                      aria-pressed={plan.gpuVendor === gpu}
                      className={`p-3 rounded-lg border text-left text-sm font-medium transition-colors ${
                        plan.gpuVendor === gpu
                          ? 'bg-kernel/15 border-kernel text-[#FAFAFA]'
                          : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:border-[#3F3F46]'
                      }`}
                    >
                      {gpu}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-mono uppercase text-[#A1A1AA] block">Wi-Fi Chipset</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WIFI_OPTIONS.map((wifi) => (
                    <button
                      key={wifi}
                      type="button"
                      onClick={() => updateMigration({ wifiChipset: wifi })}
                      aria-pressed={plan.wifiChipset === wifi}
                      className={`p-3 rounded-lg border text-left text-sm font-medium transition-colors ${
                        plan.wifiChipset === wifi
                          ? 'bg-kernel/15 border-kernel text-[#FAFAFA]'
                          : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:border-[#3F3F46]'
                      }`}
                    >
                      {wifi}
                    </button>
                  ))}
                </div>
              </fieldset>

              {/* Contextual Hardware Advisory */}
              <div className="rounded-lg border border-[#3F3F46] bg-[#09090B] p-4 text-xs text-[#A1A1AA] space-y-1.5">
                <div className="font-mono text-[#60A5FA] uppercase">Hardware Advisory</div>
                {plan.gpuVendor === 'NVIDIA GeForce / RTX' && (
                  <p>
                    <strong className="text-[#FAFAFA]">NVIDIA note:</strong> Pop!_OS offers a dedicated NVIDIA ISO;
                    on Ubuntu/Mint use Additional Drivers, and on Fedora enable RPM Fusion for proprietary/open-kernel NVIDIA drivers.
                  </p>
                )}
                {plan.gpuVendor === 'Apple Silicon / Unknown' && (
                  <p>
                    <strong className="text-[#FAFAFA]">Apple Silicon note:</strong> Standard x86_64 Linux ISOs will not
                    boot on M1/M2/M3 Macs — investigate Fedora Asahi Remix or run ARM64 Linux inside a UTM virtual machine.
                  </p>
                )}
                {(plan.gpuVendor === 'AMD Radeon' || plan.gpuVendor === 'Intel Integrated / Arc') && (
                  <p>
                    <strong className="text-[#FAFAFA]">Open-source GPU advantage:</strong> AMD (<code className="font-mono">amdgpu</code>) and
                    Intel (<code className="font-mono">i915/xe</code>) drivers are built directly into the Linux kernel with zero manual installer required.
                  </p>
                )}
                {(plan.wifiChipset === 'Realtek / Broadcom' || plan.wifiChipset === 'Unsure') && (
                  <p>
                    <strong className="text-[#F59E0B]">Wi-Fi verification:</strong> Confirm Wi-Fi works inside your Live USB
                    session and have an Ethernet cable or phone USB tethering handy during installation if needed.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {plan.currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">STEP 03 OF 08</div>
                <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                  Software Inventory & Honest Trade-Off Review
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Check every tool category you rely on weekly. Real blockers (Adobe CC, Excel VBA macros, kernel anti-cheat) are flagged explicitly.
                </p>
              </div>

              <div className="space-y-3">
                {MIGRATION_SOFTWARE_CATALOG.map((item) => {
                  const checked = plan.selectedSoftware.includes(item.id);
                  const inputId = `mig-sw-${item.id}`;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-4 transition-colors ${
                        checked
                          ? 'bg-[#18181B] border-kernel'
                          : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSoftware(item.id)}
                          className="mt-1 accent-[#3B82F6]"
                        />
                        <label htmlFor={inputId} className="flex-1 space-y-1 cursor-pointer">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium text-[#FAFAFA]">{item.name}</span>
                            <span
                              className={`text-xs font-mono ${
                                item.linuxStatus === 'Blocker / Trade-off'
                                  ? 'text-[#F59E0B]'
                                  : item.linuxStatus === 'Native on Linux'
                                    ? 'text-[#34D399]'
                                    : 'text-[#60A5FA]'
                              }`}
                            >
                              {item.linuxStatus}
                            </span>
                          </div>
                          <div className="text-xs text-[#60A5FA]">
                            Linux path: {item.alternative}
                          </div>
                          <p className="text-xs text-[#A1A1AA] leading-relaxed">{item.honestNote}</p>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {plan.currentStep === 4 && (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">STEP 04 OF 08</div>
                <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                  Select Target Linux Distribution
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Pick the distribution you plan to test on a Live USB first. Your selection syncs with the Distribution Explorer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DISTRIBUTIONS.map((distro) => {
                  const selected = plan.targetDistroId === distro.id;
                  return (
                    <button
                      key={distro.id}
                      type="button"
                      onClick={() => updateMigration({ targetDistroId: distro.id })}
                      aria-pressed={selected}
                      className={`text-left p-4 rounded-lg border transition-colors space-y-2 ${
                        selected
                          ? 'bg-kernel/15 border-kernel'
                          : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <DistroEmblem id={distro.id} size={32} />
                        <div>
                          <div className="text-sm font-semibold text-[#FAFAFA]">{distro.name}</div>
                          <div className="text-[11px] font-mono text-[#A1A1AA]">
                            {distro.difficulty} · {distro.desktopEnvironments[0]}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed">{distro.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5 */}
          {plan.currentStep === 5 && (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">STEP 05 OF 08</div>
                <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                  Backup & Recovery Checklist ({backupsDone}/{BACKUP_CHECKLIST_ITEMS.length})
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Complete every critical safeguard before resizing partitions or running an OS installer.
                </p>
              </div>

              <div className="space-y-3">
                {BACKUP_CHECKLIST_ITEMS.map((item) => {
                  const checked = Boolean(plan.backupChecklist[item.id]);
                  const inputId = `mig-backup-${item.id}`;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-4 transition-colors ${
                        checked
                          ? 'bg-[#10B981]/10 border-[#10B981]/50'
                          : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBackupItem(item.id)}
                          className="mt-1 accent-[#10B981]"
                        />
                        <label htmlFor={inputId} className="flex-1 space-y-1 cursor-pointer">
                          <div className="text-sm font-medium text-[#FAFAFA] flex flex-wrap items-center gap-2">
                            <span>{item.title}</span>
                            {item.critical && (
                              <span className="text-[11px] font-mono text-[#F59E0B]">· CRITICAL</span>
                            )}
                          </div>
                          <p className="text-xs text-[#A1A1AA] leading-relaxed">{item.detail}</p>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 6 */}
          {plan.currentStep === 6 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#60A5FA]">STEP 06 OF 08</div>
                  <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                    Choose Your Installation Path
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                    No flash drive on hand? Choose the <strong>No-USB Partition Install</strong> method below alongside Live USB, VM, Dual Boot, or Clean Install.
                  </p>
                </div>
                {plan.installMethod !== 'No-USB Partition Install' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSimMediaOverride(null);
                      updateMigration({ installMethod: 'No-USB Partition Install' });
                    }}
                    className="px-3 py-1.5 rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-xs font-mono text-[#60A5FA] transition-colors shrink-0"
                  >
                    No USB? Use Partition Method
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {INSTALL_OPTIONS.map((opt) => {
                  const selected = plan.installMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSimMediaOverride(null);
                        updateMigration({ installMethod: opt.id });
                      }}
                      aria-pressed={selected}
                      className={`w-full text-left rounded-lg border p-5 space-y-2.5 transition-colors ${
                        selected
                          ? 'bg-kernel/15 border-kernel'
                          : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#FAFAFA]">{opt.title}</span>
                        <span
                          className={`text-xs font-mono ${
                            opt.riskLevel === 'Zero Disk Risk'
                              ? 'text-[#34D399]'
                              : opt.riskLevel === 'Low Risk'
                                ? 'text-[#60A5FA]'
                                : 'text-[#F59E0B]'
                          }`}
                        >
                          {opt.riskLevel}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA]">{opt.bestFor}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#27272A] text-xs">
                        <div>
                          <div className="font-mono text-[10px] uppercase text-[#34D399] mb-1">Advantages</div>
                          <ul className="space-y-1 text-[#A1A1AA]">
                            {opt.pros.map((p) => (
                              <li key={p}>• {p}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] uppercase text-[#F59E0B] mb-1">Watch Out For</div>
                          <ul className="space-y-1 text-[#A1A1AA]">
                            {opt.cons.map((c) => (
                              <li key={c}>• {c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Disk & Partition Layout Visualizer */}
              <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                  <span className="inline-flex items-center gap-1.5 text-[#60A5FA]">
                    <HardDrive className="w-3.5 h-3.5" />
                    Simulated Disk Layout ({plan.installMethod})
                  </span>
                  <div className="flex items-center gap-1.5" role="group" aria-label="SSD capacity">
                    {[256, 512, 1024, 2048].map((cap) => (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => setDriveCapacityGb(cap)}
                        aria-pressed={driveCapacityGb === cap}
                        className={`px-2 py-0.5 rounded border text-[11px] transition-colors ${
                          driveCapacityGb === cap
                            ? 'bg-kernel border-kernel text-white'
                            : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {cap >= 1024 ? `${cap / 1024} TB` : `${cap} GB`}
                      </button>
                    ))}
                  </div>
                </div>

                {(plan.installMethod === 'No-USB Partition Install' || plan.installMethod === 'Dual Boot') && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-3 py-2.5 rounded-md bg-[#101012] border border-[#27272A] text-xs font-mono">
                    <label htmlFor="linux-alloc-slider" className="text-[#A1A1AA] whitespace-nowrap">
                      Linux Target Slice: <span className="text-[#60A5FA] tabular-nums">{partitionPlan.effectiveLinuxGb} GiB</span>
                    </label>
                    <input
                      id="linux-alloc-slider"
                      type="range"
                      min={32}
                      max={Math.max(40, driveCapacityGb - 64)}
                      step={8}
                      value={partitionPlan.effectiveLinuxGb}
                      onChange={(e) => setLinuxAllocGb(Number(e.target.value))}
                      className="w-full accent-[#3B82F6] h-1.5 bg-[#18181B] rounded-lg cursor-pointer"
                    />
                    <span className="text-[11px] text-[#8F8F99] whitespace-nowrap tabular-nums">
                      {plan.currentOs}: {partitionPlan.remainingSourceGb} GiB
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap sm:flex-nowrap gap-2 text-[11px] font-mono">
                  {partitionPlan.rows.map((row) => {
                    const toneCls =
                      row.tone === 'amber'
                        ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]'
                        : row.tone === 'emerald'
                          ? 'border-[#10B981]/50 bg-[#10B981]/10 text-[#34D399]'
                          : row.tone === 'blue'
                            ? 'border-kernel/50 bg-kernel/15 text-[#60A5FA]'
                            : row.tone === 'purple'
                              ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#A78BFA]'
                              : 'border-[#27272A] bg-[#101012] text-[#A1A1AA]';
                    return (
                      <div
                        key={row.device + row.mountOrLabel}
                        style={{ flexGrow: row.percentWidth }}
                        className={`min-w-[110px] p-2.5 rounded border ${toneCls}`}
                      >
                        <div className="truncate font-medium">{row.mountOrLabel}</div>
                        <div className="text-[10px] opacity-85 mt-0.5 tabular-nums">
                          {row.filesystem} · {row.sizeGb}G
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Live Partition Format Safety Matrix */}
                <div className="overflow-x-auto rounded-md border border-[#27272A] bg-[#101012]">
                  <table className="w-full text-left border-collapse text-[11px] font-mono">
                    <thead>
                      <tr className="border-b border-[#27272A] text-[#8F8F99] bg-[#0C0C0F]">
                        <th className="py-2 px-3 font-medium">Partition</th>
                        <th className="py-2 px-3 font-medium">Role / Mount</th>
                        <th className="py-2 px-3 font-medium">Size</th>
                        <th className="py-2 px-3 font-medium text-right">Installer Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#27272A]">
                      {partitionPlan.rows.map((row) => (
                        <tr key={`row-${row.device}-${row.mountOrLabel}`}>
                          <td className="py-2 px-3 text-[#FAFAFA] whitespace-nowrap">{row.device}</td>
                          <td className="py-2 px-3 text-[#A1A1AA]">{row.mountOrLabel}</td>
                          <td className="py-2 px-3 text-[#A1A1AA] tabular-nums whitespace-nowrap">{row.sizeGb} GiB</td>
                          <td
                            className={`py-2 px-3 text-right whitespace-nowrap ${
                              row.action === 'FORMAT -> LINUX TARGET'
                                ? 'text-[#60A5FA]'
                                : row.action === 'NO FORMAT (SOURCE)'
                                  ? 'text-[#34D399]'
                                  : 'text-[#F59E0B]'
                            }`}
                          >
                            {row.action}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {plan.installMethod === 'No-USB Partition Install' && (
                  <div className="mt-2 pt-3 border-t border-[#27272A] space-y-2 text-xs text-[#A1A1AA]">
                    <div className="font-mono text-[11px] uppercase text-[#10B981]">
                      5-Step No-USB Partition &amp; Formatting Sequence
                    </div>
                    <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li>
                        <strong className="text-[#FAFAFA]">Shrink source drive safely:</strong> Disable Fast Startup (<code className="text-[#60A5FA]">powercfg /h off</code>), suspend BitLocker, then shrink volume in <code className="text-[#60A5FA]">diskmgmt.msc</code> or <code className="text-[#60A5FA]">GParted</code> to free ~10 GB staging + {partitionPlan.effectiveLinuxGb}+ GB Linux space.
                      </li>
                      <li>
                        <strong className="text-[#FAFAFA]">Format staging partition as FAT32:</strong> Create a simple 10 GB <code className="text-[#34D399]">FAT32</code> partition (<code className="text-[#60A5FA]">LIVE_ISO</code>) so UEFI firmware reads EFI boot files natively.
                      </li>
                      <li>
                        <strong className="text-[#FAFAFA]">Stage verified ISO:</strong> Check SHA-256, then extract ISO files to <code className="text-[#60A5FA]">LIVE_ISO</code> or add the generated <code className="text-[#60A5FA]">Grub2Win</code> / GRUB loopback entry below.
                      </li>
                      <li>
                        <strong className="text-[#FAFAFA]">Boot UEFI path &amp; format Linux target:</strong> Pick <code className="text-[#60A5FA]">\EFI\BOOT\BOOTX64.EFI</code> via UEFI Boot Menu (&ldquo;Boot From File&rdquo;) or GRUB. Format <em>only</em> <code className="text-[#60A5FA]">nvme0n1p5</code> as <code className="text-[#60A5FA]">ext4</code>/<code className="text-[#60A5FA]">Btrfs</code>—never delete <code className="text-[#34D399]">LIVE_ISO</code> while booted from it.
                      </li>
                      <li>
                        <strong className="text-[#FAFAFA]">Reclaim staging partition later:</strong> Once booted into installed Linux, verify dual-boot entries and delete/reclaim the 10 GB <code className="text-[#34D399]">LIVE_ISO</code> partition cleanly.
                      </li>
                    </ol>
                    <GrubLoopbackBuilder />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 7 */}
          {plan.currentStep === 7 && (
            <div className="space-y-5">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">STEP 07 OF 08</div>
                <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                  Pre-Install Readiness Checklist ({readinessDone}/{READINESS_CHECKLIST_ITEMS.length})
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Final pre-flight confirmation before booting your installation USB or internal FAT32 partition.
                </p>
              </div>

              <div className="space-y-3">
                {READINESS_CHECKLIST_ITEMS.map((item) => {
                  const checked = Boolean(plan.readinessChecklist[item.id]);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#10B981]/10 border-[#10B981]/50'
                          : 'bg-[#09090B] border-[#27272A] hover:border-[#3F3F46]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleReadinessItem(item.id)}
                        className="mt-1 accent-[#10B981]"
                      />
                      <span className="text-xs sm:text-sm text-[#FAFAFA] leading-relaxed">
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 8 */}
          {plan.currentStep === 8 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-[#60A5FA]">STEP 08 OF 08</div>
                  <h2 className="text-xl font-semibold text-[#FAFAFA] mt-1">
                    Personal Migration Plan & Export
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                    Save this checklist offline or run a deep-thinking AI risk audit on your exact hardware and software profile.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-kernel hover:bg-[#2563EB] text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .md
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyMarkdown()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-[#FAFAFA] transition-colors"
                  >
                    {copiedMd ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMd ? 'Copied' : 'Copy Markdown'}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-[#FAFAFA] transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Plan
                  </button>
                </div>
              </div>

              {/* Deep-Thinking AI Migration Audit */}
              <div className="rounded-lg border border-[#8B5CF6]/40 bg-[#09090B] p-5 space-y-3 print:hidden">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-[#A78BFA] flex items-center gap-1.5">
                      <Brain className="w-3.5 h-3.5" />
                      Deep Thinking Audit · gemini-4-hydrogen (HIGH Reasoning)
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-1">
                      Analyze your exact OS, GPU, Wi-Fi, software blockers, and backup readiness for overlooked edge cases.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={auditLoading}
                    onClick={() => void handleRunDeepAudit()}
                    className="px-4 py-2 text-xs font-medium rounded-md bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 text-white transition-colors shrink-0"
                  >
                    {auditLoading ? 'Auditing Migration Plan...' : 'Run Deep-Thinking Audit'}
                  </button>
                </div>

                {auditResult !== null && (
                  <div className="mt-3 p-4 rounded-md bg-[#101012] border border-[#27272A] text-xs sm:text-sm text-[#FAFAFA] leading-relaxed">
                    {auditResult ? (
                      <SafeMarkdown content={auditResult} />
                    ) : (
                      <span className="font-mono text-xs text-[#A1A1AA]">
                        Streaming deep hardware & migration audit...
                      </span>
                    )}
                  </div>
                )}
                {auditError && (
                  <div className="p-3 rounded-md bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-xs text-[#F59E0B]">
                    {auditError}
                  </div>
                )}
              </div>

              {/* Markdown Preview */}
              <div className="space-y-2">
                <div className="text-xs font-mono uppercase text-[#8F8F99]">
                  Exportable Markdown Checklist Preview
                </div>
                <pre className="p-4 rounded-lg bg-[#09090B] border border-[#27272A] text-xs font-mono text-[#FAFAFA] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {markdownPreview}
                </pre>
              </div>
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="flex items-center justify-between pt-5 border-t border-[#27272A] print:hidden">
            <button
              type="button"
              onClick={() => setStep(plan.currentStep - 1)}
              disabled={plan.currentStep === 1}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#09090B] border border-[#27272A] text-[#FAFAFA] hover:bg-[#18181B] disabled:opacity-40 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous Step
            </button>
            <span className="text-xs font-mono text-[#8F8F99]">
              Step {plan.currentStep} of 8
            </span>
            <button
              type="button"
              onClick={() => setStep(plan.currentStep + 1)}
              disabled={plan.currentStep === 8}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-kernel hover:bg-[#2563EB] disabled:opacity-40 text-white transition-colors"
            >
              Next Step
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Live Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
              <h3 className="text-sm font-semibold text-[#FAFAFA]">Live Plan Summary</h3>
              <span className="text-[11px] font-mono text-[#60A5FA]">AUTO-SAVED</span>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#8F8F99]">Current OS</dt>
                <dd className="text-[#FAFAFA] font-medium text-right">{plan.currentOs}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8F8F99]">Workflow</dt>
                <dd className="text-[#FAFAFA] font-medium text-right">{plan.primaryWorkflow}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8F8F99]">Hardware</dt>
                <dd className="text-[#FAFAFA] text-right">
                  {plan.hardwareFormFactor} · {plan.gpuVendor}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8F8F99]">Wi-Fi</dt>
                <dd className="text-[#FAFAFA] text-right">{plan.wifiChipset}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8F8F99]">Target Distro</dt>
                <dd className="text-[#60A5FA] font-semibold text-right">{selectedDistro.name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8F8F99]">Install Path</dt>
                <dd className="text-[#FAFAFA] text-right">{plan.installMethod}</dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#27272A] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Flagged Blockers</span>
                <span className={`font-mono ${blockers.length > 0 ? 'text-[#F59E0B]' : 'text-[#34D399]'}`}>
                  {blockers.length > 0 ? `${blockers.length} flagged` : '0 flagged'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Backups Verified</span>
                <span className="font-mono text-[#FAFAFA]">
                  {backupsDone} / {BACKUP_CHECKLIST_ITEMS.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Readiness Checks</span>
                <span className="font-mono text-[#FAFAFA]">
                  {readinessDone} / {READINESS_CHECKLIST_ITEMS.length}
                </span>
              </div>
            </div>

            {blockers.length > 0 && (
              <div className="rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/40 p-3 text-xs text-[#F59E0B] space-y-1">
                <div className="font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Blocker Reminder
                </div>
                <p className="text-[#FAFAFA]/85">
                  You selected {blockers.map((b) => b.category).join(', ')} tools with real Linux trade-offs. Consider Dual Boot or Live USB testing before wiping {plan.currentOs}.
                </p>
              </div>
            )}

            {matchedCompatHints.length > 0 && (
              <div className="pt-3 border-t border-[#27272A] space-y-2 text-xs">
                <div className="font-mono text-[11px] uppercase text-[#60A5FA]">
                  Matched Hardware Evidence
                </div>
                {matchedCompatHints.slice(0, 3).map((item) => (
                  <div key={item.id} className="rounded bg-[#09090B] border border-[#27272A] p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#FAFAFA] truncate">{item.category}</span>
                      <span
                        className={`font-mono text-[10px] shrink-0 ${
                          item.status === 'Verified compatible'
                            ? 'text-[#34D399]'
                            : item.status === 'Reported compatible'
                              ? 'text-[#60A5FA]'
                              : 'text-[#F59E0B]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA] leading-relaxed">{item.notes}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2 print:hidden">
              {plan.currentStep !== 8 && (
                <button
                  type="button"
                  onClick={() => setStep(8)}
                  className="w-full py-2 text-xs font-medium rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-[#FAFAFA] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                  Jump to Export & Deep Audit
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full py-2 text-xs font-medium rounded-md bg-[#09090B] hover:bg-[#18181B] border border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Migration Plan
                </button>
              ) : (
                <div className="rounded-md border border-[#EF4444]/50 bg-[#EF4444]/10 p-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#FCA5A5]">Reset all 8 steps?</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        resetMigration();
                        setAuditResult(null);
                        setConfirmReset(false);
                      }}
                      className="px-2.5 py-1 rounded bg-[#EF4444] text-white font-medium"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2 py-1 rounded bg-[#18181B] text-[#FAFAFA]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Interactive UEFI & Live Media Boot Simulator */}
      <LiveUsbBootSimulator
        defaultWindowsUser={plan.currentOs.startsWith('Windows')}
        controlledMediaSource={effectiveSimMedia}
        onMediaSourceChange={setSimMediaOverride}
      />
    </div>
  );
};
