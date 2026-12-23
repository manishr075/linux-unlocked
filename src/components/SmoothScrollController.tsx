import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useDocumentRouteMeta } from '../utils/routeMeta';
import { useAppStore } from '../store/AppStoreContext';

export function SmoothScrollController() {
  const { pathname, hash, search, key } = useLocation();
  const { setSiteMode } = useAppStore();
  useDocumentRouteMeta();

  useEffect(() => {
    const params = new URLSearchParams(search);
    const mode = params.get('mode');
    if (mode === 'dev' || mode === 'user') setSiteMode(mode);
    else if (params.has('driver')) setSiteMode('dev');
  }, [search, setSiteMode]);

  // Clicking Home from halfway through the tour should also return to the intro.
  const homeKey = pathname === '/' && !hash && !search ? key : null;
  useLayoutEffect(() => {
    if (window.location.hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname, homeKey]);

  // Lazy routes may still be showing the loading boundary at navigation time.
  const componentLink = pathname === '/' && new URLSearchParams(search).has('component');
  const anchor = hash.slice(1) || (componentLink ? 'hardware' : '');
  useEffect(() => {
    if (!anchor) return;
    const reveal = () => {
      const target = document.getElementById(anchor);
      if (!target) return false;
      target.scrollIntoView({ behavior: 'instant' });
      return true;
    };
    if (reveal()) return;
    const observer = new MutationObserver(() => { if (reveal()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => observer.disconnect(), 8000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [anchor, key]);

  return null;
}
