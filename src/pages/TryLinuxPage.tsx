import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FilePenLine,
  FolderOpen,
  Keyboard,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Power,
  RotateCcw,
  Sun,
  Terminal,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import { useLinuxSession } from './useLinuxSession';
import '../styles/machine.css';

const siteBase = import.meta.env.BASE_URL;
const apps = [
  ['editor', 'Editor', FilePenLine],
  ['files', 'Files', FolderOpen],
  ['terminal', 'Terminal', Terminal],
] as const;

export default function TryLinuxPage() {
  const { status, frame, release, start, close, send, running, run, paused, setPaused, saved, stalled } =
    useLinuxSession();
  const stage = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [typing, setTyping] = useState(false);
  const [value, setValue] = useState('');
  const [night, setNight] = useState(false);
  const [last, setLast] = useState('');
  const [opened, setOpened] = useState({ files: false, read: false });
  // Saving is confirmed by the guest. The two shortcuts record requests to open apps.
  const steps = [saved === true, opened.files, opened.read];
  const progress = steps.filter(Boolean).length;
  const working = running && !paused;
  const loading = status.phase === 'loading' || status.phase === 'starting';
  useEffect(() => {
    const update = () => setFull(document.fullscreenElement === stage.current);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  useEffect(() => {
    if (!last) return;
    const id = window.setTimeout(() => setLast(''), 3500);
    return () => window.clearTimeout(id);
  }, [last]);

  useEffect(() => {
    if (running) stage.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [running]);
  function action(id: string, label?: string) {
    if (!working) return;
    send('action', id);
    if (id === 'files' || id === 'read') setOpened((old) => ({ ...old, [id]: true }));
    if (label) {
      stage.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      frame.current?.focus({ preventScroll: true });
      setLast(label);
    }
  }
  function reset() {
    if (running && !window.confirm('Start over? This discards every change inside Tiny Core.')) return;
    setZoom(false);
    setTyping(false);
    setNight(false);
    setOpened({ files: false, read: false });
    setValue('');
    setLast('');
    start();
  }
  const submit = () => {
    if (!value) return;
    send('text', value);
    setValue('');
  };
  return (
    <div className="site-width work-page live-page" data-phase={status.phase}>
      <header>
        <div className="reader-tag">Linux lab &nbsp;/&nbsp; Live desktop</div>
        <h1>Try Linux</h1>
        <p>
          Open apps, browse files and run commands on a real Tiny Core Linux desktop in this tab.
        </p>
      </header>
      <div className="machine-grid">
        <div>
          <div className="machine" ref={stage}>
            <div className="machine-bar">
              <div role="status" className="machine-status">
                <i data-live={working && !stalled} />
                {paused
                  ? 'Paused'
                  : working && stalled
                    ? 'No response'
                    : last && working
                      ? 'Opening ' + last + '…'
                      : running
                        ? status.detail
                        : 'Tiny Core 16.2'}
              </div>
              {running && (
                <>
                  <button
                    ref={release}
                    title={paused ? 'Resume' : 'Pause'}
                    aria-label={paused ? 'Resume Linux' : 'Pause Linux'}
                    onClick={() => setPaused(!paused)}
                  >
                    {paused ? <Play /> : <Pause />}
                  </button>
                  <button title="Start over" aria-label="Restart Linux" onClick={reset}>
                    <RotateCcw />
                  </button>
                  <button
                    className="machine-zoom"
                    disabled={!working}
                    title={zoom ? 'Fit screen' : 'Enlarge desktop'}
                    aria-label={zoom ? 'Fit screen' : 'Enlarge desktop'}
                    aria-pressed={zoom}
                    onClick={() => {
                      send('zoom', !zoom);
                      setZoom(!zoom);
                    }}
                  >
                    {zoom ? <ZoomOut /> : <ZoomIn />}
                  </button>
                  {document.fullscreenEnabled && (
                    <button
                      title={full ? 'Exit full screen' : 'Full screen'}
                      aria-label={full ? 'Exit full screen' : 'Full screen'}
                      onClick={() => {
                        if (full) void document.exitFullscreen();
                        else void stage.current?.requestFullscreen().catch(() => {});
                      }}
                    >
                      {full ? <Minimize2 /> : <Maximize2 />}
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="machine-view">
              {(running || loading) && (
                <iframe
                  key={run}
                  title="Tiny Core Linux virtual machine"
                  ref={frame}
                  sandbox="allow-scripts"
                  referrerPolicy="no-referrer"
                  inert={!working}
                  aria-hidden={!working}
                />
              )}
              {!working && (
                <div
                  className="machine-cover"
                  style={{ backgroundImage: 'url(' + siteBase + 'machine/mint.png)' }}
                >
                  {loading ? (
                    <div className="machine-load">
                      <span role="status">
                        {status.detail} · {status.progress}%
                      </span>
                      <progress aria-label="Linux download" value={status.progress} max={100} />
                      <button type="button" onClick={close}>
                        <X size={14} /> Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      {status.phase === 'error' && <p role="alert">{status.detail}</p>}
                      <button
                        type="button"
                        className="action primary"
                        onClick={paused ? () => setPaused(false) : reset}
                      >
                        {paused ? <Play size={19} /> : <Power size={19} />}
                        {paused ? 'Resume Linux' : status.phase === 'error' ? 'Try again' : 'Start Linux'}
                      </button>
                      <span>
                        {paused ? 'Your changes are still here.' : '~34 MB download · Keyboard recommended'}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
            {running && (
              <div className="machine-bar machine-apps">
                {apps.map(([id, label, Icon]) => (
                  <button key={id} disabled={!working} onClick={() => action(id, label)}>
                    <Icon />
                    {label}
                  </button>
                ))}
                <button
                  disabled={!working}
                  aria-label="Change wallpaper"
                  title="Change wallpaper"
                  onClick={() => {
                    action(night ? 'mint' : 'dusk');
                    setNight(!night);
                  }}
                >
                  {night ? <Sun /> : <Moon />}
                </button>
                <button
                  disabled={!working}
                  aria-label="On-screen typing"
                  title="On-screen typing"
                  aria-expanded={typing}
                  onClick={() => setTyping(!typing)}
                >
                  <Keyboard />
                </button>
              </div>
            )}
            {working && typing && (
              <form
                className="machine-keys"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <input
                  type="text"
                  maxLength={160}
                  aria-label="Text to type into Linux"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  pattern="[ -~]+"
                  title="Use English letters, numbers and standard punctuation"
                  placeholder="Type in the active app"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
                <button type="submit">Type</button>
                {Object.entries({
                  enter: 'Enter',
                  backspace: '⌫',
                  save: 'Ctrl S',
                  interrupt: 'Ctrl C',
                  esc: 'Esc',
                  tab: 'Tab',
                  switch: 'Alt Tab',
                }).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={id === 'backspace' ? 'Backspace' : label}
                    onClick={() => send('key', id)}
                  >
                    {label}
                  </button>
                ))}
              </form>
            )}
          </div>
          <p className="machine-hint">
            {working && stalled
              ? 'Linux stopped responding. Restart for a fresh desktop.'
              : zoom && working
                ? 'Swipe to pan the enlarged desktop. Tap to click. Use the minus magnifier to fit the screen.'
                : running
                  ? 'Click inside to type or use the keyboard button. Esc returns to controls. Leaving discards files.'
                  : 'The desktop runs locally in memory. Leaving this page or restarting erases its files.'}
          </p>
        </div>
        <aside className="lab-guide" aria-label="First Linux session">
          <div className="lab-progress">
            <div className="chapter-label">First experiment</div>
            <span role="status">{progress} of 3 steps</span>
          </div>
          <h2>
            One file, three apps<span>.</span>
          </h2>
          <ol>
            <li data-done={steps[0]}>
              <h3>Write a note{steps[0] && <Check aria-label="Saved" />}</h3>
              <p>
                Add a line to <code>hello.txt</code>. Press <kbd>Ctrl S</kbd> in the editor, then check your
                save below.
              </p>
              <div>
                <button disabled={!working} onClick={() => action('editor', 'Editor')}>
                  Open note <ArrowUpRight />
                </button>
                <button disabled={!working} onClick={() => action('check')}>
                  Check save
                </button>
              </div>
              <p role="status" className="save-result">
                {saved === true ? (
                  <>
                    <Check size={14} /> Linux saved your change.
                  </>
                ) : saved === false ? (
                  'The file is unchanged or missing. Edit it, save and check again.'
                ) : null}
              </p>
            </li>
            <li data-done={steps[1]}>
              <h3>Find it in Documents{steps[1] && <Check aria-label="Files requested" />}</h3>
              <p>
                Look for <code>hello.txt</code> in the Documents folder of your Linux user, <code>tc</code>.
              </p>
              <button disabled={!working} onClick={() => action('files', 'Files')}>
                Show files <ArrowUpRight />
              </button>
            </li>
            <li data-done={steps[2]}>
              <h3>Read it in Terminal{steps[2] && <Check aria-label="Read command sent" />}</h3>
              <p>
                The command <code>cat</code> prints the saved file. See whether your new line made it.
              </p>
              <button disabled={!working} onClick={() => action('read', 'Terminal')}>
                Read note <ArrowUpRight />
              </button>
            </li>
          </ol>
          {working && progress === 3 && (
            <p className="lab-finish">
              See your line in the terminal? All three apps used the same file. Try editing it again and run{' '}
              <code>cat ~/Documents/hello.txt</code> to see the difference.
            </p>
          )}
          {running && (
            <div className="lab-extras">
              <button disabled={!working} onClick={() => action('system', 'System info')}>
                System info
              </button>
              <button disabled={!working} onClick={() => action('monitor', 'Processes')}>
                Processes
              </button>
            </div>
          )}
        </aside>
      </div>
      <section className="machine-next">
        <div>
          <h2>Could this be your daily desktop?</h2>
          <p>
            Tiny Core is a small Linux distribution built for speed. Everyday desktops like Mint and Fedora
            look different. This virtual PC has 192 MB of RAM, no internet and no access to your drives. Use
            a live USB to test your actual Wi-Fi, sound and graphics.
          </p>
          <div className="machine-links">
            <Link to="/experience">Preview four layouts</Link>
            <a href={siteBase + 'machine-sources.txt'} target="_blank" rel="noreferrer">
              How it works &amp; sources
            </a>
          </div>
        </div>
        <Link className="action primary" to="/#fit">
          Check my apps <ArrowRight size={18} />
        </Link>
      </section>
    </div>
  );
}
