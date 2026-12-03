import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store/AppStoreContext';
import { HomeUserView } from '../components/HomeUserView';
import { HomeDevView } from '../components/HomeDevView';

export const HomePage: React.FC = () => {
  const { state } = useAppStore();
  const [searchParams] = useSearchParams();
  const initialComponent = searchParams.get('component');
  const initialDriverPreset = searchParams.get('driver');

  const effectiveMode =
    initialDriverPreset || state.siteMode === 'dev' ? 'dev' : 'user';

  if (effectiveMode === 'dev') {
    return (
      <HomeDevView
        initialComponent={initialComponent}
        initialDriverPreset={initialDriverPreset}
      />
    );
  }

  return (
    <HomeUserView
      initialComponent={initialComponent}
      initialDriverPreset={initialDriverPreset}
    />
  );
};
