import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  LockOpen,
  Monitor,
  PackageCheck,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { MotherboardViewer } from './MotherboardViewer';
import { DISTRIBUTIONS } from '../data/distributions';
import { COMPATIBILITY_ENTRIES } from '../data/compatibility';
import { filterTranslatorEntries, type WindowsToLinuxEntry } from '../data/appTranslator';
import { useAppStore } from '../store/AppStoreContext';
import { DistroEmblem } from './SharedVisuals';
import { EASE_EDITORIAL, RevealBlock, SpotlightCard } from './MotionPrimitives';

const QUICK_GOALS = [
  {
    id: 'beginner',
    label: 'Familiar Windows-like Desktop',
    recommended: ['linux-mint', 'zorin-os'],
    reason: 'Classic bottom taskbar, zero-surprise LTS updates, and welcoming onboarding.',
  },
  {
    id: 'developer',
    label: 'Modern Developer Workstation',
    recommended: ['fedora', 'ubuntu'],
    reason: 'Fresh kernels, native containers, and reliable hardware support.',
  },
  {
    id: 'gaming',
    label: 'PC Gaming & GPU Ready',
    recommended: ['pop-os', 'fedora'],
    reason: 'Streamlined NVIDIA/AMD graphics setup with up-to-date Steam/Proton drivers.',
  },
  {
    id: 'older',
    label: 'Revive an Older Laptop',
    recommended: ['linux-mint', 'debian'],
    reason: 'Lightweight desktops that stay responsive even on 4–8 GB RAM.',
  },
];

const DESKTOP_LOOKS = [
  {
    id: 'cinnamon',
    label: 'Cinnamon Classic',
    distro: 'Linux Mint',
    note: 'Familiar bottom panel, instant start menu & zero-friction transition from Windows.',
  },
  {
    id: 'gnome',
    label: 'GNOME Minimal',
    distro: 'Fedora / Ubuntu',
    note: 'Clean top bar, trackpad workspace gestures & distraction-free flow.',
  },
  {
    id: 'kde',
    label: 'KDE Plasma',
    distro: 'openSUSE / Kubuntu',
    note: 'Sharp customization, crisp scaling & familiar control settings.',
  },
  {
    id: 'tiling',
    label: 'Tiling / COSMIC',
    distro: 'Pop!_OS / Hyprland',
    note: 'Automatic side-by-side window splits controlled cleanly from keyboard.',
  },
] as const;

interface HomeUserViewProps {
  initialComponent: string | null;
  initialDriverPreset: string | null;
}

export const HomeUserView: React.FC<HomeUserViewProps> = ({
  initialComponent,
  initialDriverPreset,
}) => {
  const { setSiteMode, updateDesktopPrefs } = useAppStore();
  const [selectedGoal, setSelectedGoal] = useState(QUICK_GOALS[0].id);
  const [desktopLook, setDesktopLook] = useState<(typeof DESKTOP_LOOKS)[number]['id']>('cinnamon');
  const [translatorQuery, setTranslatorQuery] = useState('');
  const [translatorCat, setTranslatorCat] =
    useState<WindowsToLinuxEntry['category'] | 'All'>('All');

  const currentGoal = QUICK_GOALS.find((g) => g.id === selectedGoal) ?? QUICK_GOALS[0];
  const activeLookSpec = DESKTOP_LOOKS.find((l) => l.id === desktopLook) ?? DESKTOP_LOOKS[0];

  const verifiedCount = COMPATIBILITY_ENTRIES.filter((c) => c.status === 'Verified compatible').length;
  const issuesCount = COMPATIBILITY_ENTRIES.filter((c) => c.status === 'Known issues').length;

  return (
    <div
      data-testid="home-user-view"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 pt-6 pb-10"
    >
      {/* CALM HUMAN HERO + CLEAN 3D PC ANATOMY STAGE */}
      <section aria-labelledby="hero-heading" className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-3.5">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
              <span className="px-2 py-0.5 rounded-full bg-[#101012] border border-[#27272A] text-[#10B981] font-medium">
                User Guide Mode
              </span>
              <span>Plain-English switching · Test safely before changing anything</span>
            </div>

            <m.h1
              id="hero-heading"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
              className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.6rem] leading-[1.04] tracking-tight text-[#FAFAFA]"
            >
              Your computer.{' '}
              <span className="text-[#A1A1AA]">Minus the frustration.</span>
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: EASE_EDITORIAL }}
              className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-2xl"
            >
              See what lives inside your PC, check whether your daily apps &amp; Wi-Fi work cleanly, test-drive a Linux desktop right in this tab, and switch safely — with or without a USB stick.
            </m.p>
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2.5">
            <Link
              to="/experience"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#09090B] text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Monitor className="w-4 h-4" />
              <span>Try Desktop Free</span>
            </Link>
            <Link
              to="/migration"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#101012] hover:bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] text-[#FAFAFA] text-sm font-medium transition-colors whitespace-nowrap"
            >
              <span>Safe Switch Planner</span>
              <ArrowRight className="w-4 h-4 text-[#A1A1AA]" />
            </Link>
          </div>
        </div>

        <m.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: EASE_EDITORIAL }}
        >
          <MotherboardViewer
            initialComponent={initialComponent}
            initialDriverPreset={initialDriverPreset}
          />
        </m.div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#101012] border border-[#27272A] text-xs">
          <div className="flex items-center gap-2 text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>
              Want GLSL thermal shaders, Rigid-Body physics, kernel syscall traces &amp; terminal labs instead?
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSiteMode('dev')}
            className="inline-flex items-center gap-1.5 font-mono text-[#60A5FA] hover:underline shrink-0"
          >
            <Code2 className="w-3.5 h-3.5" />
            Switch to Dev Mode (Alt+M) →
          </button>
        </div>
      </section>

      {/* WINDOWS / MACOS -> LINUX APP TRANSLATOR (FIRST QUESTION REAL SWITCHERS ASK) */}
      <RevealBlock>
        <section aria-labelledby="apps-heading" className="space-y-5 pt-10 border-t border-[#27272A]">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-medium text-[#60A5FA]">First Check: Your Daily Apps</p>
              <h2 id="apps-heading" className="font-display font-semibold text-2xl sm:text-3xl text-[#FAFAFA]">
                Will the apps you already rely on work cleanly?
              </h2>
              <p className="text-xs sm:text-sm text-[#A1A1AA]">
                Search any Windows/Mac program below for honest native replacements — including clear warnings on Adobe Creative Cloud and kernel anti-cheat blockers.
              </p>
            </div>
            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#8F8F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={translatorQuery}
                onChange={(e) => setTranslatorQuery(e.target.value)}
                placeholder="Try Photoshop, Word, Disk, Steam..."
                aria-label="Translate Windows or macOS app to Linux equivalent"
                className="w-full pl-8 pr-3 py-2 text-xs rounded-md bg-[#101012] border border-[#27272A] focus:border-[#3B82F6] focus:outline-none text-[#FAFAFA] placeholder-[#8F8F99]"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter app translator categories">
              {(['All', 'System Tools', 'Daily & Utilities', 'Productivity & Dev', 'Creative & Gaming'] as const).map(
                (cat) => {
                  const active = translatorCat === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTranslatorCat(cat)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        active
                          ? 'bg-[#FAFAFA] border-[#FAFAFA] text-[#09090B] font-semibold'
                          : 'bg-[#09090B] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                },
              )}
            </div>

            <div className="overflow-x-auto rounded-md border border-[#27272A] bg-[#09090B]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#27272A] text-[11px] text-[#8F8F99] bg-[#0C0C0F]">
                    <th className="py-2.5 px-4 font-medium">Windows / macOS</th>
                    <th className="py-2.5 px-4 font-medium">What to Use on Linux</th>
                    <th className="py-2.5 px-4 font-medium">Honest Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {filterTranslatorEntries(translatorQuery, translatorCat)
                    .slice(0, 6)
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-[#101012] transition-colors">
                        <td className="py-3 px-4 font-medium text-[#FAFAFA] whitespace-nowrap">
                          {item.legacyApp}
                        </td>
                        <td className="py-3 px-4 text-[#A1A1AA]">
                          <div className="text-[#D4D4D8]">{item.linuxEquivalent}</div>
                          <div className="text-[11px] text-[#8F8F99] mt-0.5">{item.note}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={
                              item.verdict === 'Native Linux App'
                                ? 'text-[#34D399]'
                                : item.verdict === 'Open Alternative'
                                  ? 'text-[#60A5FA]'
                                  : 'text-[#F59E0B]'
                            }
                          >
                            {item.verdict}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </RevealBlock>

      {/* DESKTOP STYLE PREVIEW + NO TELEMETRY OWNERSHIP */}
      <RevealBlock>
        <section aria-labelledby="feel-heading" className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-10 border-t border-[#27272A]">
          <SpotlightCard className="md:col-span-7 rounded-lg border border-[#27272A] bg-[#101012] p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#8F8F99]">
                <span>Pick how your desktop looks &amp; feels</span>
                <span className="font-mono text-[#60A5FA]">{activeLookSpec.distro}</span>
              </div>
              <h2 id="feel-heading" className="font-display font-semibold text-2xl text-[#FAFAFA]">
                Familiar Windows layout or clean Mac minimalism — your choice
              </h2>
              <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
                Want a classic Start Menu taskbar, trackpad workspace swipes, or auto-tiled windows? Preview a style below and launch it right inside our safe browser simulator.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DESKTOP_LOOKS.map((look) => {
                const active = look.id === desktopLook;
                return (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => setDesktopLook(look.id)}
                    className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      active ? 'text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA] bg-[#09090B]'
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="user-look-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-[#3B82F6]"
                      />
                    )}
                    <span className="relative z-10">{look.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#FAFAFA]">
                <span>{activeLookSpec.label}</span>
                <span className="text-[#10B981]">No Forced Updates</span>
              </div>
              <p className="text-xs text-[#A1A1AA]">{activeLookSpec.note}</p>
            </div>

            <Link
              to="/experience"
              onClick={() => updateDesktopPrefs({ layoutPreset: desktopLook })}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#60A5FA] hover:underline"
            >
              Launch {activeLookSpec.label} in Browser Simulator →
            </Link>
          </SpotlightCard>

          <div className="md:col-span-5 grid grid-cols-1 gap-4">
            <SpotlightCard className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#34D399]">
                <LockOpen className="w-4 h-4" />
                Zero Ads, Telemetry, or Forced Restarts
              </div>
              <h3 className="text-lg font-semibold text-[#FAFAFA]">
                Your computer stays yours after installing
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Updates never hijack shutdown or force cloud account sign-ins. You stay in complete control of restarts and offline privacy.
              </p>
            </SpotlightCard>

            <SpotlightCard className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#60A5FA]">
                <PackageCheck className="w-4 h-4" />
                One Built-In Software Center
              </div>
              <h3 className="text-lg font-semibold text-[#FAFAFA]">
                Stop hunting websites for risky “.exe” files
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Install Chrome, Steam, VLC, LibreOffice, or Blender cleanly from signed Linux stores with per-app privacy toggles (like mobile app permissions).
              </p>
            </SpotlightCard>
          </div>
        </section>
      </RevealBlock>

      {/* PICK A DISTRO + SAFE MIGRATION */}
      <RevealBlock>
        <section className="space-y-6 pt-10 border-t border-[#27272A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#8F8F99]">Zero-Guesswork Matcher</p>
              <h2 className="font-display font-semibold text-2xl sm:text-3xl text-[#FAFAFA]">
                Which Linux version fits your PC?
              </h2>
            </div>
            <Link
              to="/distributions#quiz"
              className="text-xs sm:text-sm font-medium text-[#60A5FA] hover:underline whitespace-nowrap"
            >
              Take the 6-Question Match Quiz →
            </Link>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Pick a goal">
            {QUICK_GOALS.map((g) => {
              const active = selectedGoal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedGoal(g.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'bg-[#101012] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-[#27272A] bg-[#101012] p-5 space-y-4">
            <p className="text-sm text-[#A1A1AA]">{currentGoal.reason}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentGoal.recommended.map((id) => {
                const distro = DISTRIBUTIONS.find((d) => d.id === id);
                if (!distro) return null;
                return (
                  <div
                    key={distro.id}
                    className="p-4 rounded-lg bg-[#09090B] border border-[#27272A] flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <DistroEmblem id={distro.id} size={36} />
                      <div>
                        <h3 className="text-base font-semibold text-[#FAFAFA]">{distro.name}</h3>
                        <p className="text-xs text-[#A1A1AA] mt-0.5">{distro.tagline}</p>
                      </div>
                    </div>
                    <Link
                      to={`/distributions?inspect=${distro.id}`}
                      className="text-xs font-medium text-[#60A5FA] hover:underline shrink-0"
                    >
                      Details →
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </RevealBlock>

      {/* SAFETY + MIGRATION ROADMAP */}
      <RevealBlock>
        <section className="rounded-lg border border-[#27272A] bg-[#101012] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3 text-xs text-[#8F8F99]">
              <span className="inline-flex items-center gap-1 text-[#10B981]">
                <CheckCircle2 className="w-3.5 h-3.5" /> {verifiedCount} verified hardware entries
              </span>
              <span>·</span>
              <span className="text-[#F59E0B]">{issuesCount} honest caveats</span>
            </div>
            <h2 className="font-display font-semibold text-2xl text-[#FAFAFA]">
              Ready to try Linux safely (even without a USB flash drive)?
            </h2>
            <p className="text-sm text-[#A1A1AA]">
              Use our step-by-step switcher planner covering backups, BitLocker keys, Live USB, and No-USB temporary partition booting.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/migration"
              className="px-4 py-2.5 rounded-md bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#09090B] text-sm font-semibold transition-colors"
            >
              Open Safe Switch Planner →
            </Link>
            <Link
              to="/compatibility"
              className="px-4 py-2.5 rounded-md bg-[#09090B] hover:bg-[#18181B] border border-[#27272A] text-[#FAFAFA] text-sm font-medium transition-colors"
            >
              Check PC Compatibility
            </Link>
          </div>
        </section>
      </RevealBlock>
    </div>
  );
};

