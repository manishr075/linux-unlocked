import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { AppStoreProvider } from './store/AppStoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { LinuxMentorDrawer } from './components/LinuxMentorDrawer';
import { ScrollProgressRail } from './components/MotionPrimitives';
import { SmoothScrollController } from './components/SmoothScrollController';
import { PwaStatusBanner } from './components/PwaStatusBanner';
import { HomePage } from './pages/HomePage';

const TryLinuxPage = lazy(() => import('./pages/TryLinuxPage'));
const DiscoverPage = lazy(() =>
  import('./pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })),
);
const LearnPage = lazy(() =>
  import('./pages/LearnPage').then((m) => ({ default: m.LearnPage })),
);
const ExperiencePage = lazy(() =>
  import('./pages/ExperiencePage').then((m) => ({ default: m.ExperiencePage })),
);
const TerminalPage = lazy(() =>
  import('./pages/TerminalPage').then((m) => ({ default: m.TerminalPage })),
);
const DistributionsPage = lazy(() =>
  import('./pages/DistributionsPage').then((m) => ({ default: m.DistributionsPage })),
);
const CompatibilityPage = lazy(() =>
  import('./pages/CompatibilityPage').then((m) => ({ default: m.CompatibilityPage })),
);
const MigrationPage = lazy(() =>
  import('./pages/MigrationPage').then((m) => ({ default: m.MigrationPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const SourcesPage = lazy(() =>
  import('./pages/SourcesPage').then((m) => ({ default: m.SourcesPage })),
);

const RouteFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center">
    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-lg border border-subtle bg-surface text-xs font-mono text-userspace">
      <span className="w-3.5 h-3.5 rounded-full border-2 border-kernel/30 border-t-kernel-light animate-spin" />
      <span>Loading Linux Unlocked module...</span>
    </div>
  </div>
);

export default function App() {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <AppStoreProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <SmoothScrollController />
            <ScrollProgressRail />
            <div className="min-h-screen flex flex-col bg-[var(--ink)] text-[var(--paper)] antialiased selection:bg-[var(--signal)] selection:text-black">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-kernel focus:text-ink focus:text-xs focus:font-medium"
              >
                Skip to main content
              </a>

              <Header />

              <main id="main-content" tabIndex={-1} className="flex-1">
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/try" element={<TryLinuxPage />} />
                    <Route path="/discover" element={<DiscoverPage />} />
                    <Route path="/learn/:slug?" element={<LearnPage />} />
                    <Route path="/experience" element={<ExperiencePage />} />
                    <Route path="/terminal" element={<TerminalPage />} />
                    <Route path="/distributions" element={<DistributionsPage />} />
                    <Route path="/compatibility" element={<CompatibilityPage />} />
                    <Route path="/migration" element={<MigrationPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/sources" element={<SourcesPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </main>

              <Footer />
              <GlobalSearchModal />
              <LinuxMentorDrawer />
              <PwaStatusBanner />
            </div>
          </BrowserRouter>
        </AppStoreProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
