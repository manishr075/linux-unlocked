import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { m } from 'motion/react';
import { Brain, MessageSquare, RotateCcw, Send, Square, Trash2, X, Zap } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { MentorMode } from '../types/api';
import { postJsonOrSse } from '../utils/aiStream';
import { scrollIntoViewRespectingMotion } from '../utils/motionPrefs';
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
      text: 'Welcome to the **Linux Unlocked Systems Mentor**. Ask any question about Linux architecture, terminal commands, hardware compatibility, or safe migration planning. Switch between Fast, Balanced, and Deep Think modes anytime.',
      meta: 'System Mentor Ready',
    },
  ]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    scrollIntoViewRespectingMotion(scrollEndRef.current);
  }, [messages, loading]);

  useEffect(() => {
    if (!mentorOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMentorOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mentorOpen, setMentorOpen]);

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

  return (
    <>
      {!mentorOpen && (
        <button
          type="button"
          onClick={() => setMentorOpen(true)}
          aria-label="Open Linux Mentor chat"
          className="no-print fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-lg bg-[#18181B]/95 backdrop-blur-md hover:bg-[#27272A] text-[#FAFAFA] border border-[#3F3F46] hover:border-[#60A5FA]/60 shadow-lg text-xs font-medium transition-all"
        >
          <MessageSquare className="w-4 h-4 text-[#60A5FA]" />
          <span className="hidden sm:inline">Linux Mentor</span>
          <span className="sm:hidden">Mentor</span>
        </button>
      )}

      {mentorOpen && (
        <aside
          aria-label="Linux Mentor Assistant"
          className="no-print fixed inset-y-0 right-0 z-50 w-full sm:w-[460px] bg-[#101012] border-l border-[#27272A] shadow-2xl flex flex-col"
        >
          <div className="px-5 py-4 border-b border-[#27272A] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-base text-[#FAFAFA]">
                Linux Systems Mentor
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Streaming multi-turn Q&A with selectable reasoning depth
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
                  { id: 'fast', label: 'Fast', icon: Zap, tone: 'bg-[#3B82F6]' },
                  { id: 'standard', label: 'Balanced', icon: null, tone: 'bg-[#3B82F6]' },
                  { id: 'thinking', label: 'Deep Think', icon: Brain, tone: 'bg-[#8B5CF6]' },
                ] as const
              ).map((item) => {
                const active = mode === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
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
                      ? 'bg-[#3B82F6] text-white whitespace-pre-wrap'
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
                  <span className="mt-1 text-[11px] font-mono text-[#71717A]">{mItem.meta}</span>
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
                <p className="text-xs font-mono text-[#71717A]">Suggested questions</p>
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
              placeholder="Ask about kernels, commands, distros, or hardware..."
              aria-label="Message Linux Systems Mentor"
              className="flex-1 px-3 py-2 text-sm rounded-lg bg-[#101012] border border-[#27272A] text-[#FAFAFA] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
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
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </aside>
      )}
    </>
  );
};
