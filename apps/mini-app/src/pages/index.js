import React from 'react';
import HomePage from './home';
import ArtifactListPage from './artifact-list';
import ArtifactDetailPage from './artifact-detail';
import TourDetailPage from './tour-detail';

function getRoute() {
  const path = window.location.pathname;
  if (path === '/artifact-list') return 'artifact-list';
  if (path === '/artifact-detail') return 'artifact-detail';
  if (path === '/tour-detail') return 'tour-detail';
  return 'home';
}

export default function App() {
  const route = getRoute();
  if (route === 'artifact-list') return <ArtifactListPage />;
  if (route === 'artifact-detail') return <ArtifactDetailPage />;
  if (route === 'tour-detail') return <TourDetailPage />;
  return <HomePage />;
}
