import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Monitor, RotateCcw, Terminal as TerminalIcon } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import {
  GUIDED_TUTORIAL_STEPS,
  INTERMEDIATE_MISSIONS,
  TERMINAL_COMMANDS_LIST,
  TERMINAL_COMMAND_DOCS,
} from '../engines/vfs';
import { WINDOWS_TO_LINUX_TRANSLATOR } from '../data/appTranslator';
import { COMPONENT_SANDBOX_PROBES } from '../data/hardware';
import { lessonChecks } from '../data/lessonChecks';
import type { CommandBreakdown } from '../types';
import { QuickAiExplainButton } from '../components/SharedVisuals';
import { shellPath, useShellInput } from '../components/useShellInput';

interface TranscriptEntry {
  id: string;
  cwd: string;
  command: string;
  output: string[];
  error?: boolean;
}

// Links may run the site's own read-only examples. Other URL text stays editable
// until the learner explicitly submits it, including commands that change the VFS.
const linkedExamples = new Set([
  'cat welcome.txt',
  'lspci -nnk',
  ...TERMINAL_COMMANDS_LIST.map((name) => 'help ' + name),
  ...Object.values(lessonChecks).map((check) => check.command),
  ...Object.values(COMPONENT_SANDBOX_PROBES),
  ...WINDOWS_TO_LINUX_TRANSLATOR.map((entry) => entry.runnableInSandbox).filter(Boolean),
]);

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
  const { state, cwd, runCommand } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const { input, edit, onKeyDown } = useShellInput();
  const [referenceQuery, setReferenceQuery] = useState('');
  const searchTerms = referenceQuery.trim().toLowerCase().split(/\s+/);
  const matches = TERMINAL_COMMANDS_LIST.filter((name) => {
    const { description, usage } = TERMINAL_COMMAND_DOCS[name];
    const keywords = (name + ' ' + description + ' ' + usage).toLowerCase();
    return searchTerms.every((term) => keywords.includes(term));
  });
  const [showCommands, setShowCommands] = useState(false);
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
        'Welcome to Linux Unlocked.',
        'Try pwd to see where you are, or ls to list your files.',
      ],
    },
  ]);
  const [lastBreakdown, setLastBreakdown] = useState<CommandBreakdown>({
    raw: 'cat welcome.txt',
    command: 'cat',
    flags: [],
    args: ['welcome.txt'],
    summary: TERMINAL_COMMAND_DOCS.cat.description,
    safetyNote: 'Read-only command.',
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [transcript]);

  const execute = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const prevCwd = cwd;
    const res = runCommand(clean);
    setLastBreakdown(res.breakdown);
    edit('');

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
      if (linkedExamples.has(runParam)) execute(runParam);
      else edit(runParam);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const runExample = (command: string) => {
    execute(command);
    outputRef.current?.scrollIntoView({ block: 'nearest' });
  };

  const completedStepsCount = state.completedTutorialSteps.length;
  const completedMissions = state.completedMissionIds ?? [];
  const activeSteps =
    missionTrack === 'beginner' ? GUIDED_TUTORIAL_STEPS : INTERMEDIATE_MISSIONS;
  const activeCompletedIds =
    missionTrack === 'beginner' ? state.completedTutorialSteps : completedMissions;
  const nextTask = activeSteps.find((step) => !activeCompletedIds.includes(step.id));
  const activeDoneCount = activeSteps.filter((step) => activeCompletedIds.includes(step.id)).length;

  return (
    <div className="site-width work-page py-10 space-y-6">
      {/* Header & Safety Disclosure */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="page-intro">
          <div>
            <div className="reader-tag">02 / Command line</div>
            <h1>Terminal playground</h1>
            <p>Practice {TERMINAL_COMMANDS_LIST.length} commands in a simulation. Your computer’s files stay untouched.</p>
            <Link className="inline-link mt-3" to="/try">Open the live Linux desktop ↗</Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { if (window.confirm('Reset all simulated files? This also resets files in the desktop simulator.')) execute('reset'); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-subtle border border-active text-xs font-medium text-paper whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset sandbox
          </button>
          <Link
            to="/experience"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-kernel hover:bg-[#d3ff8f] text-xs font-medium text-ink whitespace-nowrap"
          >
            <Monitor className="w-3.5 h-3.5" />
            Try desktop
          </Link>
        </div>
      </div>

      {/* Main Split: Terminal Emulator + Live Breakdown & Guided Tutorial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Terminal */}
        <div className="lg:col-span-7 min-w-0 space-y-4">
          {/* Terminal Window */}
          <div
            className="rounded-2xl border border-active bg-canvas overflow-hidden focus-within:border-kernel shadow-lg"
            onClick={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus(); }}
          >
            <div className="px-4 py-2.5 bg-surface border-b border-subtle flex items-center justify-between text-xs font-mono text-userspace">
              <span className="flex items-center gap-2 min-w-0">
                <TerminalIcon className="w-3.5 h-3.5 text-kernel-light" />
                <span className="truncate">learner@linux:{shellPath(cwd)}</span>
              </span>
              <span className="hidden sm:block text-[11px] text-muted shrink-0">Tab autocomplete · ↑/↓ history</span>
            </div>

            <div
              className="p-4 h-[clamp(230px,36dvh,370px)] overflow-y-auto font-mono text-[13px] sm:text-sm space-y-3 [overflow-wrap:anywhere]"
              ref={outputRef}
              role="log" aria-label="Terminal output"
              data-testid="terminal-output"
            >
              {transcript.map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="text-kernel-light">
                    <span className="text-[#10B981]">learner@linux</span>:
                    <span className="text-[#A78BFA]">{shellPath(item.cwd)}</span>$ {item.command}
                  </div>
                  {item.output.map((line, i) => (
                    <div
                      key={i}
                      className={`whitespace-pre-wrap leading-relaxed ${
                        item.error ? 'text-[#F59E0B]' : 'text-paper'
                      }`}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                execute(input);
              }}
              className="px-3 py-2.5 border-t border-subtle bg-surface flex items-center gap-2 font-mono text-sm"
            >
              <span className="hidden sm:block text-emerald-300 shrink-0">learner@linux:</span>
              <span className="text-[#A78BFA] truncate max-w-[22%]">{shellPath(cwd)}$</span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => edit(e.target.value)}
                onKeyDown={onKeyDown}
                autoCapitalize="none" autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                placeholder="Type a command…"
                aria-label="Terminal command input"
                className="min-w-0 flex-1 bg-transparent text-base sm:text-sm text-paper placeholder-muted focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-kernel hover:bg-[#d3ff8f] text-ink font-sans text-xs font-medium shrink-0"
              >
                Run
              </button>
            </form>
          </div>

          <div className="flex items-center justify-between gap-3 border-l-2 border-kernel pl-3 text-sm">
            <div role="status">
              <p className="text-kernel-light text-xs font-mono mb-1">
                {missionTrack === 'beginner' ? 'Beginner' : 'Intermediate'} · {activeDoneCount}/{activeSteps.length} complete
              </p>
              {nextTask ? nextTask.title : 'All exercises in this track complete.'}
            </div>
            {nextTask ? (
              <button type="button" className="shrink-0 text-xs text-paper px-3 py-2 border border-active rounded-lg hover:bg-elevated"
                onClick={() => {
                  edit(nextTask.hintCommand);
                  inputRef.current?.focus();
                }}>
                Fill command
              </button>
            ) : (
              <button type="button" className="shrink-0 text-xs text-kernel-light py-2"
                onClick={() => setMissionTrack(missionTrack === 'beginner' ? 'intermediate' : 'beginner')}>
                Switch track
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick command suggestions">
            {(showCommands ? QUICK_CHIPS : QUICK_CHIPS.slice(0, 3)).map(chip => (
              <button key={chip} type="button" onClick={() => runExample(chip)}
                className="px-3 py-2 text-xs font-mono rounded-lg bg-surface hover:bg-elevated border border-subtle text-kernel-light">
                {chip}
              </button>
            ))}
            <button type="button" className="px-3 py-2 text-xs rounded-lg text-slate-300 hover:text-white"
              aria-expanded={showCommands} onClick={() => setShowCommands(!showCommands)}>
              {showCommands ? 'Fewer examples' : '+ More examples'}
            </button>
          </div>

          {/* Supported Commands Strip */}
          <div className="rounded-lg border border-subtle bg-surface p-4 space-y-2">
            <div className="flex flex-wrap gap-3 justify-between items-center mb-3">
              <div>
                <h2 className="text-sm font-semibold text-paper">Command reference</h2>
                <p className="text-xs text-muted">Select a command to see how to use it.</p>
              </div>
              <input type="search" value={referenceQuery} onChange={(event) => setReferenceQuery(event.target.value)}
                placeholder="Find a command or task" aria-label="Search command reference"
                className="text-base sm:text-sm w-full sm:w-56 bg-canvas border border-active rounded-lg px-3 py-2 placeholder-muted" />
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              <span role="status" className={matches.length ? 'sr-only' : 'text-userspace'}>
                {matches.length ? matches.length + ' commands found' : 'No match. Try “file” or “memory”.'}
              </span>
              {matches.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runExample(`help ${cmd}`)}
                  title={TERMINAL_COMMAND_DOCS[cmd].description}
                  className="px-2.5 py-2 rounded bg-canvas border border-subtle text-userspace hover:text-paper hover:border-active"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive chmod Visual Permission Calculator */}
          <div className="rounded-lg border border-subtle bg-surface p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-paper">
                  Visual POSIX Permission (<code className="text-kernel-light">chmod</code>) Matrix
                </div>
                <p className="text-[11px] text-userspace">
                  Toggle Owner / Group / Others bits to see why Linux permissions map to octal digits.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="px-2 py-1 rounded bg-canvas border border-subtle text-[#34D399]">
                  -{symbolicMode}
                </span>
                <button
                  type="button"
                  onClick={() => runExample(`chmod ${octalMode} projects/check-usb.sh`)}
                  className="px-2.5 py-1 rounded bg-kernel hover:bg-[#d3ff8f] text-ink font-sans font-medium"
                >
                  Run chmod {octalMode} projects/check-usb.sh
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {(['Owner (u)', 'Group (g)', 'Others (o)'] as const).map((label, gi) => {
                const idx = gi as 0 | 1 | 2;
                const val = permBits[idx];
                return (
                  <div
                    key={label}
                    className="rounded-lg bg-canvas border border-subtle p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-userspace">
                      <span>{label}</span>
                      <span className="text-kernel-light font-semibold">{val}</span>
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
                            aria-pressed={on}
                            aria-label={label + ' ' + ch}
                            onClick={() => togglePermBit(idx, bit)}
                            className={`flex-1 py-1 rounded font-mono text-[11px] border transition-colors ${
                              on
                                ? 'bg-kernel/20 border-kernel text-kernel-light'
                                : 'bg-surface border-subtle text-muted'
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
        <div className="lg:col-span-5 min-w-0 space-y-5">
          {/* Live Command Breakdown */}
          <div className="rounded-lg border border-subtle bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-paper">
                Live Command Breakdown
              </h2>
              <span className="text-xs font-mono text-kernel-light">{lastBreakdown.command || 'idle'}</span>
            </div>

            <div className="rounded-md bg-canvas border border-subtle px-3 py-2 font-mono text-xs text-paper overflow-x-auto">
              $ {lastBreakdown.raw || '(waiting for input)'}
            </div>

            <dl className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded bg-canvas border border-subtle">
                <dt className="text-muted text-[10px]">Command</dt>
                <dd className="text-kernel-light mt-0.5 truncate">{lastBreakdown.command || '—'}</dd>
              </div>
              <div className="p-2.5 rounded bg-canvas border border-subtle">
                <dt className="text-muted text-[10px]">Flags</dt>
                <dd className="text-[#A78BFA] mt-0.5 truncate">
                  {lastBreakdown.flags.length > 0 ? lastBreakdown.flags.join(' ') : 'none'}
                </dd>
              </div>
              <div className="p-2.5 rounded bg-canvas border border-subtle">
                <dt className="text-muted text-[10px]">Arguments</dt>
                <dd className="text-[#10B981] mt-0.5 truncate">
                  {lastBreakdown.args.length > 0 ? lastBreakdown.args.join(' ') : 'none'}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-userspace leading-relaxed">{lastBreakdown.summary}</p>
            <p className="text-[11px] font-mono text-muted">{lastBreakdown.safetyNote}</p>

            {lastBreakdown.raw && (
              <QuickAiExplainButton
                topic={`Linux shell command: ${lastBreakdown.raw}`}
                depth="beginner"
                label="Explain This Command with AI"
              />
            )}
          </div>

          {/* Guided Tutorial & Intermediate Missions */}
          <div className="rounded-lg border border-subtle bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-semibold text-base text-paper">
                {missionTrack === 'beginner' ? '6-Step Guided Tutorial' : '4 Intermediate Missions'}
              </h2>
              <span className="text-xs font-mono text-[#10B981] tabular-nums">
                {activeDoneCount} / {activeSteps.length} done
              </span>
            </div>

            <div
              className="inline-flex flex-wrap rounded-lg border border-subtle bg-canvas p-0.5 text-xs"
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
                    ? 'bg-kernel text-ink'
                    : 'text-userspace hover:text-paper'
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
                    ? 'bg-kernel text-ink'
                    : 'text-userspace hover:text-paper'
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
                        : 'bg-canvas border-subtle'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-active shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="text-xs font-semibold text-paper">
                            {step.number}. {step.title}
                          </div>
                          <p className="text-[11px] text-userspace mt-0.5">{step.instruction}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => runExample(step.hintCommand)}
                        aria-label={'Try ' + step.hintCommand}
                        className="px-2 py-1 rounded bg-elevated hover:bg-subtle font-mono text-xs text-kernel-light whitespace-nowrap shrink-0 min-h-9"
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
