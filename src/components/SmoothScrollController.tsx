import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useDocumentRouteMeta } from '../utils/routeMeta';
import { useAppStore } from '../store/AppStoreContext';

gsap.registerPlugin(ScrollTrigger);

/**
 * Coordinates Lenis smooth scrolling, GSAP ScrollTrigger ticks,
 * SPA route scroll resets, and URL ?mode=user|dev synchronization.
 */
export const SmoothScrollController: React.FC = () => {
  const { pathname, hash, search } = useLocation();
  const { setSiteMode } = useAppStore();
  const lenisRef = useRef<Lenis | null>(null);

  const lastAppliedModeSearchRef = useRef<string | null>(null);

  useDocumentRouteMeta();

  // Apply ?mode=user|dev once per URL search change without locking header toggle
  useEffect(() => {
    if (lastAppliedModeSearchRef.current === search) return;
    lastAppliedModeSearchRef.current = search;
    const params = new URLSearchParams(search);
    const modeParam = params.get('mode');
    if (modeParam === 'dev' || modeParam === 'user') {
      setSiteMode(modeParam);
    }
  }, [search, setSiteMode]);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      prevent: (node) =>
        Boolean(
          node instanceof Element &&
            node.closest('[data-lenis-prevent], .overflow-y-auto, pre, textarea'),
        ),
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Scroll reset or anchor jump on route change
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { immediate: true });
        } else {
          target.scrollIntoView();
        }
        return;
      }
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
};
