import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store/AppStoreContext';
import { HomeUserView } from '../components/HomeUserView';
const HomeDevView = React.lazy(() => import('../components/HomeDevView').then(m => ({ default: m.HomeDevView })));

export const HomePage: React.FC = () => {
  const { state } = useAppStore();
  const [searchParams] = useSearchParams();
  const initialComponent = searchParams.get('component');
  const initialDriverPreset = searchParams.get('driver');

  if (state.siteMode === 'dev') {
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
      initialDriverPreset={null}
    />
  );
};
