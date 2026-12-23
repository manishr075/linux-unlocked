import { useCallback, useEffect, useRef, useState } from 'react';

const base = import.meta.env.BASE_URL + 'machine/';
type Phase = 'idle' | 'loading' | 'starting' | 'running' | 'error';
type Status = { phase: Phase; progress: number; detail: string };
const idle: Status = { phase: 'idle', progress: 0, detail: 'Ready to start' };

async function download(signal: AbortSignal, onProgress: (percent: number) => void) {
  const get = async (file: string) => {
    const response = await fetch(base + file, { signal, cache: 'no-cache' });
    if (!response.ok) throw new Error('Could not download Linux.');
    return response;
  };
  const { size, digest, version } = await (await get('manifest.json')).json();
  if (!Number.isSafeInteger(size) || size < 1 || size > 64 * 1024 * 1024 || !/^[a-f0-9]{16}$/.test(version))
    throw new Error('Invalid snapshot');
  const [engine, state] = await Promise.all([get('v86.wasm?v=' + version), get('desktop.zst?v=' + version)]);
  const wasm = await engine.arrayBuffer();
  const snapshot = new ArrayBuffer(size);
  const bytes = new Uint8Array(snapshot);
  const reader = state.body!.getReader();
  let loaded = 0,
    last = -1;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes.set(value, loaded);
    loaded += value.length;
    const percent = Math.floor((100 * loaded) / size);
    if (percent !== last) {
      onProgress(percent);
      last = percent;
    }
  }
  if (loaded !== size) throw new Error('Incomplete snapshot');
  if (crypto.subtle) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', snapshot));
    if (Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') !== digest)
      throw new Error('Snapshot mismatch');
  }
  return { wasm, snapshot };
}

export function useLinuxSession() {
  const frame = useRef<HTMLIFrameElement>(null);
  const release = useRef<HTMLButtonElement>(null);
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<Status>(idle);
  const [paused, setPaused] = useState(false);
  const [saved, setSaved] = useState<boolean | null>(null);
  const [stalled, setStalled] = useState(false);
  const send = useCallback((type: string, value?: unknown) => {
    frame.current?.contentWindow?.postMessage({ channel: 'unlocked', type, value }, '*');
  }, []);
  const start = () => {
    setStatus({ phase: 'loading', progress: 0, detail: 'Downloading Linux' });
    setSaved(null);
    setPaused(false);
    setStalled(false);
    setRun((n) => n + 1);
  };
  const close = () => {
    setRun(0);
    setStatus(idle);
    setPaused(false);
    setSaved(null);
    setStalled(false);
  };
  useEffect(() => {
    const target = frame.current;
    if (!run || !target) return;
    const abort = new AbortController();
    let timer: number,
      heartbeat: number,
      booted = false;
    const fail = (detail: string) => {
      if (abort.signal.aborted) return;
      abort.abort();
      window.clearTimeout(timer);
      window.clearTimeout(heartbeat);
      setStatus({ phase: 'error', progress: 0, detail });
    };
    const timeout = (ms: number, message: string) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fail(message), ms);
    };
    const begin = async () => {
      try {
        const value = await download(abort.signal, (progress) => {
          if (abort.signal.aborted) return;
          timeout(60000, 'The download stopped. Check your connection and try again.');
          setStatus({ phase: 'loading', progress, detail: 'Downloading Linux' });
        });
        if (abort.signal.aborted) return;
        timeout(60000, 'Linux did not respond. Try a fresh session or a different browser.');
        setStatus({ phase: 'starting', progress: 100, detail: 'Waking up the desktop' });
        // sandbox="allow-scripts" gives this frame an opaque origin. Transfer only
        // the two public binary files, directly to the window we created.
        target.contentWindow?.postMessage({ channel: 'unlocked', type: 'boot', value }, '*', [
          value.wasm,
          value.snapshot,
        ]);
      } catch {
        fail('The desktop download failed. Check your connection and try again.');
      }
    };
    const receive = ({ source, data, origin }: MessageEvent) => {
      if (
        abort.signal.aborted ||
        source !== target.contentWindow ||
        origin !== 'null' ||
        data?.channel !== 'unlocked'
      )
        return;
      if (data.type === 'ready' && !booted) {
        booted = true;
        void begin();
      }
      if (data.type === 'error') fail('The emulator stopped. Try a fresh session in a WebAssembly browser.');
      if (data.type === 'release') release.current?.focus({ preventScroll: true });
      if (data.type === 'checked' && typeof data.value === 'boolean') setSaved(data.value);
      if (data.type === 'live' && /^Linux [\w.-]{1,65}$/.test(data.value)) {
        window.clearTimeout(timer);
        window.clearTimeout(heartbeat);
        heartbeat = window.setTimeout(() => setStalled(true), 35000);
        setStalled(false);
        setStatus({ phase: 'running', progress: 100, detail: data.value });
      }
    };
    window.addEventListener('message', receive);
    timeout(60000, 'Could not start the emulator. Check your connection and browser settings.');
    target.src = base + 'frame.html';
    return () => {
      abort.abort();
      window.clearTimeout(timer);
      window.clearTimeout(heartbeat);
      window.removeEventListener('message', receive);
    };
  }, [run]);
  const running = status.phase === 'running';
  useEffect(() => {
    if (!running) return;
    const sync = () => send('pause', paused || document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [running, paused, send]);

  return { frame, release, start, close, send, status, running, run, paused, setPaused, saved, stalled };
}
