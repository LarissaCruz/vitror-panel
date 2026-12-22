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
import TeamPage from './pages/TeamPage';
import InstagramCallbackPage from './pages/InstagramCallbackPage';
import RequirePermission from './components/RequirePermission';
import { AccessProvider } from './lib/access';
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
        <Route path="/instagram/callback" element={<InstagramCallbackPage />} />
        <Route element={<RequireAuth><AccessProvider><Layout /></AccessProvider></RequireAuth>}>
          <Route path="/" element={<RequirePermission permission="dashboard"><DashboardPage /></RequirePermission>} />
          <Route path="/catalogo" element={<RequirePermission permission="catalog"><CatalogPage /></RequirePermission>} />
          <Route path="/anuncios/novo" element={<RequirePermission permission="listing:create"><NewListingPage /></RequirePermission>} />
          <Route path="/anuncios/novo-terreno" element={<RequirePermission permission="listing:create"><NewLandPage /></RequirePermission>} />
          <Route path="/vitrine-equipe" element={<RequirePermission permission="store"><StoreTeamPage /></RequirePermission>} />
          <Route path="/campanhas/nova" element={<RequirePermission permission="campaigns"><NewCampaignPage /></RequirePermission>} />
          <Route path="/equipe" element={<RequirePermission permission="team"><TeamPage /></RequirePermission>} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
