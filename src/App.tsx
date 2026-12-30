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
import TermsPage from './pages/TermsPage';
import DeleteAccountPage from './pages/DeleteAccountPage';
import SupportPage from './pages/SupportPage';
import TeamPage from './pages/TeamPage';
import InstagramCallbackPage from './pages/InstagramCallbackPage';
import InstagramPage from './pages/InstagramPage';
import NewItemPage from './pages/NewItemPage';
import SectionsPage from './pages/SectionsPage';
import RequirePermission from './components/RequirePermission';
import { AccessProvider, useAccess } from './lib/access';
import { getToken } from './lib/auth';

function RequireAuth({ children }: { children: ReactElement }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

function PublicOnly({ children }: { children: ReactElement }) {
  return getToken() ? <Navigate to="/" replace /> : children;
}

// Sem loja cadastrada, o primeiro acesso vai para a vitrine (cadastro da loja),
// não para o dashboard.
function HomePage() {
  const { stores, loading } = useAccess();

  if (loading) {
    return (
      <main className="flex-1 p-4 sm:p-gutter-xl">
        <p className="font-body text-body-sm text-on-surface-variant">Carregando...</p>
      </main>
    );
  }

  if (stores.length === 0) return <Navigate to="/vitrine-equipe" replace />;

  return <RequirePermission permission="dashboard"><DashboardPage /></RequirePermission>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/privacidade" element={<PrivacyPolicyPage />} />
        <Route path="/termos" element={<TermsPage />} />
        <Route path="/excluir-conta" element={<DeleteAccountPage />} />
        <Route path="/suporte" element={<SupportPage />} />
        <Route path="/instagram/callback" element={<InstagramCallbackPage />} />
        <Route path="/secoes" element={<SectionsPage />} />
        <Route element={<RequireAuth><AccessProvider><Layout /></AccessProvider></RequireAuth>}>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogo" element={<RequirePermission permission="catalog"><CatalogPage /></RequirePermission>} />
          <Route path="/anuncios/novo" element={<RequirePermission permission="listing:create"><NewListingPage /></RequirePermission>} />
          <Route path="/anuncios/novo-terreno" element={<RequirePermission permission="listing:create"><NewLandPage /></RequirePermission>} />
          <Route path="/anuncios/novo/:section" element={<RequirePermission permission="listing:create"><NewItemPage /></RequirePermission>} />
          <Route path="/vitrine-equipe" element={<RequirePermission permission="store" allowWhenNoStore><StoreTeamPage /></RequirePermission>} />
          <Route path="/campanhas/nova" element={<RequirePermission permission="campaigns"><NewCampaignPage /></RequirePermission>} />
          <Route path="/instagram" element={<RequirePermission permission="campaigns"><InstagramPage /></RequirePermission>} />
          <Route path="/equipe" element={<RequirePermission permission="team"><TeamPage /></RequirePermission>} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
