import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { m } from 'motion/react';
import { Brain, RotateCcw, Send, Square, Trash2, X, Zap } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { MentorMode } from '../types/api';
import { postJsonOrSse } from '../utils/aiStream';
import { scrollIntoViewRespectingMotion } from '../utils/motionPrefs';
import { Modal } from './Modal';
import { SafeMarkdown } from './SafeMarkdown';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  meta?: string;
}

const STARTER_PROMPTS = [
  'Explain the difference between the Linux kernel and a distribution in plain English.',
  'Should I try Fedora Workstation or Linux Mint on a 3-year-old laptop with AMD graphics?',
  'Trace what happens when I run "cat welcome.txt" from Ring 3 to NVMe storage.',
  'What must I check before dual-booting Linux alongside Windows 11 with BitLocker?',
];

export const LinuxMentorDrawer: React.FC = () => {
  const {
    mentorOpen,
    setMentorOpen,
    mentorSeedPrompt,
    mentorContextHint,
    clearMentorSeed,
  } = useAppStore();
  const location = useLocation();
  const [mode, setMode] = useState<MentorMode>('standard');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'What would you like to try? I can explain a command, compare distributions, or walk through a lesson.',
      meta: 'System Mentor Ready',
    },
  ]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    scrollIntoViewRespectingMotion(scrollEndRef.current);
  }, [messages, loading, mentorOpen]);

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
  };

  const sendMessage = async (textToSend: string, activeMode: MentorMode = mode) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    const streamId = `m-${Date.now() + 1}`;
    const placeholderMsg: ChatMessage = {
      id: streamId,
      role: 'model',
      text: '',
      meta:
        activeMode === 'thinking'
          ? 'gemini-4-hydrogen · Deep Thinking (HIGH)'
          : activeMode === 'fast'
            ? 'gemini-3.1-flash-lite · Low-Latency'
            : 'gemini-4-hydrogen · Balanced',
    };

    const nextThread = [...messages, userMsg];
    setMessages([...nextThread, placeholderMsg]);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const apiMessages = nextThread
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const contextParts = [`Route: ${location.pathname}`];
      if (mentorContextHint) contextParts.push(mentorContextHint);

      const { text, model, mode: resolvedMode } = await postJsonOrSse(
        '/api/ai/chat',
        {
          messages: apiMessages,
          mode: activeMode,
          context: contextParts.join(' · '),
        },
        {
          signal: controller.signal,
          onDelta: (accumulated, meta) => {
            const isOffline = meta?.mode === 'offline';
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamId
                  ? {
                      ...m,
                      text: accumulated,
                      meta: isOffline
                        ? `${meta?.model ?? 'Offline Knowledge Engine'} · Local Reference`
                        : activeMode === 'thinking'
                          ? `${meta?.model ?? 'gemini-4-hydrogen'} · Deep Thinking (HIGH)`
                          : activeMode === 'fast'
                            ? `${meta?.model ?? 'gemini-3.1-flash-lite'} · Low-Latency`
                            : `${meta?.model ?? 'gemini-4-hydrogen'} · Balanced`,
                    }
                  : m,
              ),
            );
          },
        },
      );

      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamId
            ? {
                ...m,
                text: text || 'No response returned.',
                meta:
                  resolvedMode === 'offline'
                    ? `${model ?? 'Offline Knowledge Engine'} · Local Reference`
                    : activeMode === 'thinking'
                      ? `${model ?? 'gemini-4-hydrogen'} · Deep Thinking (HIGH)`
                      : activeMode === 'fast'
                        ? `${model ?? 'gemini-3.1-flash-lite'} · Low-Latency`
                        : `${model ?? 'gemini-4-hydrogen'} · Balanced`,
              }
            : m,
        ),
      );
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamId && !m.text
              ? { ...m, text: '_Generation stopped._' }
              : m,
          ),
        );
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== streamId));
        setLastFailedPrompt(clean);
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach the Linux Mentor service.');
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!mentorOpen || !mentorSeedPrompt) return;
    const prompt = mentorSeedPrompt;
    const t = window.setTimeout(() => {
      clearMentorSeed();
      void sendMessage(prompt, mode);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mentorOpen, mentorSeedPrompt]);

  if (!mentorOpen) return null;
  return (
    <Modal label="Linux Mentor Assistant" onClose={() => setMentorOpen(false)} initialFocus={inputRef}
      className="mentor-dialog no-print w-full sm:w-[460px] bg-[#101421] border-l border-[#30374d] shadow-2xl flex flex-col">
          <div className="px-5 py-4 border-b border-[#27272A] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-base text-[#FAFAFA]">
                Linux Mentor
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Ask a question about Linux
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  stopGeneration();
                  setErrorMsg(null);
                  setMessages([
                    {
                      id: 'welcome',
                      role: 'model',
                      text: 'Conversation cleared. Ask any Linux, architecture, or migration question.',
                      meta: 'System Mentor Ready',
                    },
                  ]);
                }}
                aria-label="Clear conversation history"
                className="p-2 rounded-md text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMentorOpen(false)}
                aria-label="Close Linux Mentor"
                className="p-2 rounded-md text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-4 py-2.5 border-b border-[#27272A] bg-[#09090B]">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#101012] border border-[#27272A]">
              {(
                [
                  { id: 'fast', label: 'Fast', icon: Zap, tone: 'bg-kernel' },
                  { id: 'standard', label: 'Balanced', icon: null, tone: 'bg-kernel' },
                  { id: 'thinking', label: 'Deep Think', icon: Brain, tone: 'bg-[#8B5CF6]' },
                ] as const
              ).map((item) => {
                const active = mode === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMode(item.id)}
                    className={`relative inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active ? 'text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="mentor-mode-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-md ${item.tone}`}
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {Icon && <Icon className="w-3.5 h-3.5" />}
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto p-4 space-y-4"
            aria-live="polite"
          >
            {messages.map((mItem) => (
              <div
                key={mItem.id}
                className={`flex flex-col ${mItem.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                    mItem.role === 'user'
                      ? 'bg-kernel text-white whitespace-pre-wrap'
                      : 'bg-[#18181B] border border-[#27272A] text-[#FAFAFA] text-xs sm:text-[13px]'
                  }`}
                >
                  {mItem.role === 'user' ? (
                    mItem.text
                  ) : mItem.text ? (
                    <SafeMarkdown content={mItem.text} />
                  ) : (
                    <span className="font-mono text-xs text-[#A1A1AA]">
                      {mode === 'thinking'
                        ? 'Reasoning deeply through architecture & edge cases...'
                        : 'Streaming response...'}
                    </span>
                  )}
                </div>
                {mItem.meta && (
                  <span className="mt-1 text-[11px] font-mono text-[#8F8F99]">{mItem.meta}</span>
                )}
              </div>
            ))}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg px-3.5 py-2.5 text-xs bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-[#F59E0B] space-y-2"
              >
                <div>{errorMsg}</div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, mode)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#18181B] border border-[#3F3F46] text-[#FAFAFA] hover:text-[#60A5FA]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Retry
                  </button>
                )}
              </div>
            )}

            {messages.length <= 1 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-mono text-[#8F8F99]">Suggested questions</p>
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="w-full text-left px-3 py-2 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] bg-[#09090B] hover:bg-[#18181B] border border-[#27272A] rounded-lg transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3.5 border-t border-[#27272A] bg-[#09090B] flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Linux…"
              aria-label="Message Linux Systems Mentor"
              className="min-w-0 flex-1 px-3 py-2 text-base sm:text-sm rounded-lg bg-[#101012] border border-[#27272A] text-[#FAFAFA] placeholder-[#8F8F99] focus:border-kernel focus:outline-none"
            />
            {loading ? (
              <button
                type="button"
                onClick={stopGeneration}
                aria-label="Stop generation"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#EF4444]/85 hover:bg-[#EF4444] text-white transition-colors shrink-0"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-kernel hover:bg-[#2563EB] disabled:opacity-40 text-white transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
    </Modal>
  );
};
