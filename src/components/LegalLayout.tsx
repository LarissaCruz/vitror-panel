import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME } from '../lib/legal';

export function LegalHeader({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur border-b border-outline-variant">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
        <Link to="/login" className="flex items-center gap-gutter-sm min-w-0">
          <span className="w-9 h-9 rounded-lg bg-surface border border-outline-variant flex items-center justify-center overflow-hidden shrink-0">
            <img src="/vitror-logo.jpeg" alt="Vitror" className="w-full h-full object-contain" />
          </span>
          <span className="flex flex-col min-w-0">
            <span className="font-label text-label-lg text-on-surface truncate">{APP_NAME}</span>
            <span className="font-label text-label-sm text-on-surface-variant truncate">{title}</span>
          </span>
        </Link>
        <Link
          to="/login"
          className="inline-flex items-center gap-gutter-xs px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-full border border-outline-variant bg-background text-on-surface font-label text-label-md hover:bg-surface-variant transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span className="hidden sm:inline">Voltar ao portal</span>
        </Link>
      </div>
    </header>
  );
}

export function LegalFooter() {
  const link = 'font-label text-label-sm text-on-surface-variant hover:text-primary';
  return (
    <footer className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm border-t border-outline-variant pt-gutter-lg pb-gutter-md">
      <p className="font-body text-label-sm text-on-surface-variant">© {new Date().getFullYear()} {APP_NAME}. Todos os direitos reservados.</p>
      <nav aria-label="Páginas legais" className="flex flex-wrap items-center gap-gutter-md">
        <Link to="/termos" className={link}>Termos de Uso</Link>
        <Link to="/privacidade" className={link}>Privacidade</Link>
        <Link to="/excluir-conta" className={link}>Exclusão de conta</Link>
        <Link to="/suporte" className={link}>Suporte</Link>
        <Link to="/login" className="font-label text-label-sm text-primary hover:underline">Acessar portal</Link>
      </nav>
    </footer>
  );
}

/** Moldura das páginas públicas de texto. */
export function LegalPage({ title, icon, subtitle, intro, children }: { title: string; icon: string; subtitle: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-on-background font-body antialiased">
      <LegalHeader title={title} />
      <main className="mx-auto w-full max-w-4xl px-4 sm:px-gutter-xl py-6 sm:py-gutter-xl flex flex-col gap-gutter-lg">
        <section className="bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg sm:p-6 flex flex-col gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <span className="w-12 h-12 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">{icon}</span>
            </span>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">{title}</h1>
              <p className="font-body text-body-sm text-on-surface-variant">{subtitle}</p>
            </div>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">{intro}</p>
        </section>
        {children}
        <LegalFooter />
      </main>
    </div>
  );
}

export function Section({ id, icon, title, children }: { id: string; icon: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 bg-surface rounded-xl border border-outline-variant shadow-sm p-gutter-lg sm:p-6 flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-sm">
        <span className="w-8 h-8 rounded-lg bg-primary-container text-primary flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{icon}</span>
        </span>
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
      </div>
      <div className="flex flex-col gap-gutter-md font-body text-body-sm text-on-surface-variant [&_p]:text-body-sm">
        {children}
      </div>
    </section>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-gutter-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-gutter-sm">
          <span className="material-symbols-outlined text-[18px] text-secondary mt-0.5 shrink-0" aria-hidden="true">check_circle</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-gutter-sm rounded-lg bg-surface-variant px-gutter-md py-gutter-sm">
      <span className="material-symbols-outlined text-[18px] text-on-surface-variant mt-0.5 shrink-0" aria-hidden="true">info</span>
      <p className="font-body text-label-sm text-on-surface-variant">{children}</p>
    </div>
  );
}
