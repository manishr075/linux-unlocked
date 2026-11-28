import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';

export const Footer: React.FC = () => {
  const { resetAllLocalData, setMentorOpen } = useAppStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetAllLocalData();
    setConfirmReset(false);
  };

  return (
    <footer className="border-t border-[#232B3A] bg-[#0A0C10] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#232B3A]">
          <div className="md:col-span-4 space-y-3">
            <Link
              to="/"
              className="inline-block font-display font-bold text-lg text-[#F3F4F6]"
            >
              Linux Unlocked
            </Link>
            <p className="text-sm text-[#9CA3AF] leading-relaxed max-w-sm">
              Your computer. Your freedom. An unbiased, transparent educational atlas and interactive
              sandbox for understanding operating systems, trying Linux safely in your browser, and
              planning a backup-first switch.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setMentorOpen(true)}
                className="text-xs font-medium text-[#60A5FA] hover:underline"
              >
                Open Linux Mentor
              </button>
              <span className="text-[#232B3A]" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-[#F59E0B] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {confirmReset ? 'Click again to clear all local progress' : 'Reset Local Data'}
              </button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h2 className="text-xs font-mono text-[#6B7280]">Discover & Learn</h2>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              <li>
                <Link to="/" className="hover:text-[#F3F4F6] transition-colors">
                  Home Overview
                </Link>
              </li>
              <li>
                <Link to="/discover" className="hover:text-[#F3F4F6] transition-colors">
                  Discover Linux (12 Modules)
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-[#F3F4F6] transition-colors">
                  Linux Atlas (14 Topics)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-mono text-[#6B7280]">Interactive Sandboxes</h2>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              <li>
                <Link to="/experience" className="hover:text-[#F3F4F6] transition-colors">
                  Browser Desktop Simulator
                </Link>
              </li>
              <li>
                <Link to="/terminal" className="hover:text-[#F3F4F6] transition-colors">
                  Terminal Playground
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-mono text-[#6B7280]">Choose, Switch & Verify</h2>
            <ul className="space-y-2 text-sm text-[#9CA3AF]">
              <li>
                <Link to="/distributions" className="hover:text-[#F3F4F6] transition-colors">
                  Distribution Explorer & Quiz
                </Link>
              </li>
              <li>
                <Link to="/compatibility" className="hover:text-[#F3F4F6] transition-colors">
                  Hardware & App Compatibility
                </Link>
              </li>
              <li>
                <Link to="/migration" className="hover:text-[#F3F4F6] transition-colors">
                  8-Step Migration Planner
                </Link>
              </li>
              <li>
                <Link to="/sources" className="hover:text-[#F3F4F6] transition-colors">
                  Central Source Registry
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#F3F4F6] transition-colors">
                  About, Ethics & Local Storage
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p>
            Linux® is the registered trademark of Linus Torvalds in the U.S. and other countries.
            Distribution names and trademarks belong to their respective upstream projects.
          </p>
          <p className="font-mono whitespace-nowrap">
            Safe browser simulations · Zero host shell access
          </p>
        </div>
      </div>
    </footer>
  );
};
