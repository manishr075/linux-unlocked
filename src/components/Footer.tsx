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
    <footer className="border-t border-[#27272A] bg-[#080b14] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#27272A]">
          <div className="md:col-span-3 space-y-3">
            <Brand />
            <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-sm">
              Learn Linux in your browser. Your lessons, bookmarks and preferences are saved on this device.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setMentorOpen(true)}
                className="text-xs font-medium text-[#60A5FA] hover:underline"
              >
                Open Linux Mentor
              </button>
              <span className="text-[#27272A]" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#F59E0B] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {confirmReset ? 'Click again to clear all local progress' : 'Reset Local Data'}
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-mono text-[#8F8F99]">Discover & Learn</h2>
            <ul className="space-y-2 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/" className="hover:text-[#FAFAFA] transition-colors">
                  Home Overview
                </Link>
              </li>
              <li>
                <Link to="/discover" className="hover:text-[#FAFAFA] transition-colors">
                  Discover Linux (12 Modules)
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-[#FAFAFA] transition-colors">
                  Linux Atlas (14 Topics)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-mono text-[#8F8F99]">Interactive Sandboxes</h2>
            <ul className="space-y-2 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/experience" className="hover:text-[#FAFAFA] transition-colors">
                  Browser Desktop Simulator
                </Link>
              </li>
              <li>
                <Link to="/terminal" className="hover:text-[#FAFAFA] transition-colors">
                  Terminal Playground
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-mono text-[#8F8F99]">Choose, Switch & Verify</h2>
            <ul className="space-y-2 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/distributions" className="hover:text-[#FAFAFA] transition-colors">
                  Distribution Explorer & Quiz
                </Link>
              </li>
              <li>
                <Link to="/compatibility" className="hover:text-[#FAFAFA] transition-colors">
                  Hardware & App Compatibility
                </Link>
              </li>
              <li>
                <Link to="/migration" className="hover:text-[#FAFAFA] transition-colors">
                  8-Step Migration Planner
                </Link>
              </li>
              <li>
                <Link to="/sources" className="hover:text-[#FAFAFA] transition-colors">
                  Central Source Registry
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#FAFAFA] transition-colors">
                  About, Ethics & Local Storage
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#8F8F99]">
          <p>
            Linux® is the registered trademark of Linus Torvalds in the U.S. and other countries.
            Distribution names and trademarks belong to their respective upstream projects.
          </p>
          <p className="font-mono">
            {online ? 'Simulated desktop and terminal' : 'Offline · Using the saved site'}
          </p>
        </div>
      </div>
    </footer>
  );
};
