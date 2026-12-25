import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BookOpen, Check, Compass, Monitor, Terminal } from 'lucide-react';
import { lessonChecks } from '../data/lessonChecks';
import { useAppStore } from '../store/AppStoreContext';
import { QuickTerminal } from './QuickTerminal';
import { SwitchFit } from './SwitchFit';
import { BootTour } from './BootTour';

const marsImage = import.meta.env.BASE_URL + 'atlas/ingenuity-preview.webp';

const exercises = [
  ['whoami', 'Find your username', 'The shell prints the account running the command.'],
  ['pwd', 'Locate yourself', 'Print the full path to your current directory.'],
  ['ls', 'Look around', 'List the visible files and folders in this directory.'],
  ['uname -r', 'Identify the kernel', 'Read the kernel release of this simulated machine.'],
];

function FirstCommands() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <section className="practice site-width" aria-labelledby="practice-heading" id="practice">
      <div>
        <div className="chapter-label">04 / Shell practice</div>
        <h2 id="practice-heading">
          Your first
          <br /> four commands<span>.</span>
        </h2>
        <p className="tool-copy">
          Type each command or tap it below the prompt. Everything runs in a simulation on this page.
        </p>
        <ol>
          {exercises.map(([cmd, name, detail]) => (
            <li key={cmd} data-complete={done.includes(cmd)}>
              <span>{done.includes(cmd) && <Check size={13} aria-label="Done" />}</span>
              <div>
                <strong>{name}</strong>
                <p>{detail}</p>
              </div>
              <code>{cmd}</code>
            </li>
          ))}
        </ol>
        <div role="status">
          {done.length === exercises.length && (
            <Link to="/terminal" className="inline-link">
              All four done. Try a mission <ArrowRight size={17} />
            </Link>
          )}
        </div>
      </div>
      <QuickTerminal
        onSuccess={(cmd) =>
          setDone((prev) =>
            prev.includes(cmd) || !exercises.some(([name]) => name === cmd) ? prev : [...prev, cmd],
          )
        }
      />
    </section>
  );
}

export function LearningIntro() {
  const { state } = useAppStore();
  // The checks follow the lesson order. Leave the full lesson text on the reader route.
  const lessons = Object.keys(lessonChecks);
  const remaining = lessons.filter((id) => !state.completedDiscoverIds.includes(id));
  const completed = lessons.length - remaining.length;
  const nextLesson = remaining.length ? '/discover?module=' + remaining[0] : '/discover';
  const paths = [
    {
      id: 'book',
      icon: BookOpen,
      title: completed && remaining.length ? 'Resume lessons' : 'Linux basics',
      to: nextLesson,
      text: completed
        ? completed + ' of ' + lessons.length + ' lessons complete'
        : 'Learn what a kernel does and how the parts of a Linux system fit together.',
    },
    {
      id: 'terminal',
      icon: Terminal,
      title: 'Terminal playground',
      to: '/terminal',
      text: 'Create files, filter text and solve shell challenges in a sandbox.',
    },
    {
      id: 'display',
      icon: Monitor,
      title: 'Desktop layouts',
      to: '/experience',
      text: 'Compare four ways to arrange your windows in a lightweight simulator.',
    },
    {
      id: 'compass',
      icon: Compass,
      title: 'Distro finder',
      to: '/distributions#quiz',
      text: 'Answer six questions and compare the distributions that fit your needs.',
    },
  ];

  return (
    <>
      <BootTour />
      <SwitchFit />
      <section aria-labelledby="history-heading" className="site-width history-window">
        <div>
          <div className="chapter-label">From the Linux Atlas</div>
          <h2 id="history-heading">Linux flew<br/> on Mars<span>.</span></h2>
          <p>NASA planned five flights. Ingenuity made 72. Find out what the helicopter’s Linux computer did above the surface of Mars.</p>
          <div>
            <Link to="/learn/ingenuity/" className="inline-link">Read the story <ArrowUpRight size={17}/></Link>
            <Link to="/learn/history/" className="inline-link">Explore Linux history <ArrowRight size={17}/></Link>
          </div>
        </div>
        <figure>
          <img width="800" height="470" loading="lazy" fetchPriority="low" decoding="async" alt="Illustration of the Ingenuity helicopter in flight over Mars" src={marsImage}/>
          <figcaption>Artist’s concept · NASA/JPL-Caltech</figcaption>
        </figure>
      </section>
      <section className="site-width path-section" aria-labelledby="paths">
        <div className="chapter-label">03 / Learning paths</div>
        <div className="section-heading">
          <h2 id="paths">
            Choose your path<span>.</span>
          </h2>
          <Link className="inline-link" to="/learn/">
            Browse Linux Atlas <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="learning-paths">
          {paths.map(({ id, icon: Icon, title, text, to }) => (
            <Link key={id} to={to} className={'path-card path-' + id}>
              <Icon className="path-icon" strokeWidth={1.6} />
              <h3>{title}</h3>
              <p>{text}</p>
              <ArrowUpRight className="path-arrow" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      <FirstCommands />
    </>
  );
}
