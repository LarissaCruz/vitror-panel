import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { clearSession } from './lib/auth';
import { useAccess } from './lib/access';
import SupportAssistant from './components/SupportAssistant';
import type { PanelPermission } from './lib/permissions';

const titles: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Dashboard de desempenho', subtitle: 'Resumo do desempenho da sua loja.' },
  '/catalogo': { title: 'Gestão de catálogo', subtitle: 'Acompanhe e gerencie seus anúncios publicados na Vitror.' },
  '/anuncios/novo': { title: 'Cadastrar anúncio', subtitle: 'Preencha os dados para publicar um novo veículo na Vitror.' },
  '/anuncios/novo-terreno': { title: 'Cadastrar terreno', subtitle: 'Preencha os dados para publicar um novo terreno na Vitror.' },
  '/vitrine-equipe': { title: 'Vitrine e equipe', subtitle: 'Gerencie a identidade da sua loja e os vendedores com acesso ao portal.' },
  '/campanhas/nova': { title: 'Nova campanha de divulgação', subtitle: 'Configure uma campanha para destacar seus anúncios na Vitror.' },
  '/instagram': { title: 'Instagram', subtitle: 'Publique seus anúncios no Instagram com a identidade visual da loja.' },
  '/equipe': { title: 'Equipe e permissões', subtitle: 'Cadastre funcionários e defina quais telas cada um pode acessar.' },
};

const nav: Array<{ to: string; label: string; icon: string; permission: PanelPermission; end?: boolean }> = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', permission: 'dashboard', end: true },
  { to: '/catalogo', label: 'Catálogo', icon: 'inventory_2', permission: 'catalog' },
  { to: '/anuncios/novo', label: 'Novo anúncio', icon: 'add_circle', permission: 'listing:create' },
  { to: '/vitrine-equipe', label: 'Vitrine e equipe', icon: 'storefront', permission: 'store' },
  { to: '/campanhas/nova', label: 'Campanhas', icon: 'campaign', permission: 'campaigns' },
  { to: '/instagram', label: 'Instagram', icon: 'photo_camera', permission: 'campaigns' },
  { to: '/equipe', label: 'Equipe', icon: 'group', permission: 'team' },
];

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { can } = useAccess();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const meta = titles[pathname] || (pathname.startsWith('/anuncios/novo/') && { title: 'Cadastrar anúncio', subtitle: 'Preencha os dados para publicar na Vitror.' }) || { title: 'Painel Vitror', subtitle: 'Gestão da sua operação.' };
  const userRaw = localStorage.getItem('vitror_panel_user');
  const user = userRaw ? JSON.parse(userRaw) as { name?: string; email?: string } : null;
  const name = user?.name || 'Usuário';
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'U';

  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  function logout() {
    clearSession();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen flex bg-background">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-surface border-r border-outline-variant flex flex-col justify-between p-gutter-lg overflow-y-auto transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:transition-none ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-10 h-10 rounded-lg bg-surface border border-outline-variant flex items-center justify-center shrink-0 overflow-hidden">
                <img src="/vitror-logo.jpeg" alt="Vitror" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface truncate">Vitror</span>
                  <span className="material-symbols-outlined text-secondary text-label-md shrink-0" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">verified</span>
                </div>
                <span className="font-label text-label-sm text-on-surface-variant truncate">Portal do anunciante</span>
              </div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Fechar menu" className="lg:hidden text-on-surface-variant hover:text-primary p-gutter-xs">
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </div>

          <nav aria-label="Navegação do portal" className="flex flex-col gap-gutter-xs">
            {nav.filter((item) => can(item.permission)).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg transition-colors duration-150 ${isActive ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-background hover:text-primary'}`
                }
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-gutter-md border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
              <span className="font-label text-label-md">{initials}</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-on-surface truncate">{name}</span>
              <span className="font-label text-label-sm text-on-surface-variant truncate">{user?.email || 'Conta local'}</span>
            </div>
          </div>
          <button type="button" onClick={logout} aria-label="Sair do portal" className="text-on-surface-variant hover:text-primary p-gutter-xs">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-surface border-b border-outline-variant px-4 sm:px-gutter-xl py-gutter-md sm:py-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Abrir menu" className="lg:hidden w-9 h-9 rounded-DEFAULT border border-outline-variant bg-background text-on-surface flex items-center justify-center shrink-0 hover:bg-surface-variant">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">menu</span>
            </button>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-headline text-title-md sm:text-headline-lg text-on-surface truncate">{meta.title}</h1>
              <p className="font-body text-body-sm text-on-surface-variant hidden sm:block">{meta.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <div className="hidden md:flex flex-col items-end">
              <span className="font-label text-label-lg text-on-surface">{name}</span>
              <span className="font-label text-label-sm text-on-surface-variant">Painel Vitror</span>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-primary-container text-primary flex items-center justify-center font-label text-label-md">{initials}</div>
            <button type="button" onClick={logout} className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-sm rounded-DEFAULT border border-outline-variant bg-background text-on-surface font-label text-label-md hover:bg-surface-variant transition-colors">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>
        <Outlet />
      </div>
      <SupportAssistant />
    </div>
  );
}
