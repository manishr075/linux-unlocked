import React, { useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export const PwaStatusBanner: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timer = window.setTimeout(() => setOfflineReady(false), 4000);
    return () => window.clearTimeout(timer);
  }, [offlineReady, needRefresh, setOfflineReady]);

  if (!needRefresh) {
    return offlineReady ? <span className="sr-only" role="status">Ready for offline study.</span> : null;
  }

  return (
    <div role="status"
      className="no-print fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-40 max-w-[min(20rem,100%-1.5rem)] rounded-lg border border-active bg-surface shadow-xl px-3.5 py-2.5 text-xs text-white flex items-center gap-2.5">
      <RefreshCw className="w-4 h-4 text-kernel-light shrink-0" />
      <span className="flex-1">An update is ready.</span>
      <button type="button" onClick={() => void updateServiceWorker(true)}
        className="px-3 py-2 rounded-md bg-kernel text-white font-medium">
        Reload
      </button>
      <button type="button" onClick={() => setNeedRefresh(false)}
        aria-label="Dismiss update notice" className="p-2 rounded text-muted hover:text-white">
        <X size={16} />
      </button>
    </div>
  );
};
