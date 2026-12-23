import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BookOpen, Monitor } from 'lucide-react';
import { DISCOVER_MODULES } from '../data/discover';
import { useAppStore } from '../store/AppStoreContext';
import { QuickTerminal } from './QuickTerminal';

export function LearningIntro() {
  const { state } = useAppStore();
  const remaining = DISCOVER_MODULES.filter(m => !state.completedDiscoverIds.includes(m.id));
  const completed = DISCOVER_MODULES.length - remaining.length;
  const nextLesson = remaining.length ? '/discover?module=' + remaining[0].id : '/discover';
  const paths = [
    { icon: 'book', title: 'Linux basics', to: nextLesson,
      text: completed ? completed + ' of ' + DISCOVER_MODULES.length + ' lessons complete' : 'Learn the essentials in ' + DISCOVER_MODULES.length + ' short, interactive lessons.' },
    { icon: 'terminal', title: 'Terminal playground', to: '/terminal', text: 'Practice commands with guided challenges and instant feedback.' },
    { icon: 'display', title: 'Desktop simulator', to: '/experience', text: 'Try four desktop layouts and explore Linux apps.' },
    { icon: 'compass', title: 'Distro finder', to: '/distributions#quiz', text: 'Find a Linux distribution that fits your computer and your goals.' },
  ];

  return (
    <>
      <section className="landscape" aria-labelledby="hero-heading">
        <div className="site-width hero-grid">
          <div className="hero-intro">
            <h1 id="hero-heading">Learn Linux <br /><span>by doing.</span></h1>
            <p>Run commands, explore a Linux desktop, and find your first distro. All in your browser, with nothing to install.</p>
            <div className="hero-actions">
              <Link className="action primary" to={nextLesson}>
                {!completed ? 'Start learning' : remaining.length ? 'Resume lessons' : 'Review lessons'}
                <ArrowRight size={18} />
              </Link>
              <Link className="action" to="/experience"><Monitor size={18} /> Try desktop</Link>
            </div>
          </div>
          <QuickTerminal />
        </div>
      </section>

      <section className="site-width path-section" aria-labelledby="paths">
        <div className="section-heading">
          <h2 id="paths">Choose your path</h2>
          <Link className="inline-link" to="/learn"><BookOpen size={17} /> Linux Atlas <ArrowUpRight size={16} /></Link>
        </div>
        <div className="learning-paths">
          {paths.map(({ icon, title, text, to }) => (
            <Link key={icon} to={to} className={'path-card path-' + icon}>
              <img src={import.meta.env.BASE_URL + icon + '.webp'} width="58" height="54" alt="" />
              <ArrowUpRight size={20} aria-hidden="true" />
              <h3>{title}</h3><p>{text}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
