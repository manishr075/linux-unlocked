import { useState, type KeyboardEvent } from 'react';
import { autocompleteInput } from '../engines/vfs';
import { useAppStore } from '../store/AppStoreContext';

export function useShellInput() {
  const { terminalHistory, vfs, cwd } = useAppStore();
  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  function edit(value: string) {
    setInput(value);
    setHistoryIdx(null);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'Tab' && input.trim()) {
      // Leave Tab available for focus travel when there's nothing to complete.
      const next = autocompleteInput(input, vfs, cwd);
      if (next !== input) {
        e.preventDefault();
        edit(next);
      }
    } else if (e.key === 'ArrowUp' && terminalHistory.length) {
      e.preventDefault();
      if (historyIdx === null) setDraft(input);
      const index = Math.max(0, (historyIdx ?? terminalHistory.length) - 1);
      setHistoryIdx(index);
      setInput(terminalHistory[index]);
    } else if (e.key === 'ArrowDown' && historyIdx !== null) {
      e.preventDefault();
      if (historyIdx + 1 >= terminalHistory.length) {
        edit(draft);
      } else {
        setHistoryIdx(historyIdx + 1);
        setInput(terminalHistory[historyIdx + 1]);
      }
    }
  }

  return { input, edit, onKeyDown };
}

export const shellPath = (cwd: string) => cwd.replace(/^\/home\/learner(?=\/|$)/, '~');
