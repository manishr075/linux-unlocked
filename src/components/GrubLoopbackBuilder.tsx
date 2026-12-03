import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Terminal } from 'lucide-react';
import {
  generateGrubLoopbackEntry,
  GRUB_FAMILY_SPECS,
  type GrubDistroFamily,
} from '../engines/grubLoopback';

const FAMILY_ORDER: GrubDistroFamily[] = ['ubuntu-mint', 'fedora', 'debian-live', 'arch'];

/**
 * Interactive GRUB2 loopback generator & FAT32 staging pre-flight check for
 * installing Linux without a USB flash drive.
 */
export const GrubLoopbackBuilder: React.FC = () => {
  const [family, setFamily] = useState<GrubDistroFamily>('ubuntu-mint');
  const [isoFilename, setIsoFilename] = useState(GRUB_FAMILY_SPECS['ubuntu-mint'].defaultIso);
  const [partitionIndex, setPartitionIndex] = useState(4);
  const [copyToRam, setCopyToRam] = useState(true);
  const [copiedGrub, setCopiedGrub] = useState(false);

  const generated = useMemo(
    () => generateGrubLoopbackEntry({ family, isoFilename, partitionIndex, copyToRam }),
    [family, isoFilename, partitionIndex, copyToRam],
  );

  const selectFamily = (next: GrubDistroFamily) => {
    setFamily(next);
    setIsoFilename(GRUB_FAMILY_SPECS[next].defaultIso);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated.menuEntry);
      setCopiedGrub(true);
      setTimeout(() => setCopiedGrub(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts; ignore quietly
    }
  };

  return (
    <div
      className="mt-3 pt-4 border-t border-[#27272A] space-y-4"
      data-testid="grub-loopback-builder"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <div className="text-xs font-mono text-[#60A5FA] flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Interactive No-USB GRUB2 Loopback Config Generator</span>
          </div>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Generate an exact <code className="text-[#FAFAFA]">Grub2Win</code> /{' '}
            <code className="text-[#FAFAFA]">/etc/grub.d/40_custom</code> menuentry matched to your ISO family instead of guessing kernel paths.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-xs font-medium text-[#FAFAFA] transition-colors shrink-0 self-start sm:self-auto"
        >
          {copiedGrub ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedGrub ? 'Copied GRUB2 Entry' : 'Copy GRUB2 Entry'}
        </button>
      </div>

      {/* Distro Family Selector */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Target ISO kernel layout">
        {FAMILY_ORDER.map((id) => {
          const active = family === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => selectFamily(id)}
              aria-pressed={active}
              className={`px-2.5 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                active
                  ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                  : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {GRUB_FAMILY_SPECS[id].label}
            </button>
          );
        })}
      </div>

      {/* Inputs Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
        <label className="sm:col-span-6 space-y-1">
          <span className="block font-mono text-[11px] text-[#A1A1AA]">ISO path on staging partition</span>
          <input
            type="text"
            value={isoFilename}
            onChange={(e) => setIsoFilename(e.target.value)}
            spellCheck={false}
            aria-label="ISO file path for GRUB2 loopback"
            className="w-full px-3 py-1.5 rounded-md bg-[#101012] border border-[#27272A] focus:border-[#3B82F6] focus:outline-none font-mono text-xs text-[#FAFAFA]"
          />
        </label>

        <label className="sm:col-span-3 space-y-1">
          <span className="block font-mono text-[11px] text-[#A1A1AA]">GPT Partition # (gptN)</span>
          <input
            type="number"
            min={1}
            max={16}
            value={partitionIndex}
            onChange={(e) => setPartitionIndex(Number(e.target.value) || 4)}
            aria-label="GPT partition number"
            className="w-full px-3 py-1.5 rounded-md bg-[#101012] border border-[#27272A] focus:border-[#3B82F6] focus:outline-none font-mono text-xs text-[#FAFAFA] tabular-nums"
          />
        </label>

        <label className="sm:col-span-3 flex items-center gap-2 rounded-md border border-[#27272A] bg-[#101012] px-3 py-2 cursor-pointer self-end">
          <input
            type="checkbox"
            checked={copyToRam}
            onChange={(e) => setCopyToRam(e.target.checked)}
            className="accent-[#10B981]"
          />
          <span className="text-[11px] font-mono text-[#FAFAFA]">
            Enable <code className="text-[#34D399]">{generated.spec.ramArg}</code>
          </span>
        </label>
      </div>

      <pre
        data-testid="grub-loopback-output"
        className="rounded-md bg-[#101012] border border-[#27272A] p-3.5 text-[11px] font-mono text-[#D4D4D8] overflow-x-auto leading-relaxed"
      >
        {generated.menuEntry}
      </pre>

      <div className="flex items-start gap-2 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/5 px-3 py-2.5 text-[11px] text-[#A1A1AA] leading-relaxed">
        <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-[#FAFAFA]">Staging Note:</strong> {generated.spec.note}{' '}
          Remember that extracted <code className="text-[#34D399]">FAT32</code> partitions enforce a 4 GiB max file size—if your distro’s <code className="text-[#FAFAFA]">filesystem.squashfs</code> or ISO exceeds 4 GiB, keep the single <code className="text-[#FAFAFA]">.iso</code> on an NTFS partition with GRUB <code className="text-[#60A5FA]">loopback</code>, or split the image before staging.
        </div>
      </div>
    </div>
  );
};

