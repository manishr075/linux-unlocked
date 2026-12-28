import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  Check,
  Code2,
  Gamepad2,
  Globe,
  GraduationCap,
  Headset,
  Paintbrush,
  Plus,
  Radio,
  Sheet,
  Video,
} from 'lucide-react';
import { MIGRATION_SOFTWARE_CATALOG } from '../data/migration';
import { useAppStore } from '../store/AppStoreContext';

const choices = [
  ['browser', 'Web & email', Globe],
  ['ms-office', 'Microsoft Office', Sheet],
  ['exam-tools', 'Exam software', GraduationCap],
  ['steam-games', 'Steam library', Gamepad2],
  ['anticheat-games', 'Competitive games', Headset],
  ['dev-tools', 'Coding', Code2],
  ['adobe-cc', 'Adobe apps', Paintbrush],
  ['comms', 'Video calls', Video],
  ['video-audio', 'Media & streaming', Radio],
] as const;

const sources: Record<string, [string, string]> = {
  'exam-tools': [
    'LockDown Browser requirements',
    'https://support.respondus.com/hc/en-us/articles/4409607170459-What-are-the-computer-requirements-for-installations-of-Respondus-LockDown-Browser',
  ],
  'ms-office': [
    'Excel macro support',
    'https://support.microsoft.com/en-us/excel/work-with-vba-macros-in-excel-for-the-web',
  ],
  'adobe-cc': ['Adobe requirements', 'https://helpx.adobe.com/creative-cloud/system-requirements.html'],
  'steam-games': ['ProtonDB', 'https://www.protondb.com/'],
};

export function SwitchFit() {
  const { state, updateMigration } = useAppStore();
  const options = useRef<HTMLDivElement>(null);
  const selected = state.migration.selectedSoftware;
  const items = MIGRATION_SOFTWARE_CATALOG.filter((item) => selected.includes(item.id));
  const blockers = items.filter((item) => item.linuxStatus === 'Blocker / Trade-off');
  function clearChoices() {
    updateMigration({ selectedSoftware: selected.filter(value => !choices.some(([id]) => id === value)) });
    options.current?.querySelector('button')?.focus({ preventScroll: true });
  }
  function toggle(id: string) {
    updateMigration({
      selectedSoftware: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
    });
  }
  return (
    <section className="site-width switch-fit" id="fit" aria-labelledby="fit-heading">
      <div>
        <div className="chapter-label">02 / Before you switch</div>
        <h2 id="fit-heading">
          What do you need to keep<span>?</span>
        </h2>
        <p className="tool-copy">
          Choose what you use every day. Your picks are saved in your switch plan on this device.
        </p>
        <div className="fit-options" ref={options} role="group" aria-label="Things I use">
          {choices.map(([id, label, Icon]) => {
            const active = selected.includes(id);
            return (
              <button key={id} aria-pressed={active} onClick={() => toggle(id)} data-choice={id}>
                <Icon size={22} strokeWidth={1.6} />
                <span>{label}</span>
                {active ? <Check /> : <Plus />}
              </button>
            );
          })}
        </div>
        <div className="fit-actions">
          {items.length > 0 && (
            <>
              <a href="#fit-result" className="inline-link fit-jump">
                View results ({items.length}) <ArrowDown size={16} />
              </a>
              <button onClick={clearChoices}>Clear choices</button>
            </>
          )}
          <Link to="/#apps" className="inline-link">
            Search by app name <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <div className="fit-result" id="fit-result" tabIndex={-1} data-warning={blockers.length > 0}>
        <div role="status">
          <div className="fit-tag">
            {!items.length
              ? 'Your first test'
              : blockers.length
                ? blockers.length + (blockers.length === 1 ? ' potential blocker' : ' potential blockers')
                : items.length + ' selected'}
          </div>
          <h3>
            {!items.length
              ? 'Try a normal day.'
              : blockers.length
                ? 'Keep your current OS for now.'
                : 'Test your setup on a live USB.'}
          </h3>
          {!items.length ? (
            <p>
              Open a document from class. Call a friend. Play the game your group comes back to every Friday.
              Which of those would stop you switching?
            </p>
          ) : blockers.length ? (
            <p>Try Linux alongside your current setup until you’ve checked these requirements.</p>
          ) : (
            <p>
              Back up first. Boot a live USB, leave the installer closed and check Wi-Fi, sleep, audio and
              your external screen.
            </p>
          )}
        </div>
        {[...blockers, ...items.filter(item => !blockers.includes(item))].map((item) => {
          const source = sources[item.id];
          const warning = blockers.includes(item);
          return (
            <div className="fit-note" key={item.id}>
              <h4>
                {choices.find(([id]) => id === item.id)?.[1]}
                {warning && <span>Check first</span>}
              </h4>
              <p>{item.honestNote}</p>
              {(item.id === 'steam-games' || item.id === 'anticheat-games') && (
                <Link className="inline-link mr-5" to="/games/">Check individual games <ArrowRight size={15} /></Link>
              )}
              {source && (
                <a className="inline-link" href={source[1]} target="_blank" rel="noreferrer">
                  {source[0]} <ArrowUpRight size={14} />
                </a>
              )}
            </div>
          );
        })}
        {!items.length ? (
          <Link className="inline-link" to="/try">
            Start with a browser session <ArrowUpRight size={16} />
          </Link>
        ) : (
          <Link className="inline-link" to="/migration?step=3">
            Review my switch plan <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </section>
  );
}
