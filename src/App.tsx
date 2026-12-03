import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { AppStoreProvider } from './store/AppStoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { LinuxMentorDrawer } from './components/LinuxMentorDrawer';
import { ScrollProgressRail } from './components/MotionPrimitives';
import { PwaStatusBanner } from './components/PwaStatusBanner';
import { useDocumentRouteMeta } from './utils/routeMeta';
import { HomePage } from './pages/HomePage';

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

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();
  useDocumentRouteMeta();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
};

const RouteFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center">
    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-lg border border-[#27272A] bg-[#101012] text-xs font-mono text-[#A1A1AA]">
      <span className="w-3.5 h-3.5 rounded-full border-2 border-[#3B82F6]/30 border-t-[#60A5FA] animate-spin" />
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
            <ScrollToTop />
            <ScrollProgressRail />
            <div className="min-h-screen flex flex-col bg-[#09090B] text-[#FAFAFA] antialiased selection:bg-[#3B82F6]/30 selection:text-white">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#3B82F6] focus:text-white focus:text-xs focus:font-medium"
              >
                Skip to main content
              </a>

              <Header />

              <main id="main-content" className="flex-1">
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/discover" element={<DiscoverPage />} />
                    <Route path="/learn" element={<LearnPage />} />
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
