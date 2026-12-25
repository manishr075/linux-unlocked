import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownLeft, Maximize2 } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import { shellPath, useShellInput } from './useShellInput';

type Line = { command: string; path: string; output: string[]; error?: boolean };
const presets = ['whoami', 'pwd', 'ls', 'uname -r', 'help'];
const desktops = { cinnamon: 'Cinnamon', gnome: 'GNOME', kde: 'KDE Plasma', tiling: 'Tiling' };

function Prompt({ path }: { path: string }) {
  return <span className="prompt">learner<span>@</span>linux<span>:</span><b>{shellPath(path)}</b><span>$</span> </span>;
}

function SystemInfo() {
  const { state } = useAppStore();
  const info = {
    OS: 'Linux Unlocked',
    Kernel: '6.12.8-unlocked',
    Shell: 'sandbox-bash',
    Desktop: desktops[state.desktopPrefs.layoutPreset ?? 'cinnamon'],
  };
  return (
    <div className="fetch-info">
      <img loading="lazy" decoding="async" src={import.meta.env.BASE_URL + 'penguin.webp'} alt="" width="136" height="160" />
      <div>
        <div className="fetch-name">learner<span>@</span>linux</div>
        {Object.entries(info).map(([key, value]) => <div key={key}><b>{key}</b> {value}</div>)}
        <div className="swatches" aria-hidden="true">
          {['#525974','#ff787e','#68e6ab','#ffd479','#70acff','#bd99ff','#66ddea','#e2e6f3'].map(color =>
            <i key={color} style={{ backgroundColor: color }} />
          )}
        </div>
      </div>
    </div>
  );
}

export function QuickTerminal({onSuccess}: {onSuccess: (command: string) => void}) {
  const { runCommand, cwd } = useAppStore();
  const { input, edit, onKeyDown } = useShellInput();
  const [lines, setLines] = useState<Line[]>([{ command: 'fastfetch', path: cwd, output: [] }]);
  const output = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [lines]);

  function execute(raw: string) {
    const command = raw.trim();
    if (!command) return;
    const result = runCommand(command);
    if (!result.error) onSuccess(command);
    setLines(old => result.clear ? [] : [
      ...old.slice(-39), { command, path: cwd, output: result.output, error: result.error },
    ]);
    edit('');
  }

  return (
    <section className="quick-terminal" aria-label="Interactive terminal preview">
      <div className="terminal-title">
        <span aria-hidden="true" className="window-lights"><i /><i /><i /></span>
        <span>Terminal</span>
        <Link to="/terminal" title="Open terminal playground" aria-label="Open full terminal"><Maximize2 size={16} /></Link>
      </div>
      <div ref={output} className="terminal-screen"
        onClick={() => { if (!window.getSelection()?.toString()) field.current?.focus(); }}>
        <div role="log" aria-label="Command results" aria-relevant="additions">
          {lines.map((line, index) => (
            <div key={index} className="shell-line">
              <div><Prompt path={line.path} />{line.command}</div>
              {line.command === 'fastfetch' ? <SystemInfo /> :
                <pre className={line.error ? 'text-amber-300' : ''}>{line.output.join('\n')}</pre>}
            </div>
          ))}
        </div>
        <form onSubmit={e => { e.preventDefault(); execute(input); }}>
          <Prompt path={cwd} />
          <input ref={field} value={input} onChange={e => edit(e.target.value)} onKeyDown={onKeyDown}
            aria-label="Try a Linux command" autoComplete="off" autoCorrect="off" autoCapitalize="none"
            spellCheck={false} enterKeyHint="go" placeholder=" " />
          <span className="shell-cursor" aria-hidden="true" />
          {input.trim() && <button type="submit" aria-label="Run command"><CornerDownLeft size={17} /></button>}
        </form>
      </div>
      <div className="terminal-presets">
        <span>Try it</span>
        {presets.map(preset => <button type="button" key={preset} onClick={() => execute(preset)}>{preset}</button>)}
      </div>
    </section>
  );
}
