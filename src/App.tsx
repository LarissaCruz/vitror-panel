import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import type { ReactElement } from 'react';
import Layout from './Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CatalogPage from './pages/CatalogPage';
import NewListingPage from './pages/NewListingPage';
import NewLandPage from './pages/NewLandPage';
import StoreTeamPage from './pages/StoreTeamPage';
import NewCampaignPage from './pages/NewCampaignPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import { getToken } from './lib/auth';

function RequireAuth({ children }: { children: ReactElement }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

function PublicOnly({ children }: { children: ReactElement }) {
  return getToken() ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/privacidade" element={<PrivacyPolicyPage />} />
        <Route element={<RequireAuth><Layout /></RequireAuth>}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/anuncios/novo" element={<NewListingPage />} />
          <Route path="/anuncios/novo-terreno" element={<NewLandPage />} />
          <Route path="/vitrine-equipe" element={<StoreTeamPage />} />
          <Route path="/campanhas/nova" element={<NewCampaignPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
