import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Monitor, RotateCcw, Terminal as TerminalIcon } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import {
  autocompleteInput,
  GUIDED_TUTORIAL_STEPS,
  INTERMEDIATE_MISSIONS,
  TERMINAL_COMMANDS_LIST,
} from '../engines/vfs';
import type { CommandBreakdown } from '../types';
import { QuickAiExplainButton } from '../components/SharedVisuals';
import { scrollIntoViewRespectingMotion } from '../utils/motionPrefs';

interface TranscriptEntry {
  id: string;
  cwd: string;
  command: string;
  output: string[];
  error?: boolean;
}

const QUICK_CHIPS = [
  'fastfetch',
  'pwd',
  'ls -la',
  'cat /etc/os-release | grep NAME',
  'lspci -nnk | grep amdgpu',
  'apt search obs',
  'systemctl status pipewire',
  'dmesg | head -n 4',
  'mkdir lab',
  'echo "Linux unlocked" > lab/note.txt',
  'tree',
  'uname -a',
  'help',
];

export const TerminalPage: React.FC = () => {
  const { state, vfs, cwd, terminalHistory, runCommand } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const [missionTrack, setMissionTrack] = useState<'beginner' | 'intermediate'>('beginner');
  const [permBits, setPermBits] = useState<[number, number, number]>([7, 5, 5]);
  const octalMode = permBits.join('');
  const symbolicMode = permBits
    .map((v) => `${v & 4 ? 'r' : '-'}${v & 2 ? 'w' : '-'}${v & 1 ? 'x' : '-'}`)
    .join('');
  const togglePermBit = (groupIdx: 0 | 1 | 2, bit: 4 | 2 | 1) => {
    setPermBits((prev) => {
      const next: [number, number, number] = [...prev];
      next[groupIdx] = next[groupIdx] ^ bit;
      return next;
    });
  };
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([
    {
      id: 'init-banner',
      cwd: '/home/learner',
      command: 'cat welcome.txt',
      output: [
        'Welcome to Linux Unlocked (Safe In-Memory Virtual Filesystem).',
        'Supports pipes (|), && chaining, grep, fastfetch, lspci, lsblk, and Tab completion.',
      ],
    },
  ]);
  const [lastBreakdown, setLastBreakdown] = useState<CommandBreakdown>({
    raw: 'cat welcome.txt',
    command: 'cat',
    flags: [],
    args: ['welcome.txt'],
    summary: 'Reads and prints the complete contents of one or more text files.',
    safetyNote: 'Read-only command.',
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollIntoViewRespectingMotion(endRef.current);
  }, [transcript]);

  const execute = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const prevCwd = cwd;
    const res = runCommand(clean);
    setLastBreakdown(res.breakdown);
    setHistoryIdx(null);
    setInput('');

    if (res.clear) {
      setTranscript([]);
      return;
    }

    setTranscript((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        cwd: prevCwd,
        command: clean,
        output: res.output,
        error: res.error,
      },
    ]);
  };

  // Support deep link from Global Search / Hardware Viewer (?run=...) reactively
  useEffect(() => {
    const runParam = searchParams.get('run');
    if (!runParam) return;
    const t = window.setTimeout(() => {
      setSearchParams({}, { replace: true });
      execute(runParam);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      setInput((curr) => autocompleteInput(curr, vfs, cwd));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (terminalHistory.length === 0) return;
      const nextIdx =
        historyIdx === null ? terminalHistory.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInput(terminalHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === null) return;
      if (historyIdx >= terminalHistory.length - 1) {
        setHistoryIdx(null);
        setInput('');
      } else {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInput(terminalHistory[nextIdx]);
      }
    }
  };

  const completedStepsCount = state.completedTutorialSteps.length;
  const completedMissions = state.completedMissionIds ?? [];
  const activeSteps =
    missionTrack === 'beginner' ? GUIDED_TUTORIAL_STEPS : INTERMEDIATE_MISSIONS;
  const activeCompletedIds =
    missionTrack === 'beginner' ? state.completedTutorialSteps : completedMissions;
  const activeDoneCount = activeSteps.filter((step) => activeCompletedIds.includes(step.id)).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Header & Safety Disclosure */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#27272A]">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-[#71717A]">
            Safe In-Memory Browser Sandbox · {TERMINAL_COMMANDS_LIST.length} POSIX, Package &amp; Hardware Commands
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#FAFAFA]">
            Terminal Playground
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Practice navigation, file creation, redirection (<code className="text-[#60A5FA]">&gt;</code>,{' '}
            <code className="text-[#60A5FA]">&gt;&gt;</code>), and inspection safely inside a
            browser-only Virtual Filesystem with zero host shell access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => execute('reset')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] border border-[#3F3F46] text-xs font-medium text-[#FAFAFA] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sandbox
          </button>
          <Link
            to="/experience"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-medium text-white whitespace-nowrap"
          >
            <Monitor className="w-3.5 h-3.5" />
            Open Desktop Simulator
          </Link>
        </div>
      </div>

      {/* Main Split: Terminal Emulator + Live Breakdown & Guided Tutorial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Terminal */}
        <div className="lg:col-span-7 space-y-4">
          {/* Clickable Command Chips */}
          <div className="flex flex-wrap gap-1.5" aria-label="Quick command suggestions">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => execute(chip)}
                className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-[#101012] hover:bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] text-[#60A5FA] transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Terminal Window */}
          <div
            className="rounded-lg border border-[#3F3F46] bg-[#09090B] overflow-hidden shadow-2xl"
            onClick={() => inputRef.current?.focus()}
          >
            <div className="px-4 py-2.5 bg-[#101012] border-b border-[#27272A] flex items-center justify-between text-xs font-mono text-[#A1A1AA]">
              <span className="flex items-center gap-2">
                <TerminalIcon className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>learner@linux-unlocked:{cwd}</span>
              </span>
              <span className="text-[11px] text-[#71717A]">Tab autocomplete · ↑/↓ history</span>
            </div>

            <div
              className="p-4 h-[410px] overflow-y-auto font-mono text-xs sm:text-[13px] space-y-3"
              data-testid="terminal-output"
            >
              {transcript.map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="text-[#60A5FA]">
                    <span className="text-[#10B981]">learner@sandbox</span>:
                    <span className="text-[#A78BFA]">{item.cwd}</span>$ {item.command}
                  </div>
                  {item.output.map((line, i) => (
                    <div
                      key={i}
                      className={`whitespace-pre-wrap leading-relaxed ${
                        item.error ? 'text-[#F59E0B]' : 'text-[#FAFAFA]'
                      }`}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                execute(input);
              }}
              className="px-4 py-3 border-t border-[#27272A] bg-[#101012] flex items-center gap-2 font-mono text-xs sm:text-[13px]"
            >
              <span className="text-[#10B981] shrink-0">learner@sandbox:</span>
              <span className="text-[#A78BFA] shrink-0">{cwd}$</span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
                spellCheck={false}
                placeholder="Type a command (e.g. ls -la)"
                aria-label="Terminal command input"
                className="flex-1 bg-transparent text-[#FAFAFA] placeholder-[#71717A] focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-sans text-xs font-medium shrink-0"
              >
                Run
              </button>
            </form>
          </div>

          {/* Supported Commands Strip */}
          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-4 space-y-2">
            <div className="text-xs font-mono text-[#71717A]">
              All {TERMINAL_COMMANDS_LIST.length} Supported Safe Sandbox Commands (Click for usage)
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {TERMINAL_COMMANDS_LIST.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => execute(`help ${cmd}`)}
                  className="px-2 py-1 rounded bg-[#09090B] border border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46]"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive chmod Visual Permission Calculator */}
          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#FAFAFA]">
                  Visual POSIX Permission (<code className="text-[#60A5FA]">chmod</code>) Matrix
                </div>
                <p className="text-[11px] text-[#A1A1AA]">
                  Toggle Owner / Group / Others bits to see why Linux permissions map to octal digits.
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="px-2 py-1 rounded bg-[#09090B] border border-[#27272A] text-[#34D399]">
                  -{symbolicMode}
                </span>
                <button
                  type="button"
                  onClick={() => execute(`chmod ${octalMode} projects/check-usb.sh`)}
                  className="px-2.5 py-1 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-sans font-medium"
                >
                  Run chmod {octalMode} projects/check-usb.sh
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['Owner (u)', 'Group (g)', 'Others (o)'] as const).map((label, gi) => {
                const idx = gi as 0 | 1 | 2;
                const val = permBits[idx];
                return (
                  <div
                    key={label}
                    className="rounded-lg bg-[#09090B] border border-[#27272A] p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#A1A1AA]">
                      <span>{label}</span>
                      <span className="text-[#60A5FA] font-semibold">{val}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          [4, 'r'],
                          [2, 'w'],
                          [1, 'x'],
                        ] as const
                      ).map(([bit, ch]) => {
                        const on = (val & bit) !== 0;
                        return (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => togglePermBit(idx, bit)}
                            aria-pressed={on}
                            className={`flex-1 py-1 rounded font-mono text-[11px] border transition-colors ${
                              on
                                ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#60A5FA]'
                                : 'bg-[#101012] border-[#27272A] text-[#71717A]'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Command Breakdown + 6-Step Auto-Verifying Tutorial */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Command Breakdown */}
          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-[#FAFAFA]">
                Live Command Breakdown
              </h2>
              <span className="text-xs font-mono text-[#60A5FA]">{lastBreakdown.command || 'idle'}</span>
            </div>

            <div className="rounded-md bg-[#09090B] border border-[#27272A] px-3 py-2 font-mono text-xs text-[#FAFAFA] overflow-x-auto">
              $ {lastBreakdown.raw || '(waiting for input)'}
            </div>

            <dl className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded bg-[#09090B] border border-[#27272A]">
                <dt className="text-[#71717A] text-[10px]">Command</dt>
                <dd className="text-[#60A5FA] mt-0.5 truncate">{lastBreakdown.command || '—'}</dd>
              </div>
              <div className="p-2.5 rounded bg-[#09090B] border border-[#27272A]">
                <dt className="text-[#71717A] text-[10px]">Flags</dt>
                <dd className="text-[#A78BFA] mt-0.5 truncate">
                  {lastBreakdown.flags.length > 0 ? lastBreakdown.flags.join(' ') : 'none'}
                </dd>
              </div>
              <div className="p-2.5 rounded bg-[#09090B] border border-[#27272A]">
                <dt className="text-[#71717A] text-[10px]">Arguments</dt>
                <dd className="text-[#10B981] mt-0.5 truncate">
                  {lastBreakdown.args.length > 0 ? lastBreakdown.args.join(' ') : 'none'}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-[#A1A1AA] leading-relaxed">{lastBreakdown.summary}</p>
            <p className="text-[11px] font-mono text-[#71717A]">{lastBreakdown.safetyNote}</p>

            {lastBreakdown.raw && (
              <QuickAiExplainButton
                topic={`Linux shell command: ${lastBreakdown.raw}`}
                depth="beginner"
                label="Explain This Command with AI"
              />
            )}
          </div>

          {/* Guided Tutorial & Intermediate Missions */}
          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-semibold text-base text-[#FAFAFA]">
                {missionTrack === 'beginner' ? '6-Step Guided Tutorial' : '4 Intermediate Missions'}
              </h2>
              <span className="text-xs font-mono text-[#10B981] tabular-nums">
                {activeDoneCount} / {activeSteps.length} done
              </span>
            </div>

            <div
              className="inline-flex rounded-lg border border-[#27272A] bg-[#09090B] p-0.5 text-xs"
              role="tablist"
              aria-label="Terminal mission difficulty"
            >
              <button
                type="button"
                role="tab"
                aria-selected={missionTrack === 'beginner'}
                onClick={() => setMissionTrack('beginner')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  missionTrack === 'beginner'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Beginner ({completedStepsCount}/{GUIDED_TUTORIAL_STEPS.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={missionTrack === 'intermediate'}
                onClick={() => setMissionTrack('intermediate')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  missionTrack === 'intermediate'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                Intermediate ({completedMissions.length}/{INTERMEDIATE_MISSIONS.length})
              </button>
            </div>

            <ol className="space-y-2.5">
              {activeSteps.map((step) => {
                const done = activeCompletedIds.includes(step.id);
                return (
                  <li
                    key={step.id}
                    className={`p-3 rounded-lg border transition-colors ${
                      done
                        ? 'bg-[#10B981]/10 border-[#10B981]/40'
                        : 'bg-[#09090B] border-[#27272A]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#3F3F46] shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="text-xs font-semibold text-[#FAFAFA]">
                            {step.number}. {step.title}
                          </div>
                          <p className="text-[11px] text-[#A1A1AA] mt-0.5">{step.instruction}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => execute(step.hintCommand)}
                        className="px-2 py-1 rounded bg-[#18181B] hover:bg-[#27272A] font-mono text-[10px] text-[#60A5FA] whitespace-nowrap shrink-0"
                      >
                        Try
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
