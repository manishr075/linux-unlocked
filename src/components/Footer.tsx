import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brand } from './Header';
import { RotateCcw } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';

export const Footer: React.FC = () => {
  const { resetAllLocalData, setMentorOpen } = useAppStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetAllLocalData();
    setConfirmReset(false);
  };

  return (
    <footer className="border-t border-subtle bg-ink mt-16">
      <div className="site-width py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-subtle">
          <div className="md:col-span-3 space-y-3">
            <Brand />
            <p className="text-sm text-userspace leading-relaxed max-w-sm">
              Learn Linux in your browser. Your lessons, bookmarks and preferences are saved on this device.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => setMentorOpen(true)}
                className="min-h-11 text-sm font-medium text-kernel-light hover:underline"
              >
                Open Linux Mentor
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-11 inline-flex items-center gap-1.5 text-sm text-userspace hover:text-[#F59E0B] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {confirmReset ? 'Click again to clear all local progress' : 'Reset local data'}
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs uppercase tracking-widest font-mono text-kernel-light">Learn</h2>
            <ul className="text-sm text-userspace [&_a]:inline-flex [&_a]:items-center [&_a]:min-h-10 md:[&_a]:min-h-8">
              <li>
                <Link to="/" className="hover:text-paper transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/discover" className="hover:text-paper transition-colors">
                  Linux basics
                </Link>
              </li>
              <li>
                <Link to="/learn/" className="hover:text-paper transition-colors">
                  Linux Atlas
                </Link>
              </li>
              <li>
                <Link to="/learn/history/" className="hover:text-paper transition-colors">History of Linux</Link>
              </li>
              <li>
                <Link to="/learn/achievements/" className="hover:text-paper transition-colors">Achievements</Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs uppercase tracking-widest font-mono text-kernel-light">Practice</h2>
            <ul className="text-sm text-userspace [&_a]:inline-flex [&_a]:items-center [&_a]:min-h-10 md:[&_a]:min-h-8">
              <li>
                <Link to="/experience" className="hover:text-paper transition-colors">
                  Desktop simulator
                </Link>
              </li>
              <li>
                <Link to="/terminal" className="hover:text-paper transition-colors">
                  Terminal playground
                </Link>
              </li>
              <li><Link className="hover:text-paper" to="/try">Live Linux desktop</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs uppercase tracking-widest font-mono text-kernel-light">Switch</h2>
            <ul className="text-sm text-userspace [&_a]:inline-flex [&_a]:items-center [&_a]:min-h-10 md:[&_a]:min-h-8">
              <li><Link className="hover:text-paper" to="/games/">Game compatibility</Link></li>
              <li>
                <Link to="/distributions" className="hover:text-paper transition-colors">
                  Distro explorer
                </Link>
              </li>
              <li>
                <Link to="/compatibility" className="hover:text-paper transition-colors">
                  Compatibility guide
                </Link>
              </li>
              <li>
                <Link to="/migration" className="hover:text-paper transition-colors">
                  Migration planner
                </Link>
              </li>
              <li>
                <Link to="/sources" className="hover:text-paper transition-colors">
                  Sources
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-paper transition-colors">
                  About & local data
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-muted">
          <p>
            Linux® is the registered trademark of Linus Torvalds in the U.S. and other countries.
            Distribution names and trademarks belong to their respective upstream projects.
          </p>
          <p className="font-mono">
            {online ? 'Live Linux and guided simulations' : 'Offline · Using the saved site'}
          </p>
        </div>
      </div>
    </footer>
  );
};
