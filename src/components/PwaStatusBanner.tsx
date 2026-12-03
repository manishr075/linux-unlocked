import React from 'react';
import { CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export const PwaStatusBanner: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh && !offlineReady) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-40 max-w-xs rounded-lg border border-[#3F3F46] bg-[#101012]/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl text-xs text-[#FAFAFA] flex items-center gap-2.5"
    >
      {needRefresh ? (
        <>
          <RefreshCw className="w-4 h-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
          <span className="flex-1">Update cached for Linux Unlocked.</span>
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="px-2.5 py-1 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white font-medium whitespace-nowrap"
          >
            Reload
          </button>
        </>
      ) : (
        <>
          <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
          <span className="flex-1 text-[#A1A1AA]">Ready for offline study.</span>
        </>
      )}
      <button
        type="button"
        onClick={() => {
          setOfflineReady(false);
          setNeedRefresh(false);
        }}
        aria-label="Dismiss offline status notice"
        className="p-1 rounded text-[#8F8F99] hover:text-[#FAFAFA]"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

