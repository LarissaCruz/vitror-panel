import { useAccess } from '../lib/access';
import type { PanelPermission } from '../lib/permissions';

export default function RequirePermission({ permission, allowWhenNoStore = false, children }: { permission: PanelPermission; allowWhenNoStore?: boolean; children: React.ReactNode }) {
  const { can, loading, stores } = useAccess();

  if (loading) {
    return (
      <main className="flex-1 p-4 sm:p-gutter-xl">
        <p className="font-body text-body-sm text-on-surface-variant">Carregando permissões...</p>
      </main>
    );
  }

  if (!can(permission) && !(allowWhenNoStore && stores.length === 0)) {
    return (
      <main className="flex-1 p-4 sm:p-gutter-xl">
        <section className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-xl max-w-xl flex flex-col gap-gutter-sm">
          <span className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
            <span className="material-symbols-outlined" aria-hidden="true">lock</span>
          </span>
          <h2 className="font-title text-title-md text-on-surface">Acesso restrito</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Seu usuário não tem permissão para abrir esta tela. Fale com o responsável pela loja para ajustar seu acesso.
          </p>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
