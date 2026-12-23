import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../store/AppStoreContext';
import { HomeUserView } from '../components/HomeUserView';
const HomeDevView = React.lazy(() =>
  import('../components/HomeDevView').then((m) => ({ default: m.HomeDevView })),
);

export const HomePage: React.FC = () => {
  const { state } = useAppStore();
  const { search, hash } = useLocation();
  if (hash === '#hardware' || new URLSearchParams(search).has('component')) {
    return <Navigate to="/compatibility#hardware-decoder-heading" replace />;
  }
  return state.siteMode === 'dev' ? <HomeDevView /> : <HomeUserView />;
};
