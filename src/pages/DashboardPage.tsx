import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { campaignsApi, formatBRL, listingsApi, statusLabel, statusTone } from '../lib/services';
import { relationId, useAccess } from '../lib/access';
import type { Campaign, Listing, Media } from '../lib/types';

export default function DashboardPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { memberIds, isMine } = useAccess();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [l, c] = await Promise.all([listingsApi.list(), campaignsApi.list()]);
        setListings(l.data || []); setCampaigns(c.data || []);
      } catch (e: any) { setError(e?.message || 'Falha ao carregar dados.'); }
      finally { setLoading(false); }
    })();
  }, []);

  const visibleListings = listings.filter((l) => {
    const storeId = relationId(l.store);
    if (storeId) return isMine(storeId);
    return l.seller?.id !== undefined && memberIds.includes(Number(l.seller.id));
  });
  const visibleCampaigns = campaigns.filter((c) => isMine(relationId(c.store)));

  const activeListings = visibleListings.filter(l => l.status === 'published');
  const activeCampaigns = visibleCampaigns.filter(c => c.status === 'active');
  const featuredCampaign = activeCampaigns[0] || visibleCampaigns[0];

  const views = visibleListings.reduce((sum, l) => sum + metric(l, ['views', 'viewsCount', 'visualizations', 'viewCount']), 0);
  const clicks = visibleListings.reduce((sum, l) => sum + metric(l, ['clicks', 'clicksCount', 'whatsappClicks']), 0);
  const favorites = visibleListings.reduce((sum, l) => sum + metric(l, ['favorites', 'favoritesCount', 'savedCount']), 0);
  const clickRate = views > 0 ? (clicks / views) * 100 : 0;

  const publishedThisMonth = activeListings.filter(l => isLast30Days(l.createdAt)).length;
  const topListings = [...visibleListings]
    .sort((a, b) => metric(b, ['views', 'viewsCount', 'visualizations', 'viewCount']) - metric(a, ['views', 'viewsCount', 'visualizations', 'viewCount']))
    .slice(0, 3);

  return (
    <main className="flex-1 p-4 sm:p-gutter-xl flex flex-col gap-gutter-lg sm:gap-gutter-xl">
      {error && <div className="rounded-lg border border-error/20 bg-error-container px-4 py-3 text-on-error-container font-body text-body-sm">{error}</div>}

      <section aria-label="Indicadores principais" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg">
        <Card
          icon="directions_car" iconWrap="bg-primary-container text-primary" label="Anúncios ativos"
          value={String(activeListings.length)}
          badge={publishedThisMonth ? `+${publishedThisMonth} publicados este mês` : `${visibleListings.length} no catálogo`}
          badgeTone="bg-success-container text-on-success-container"
        />
        <Card
          icon="visibility" iconWrap="bg-secondary-container text-on-secondary-container" label="Visualizações (30d)"
          value={formatNumber(views)}
          badge={views ? 'Somatório dos anúncios' : 'Sem métricas no backend'}
          badgeTone="bg-success-container text-on-success-container"
        />
        <Card
          icon="chat" iconWrap="bg-success-container text-on-success-container" label="Cliques WhatsApp"
          value={formatNumber(clicks)}
          badge={views ? `Taxa de ${clickRate.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%` : 'Sem métricas no backend'}
          badgeTone="bg-success-container text-on-success-container"
        />
        <Card
          icon="favorite" iconWrap="bg-accent-container text-on-accent-container" label="Favoritos salvos"
          value={formatNumber(favorites)}
          note={favorites ? `Em ${visibleListings.filter(l => metric(l, ['favorites', 'favoritesCount', 'savedCount']) > 0).length} veículos` : 'Sem métricas no backend'}
        />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg items-start">
        <section aria-labelledby="top-listings-heading" className="xl:col-span-2 bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 id="top-listings-heading" className="font-title text-title-md text-on-surface">Anúncios com maior interesse</h2>
            <Link to="/catalogo" className="font-label text-label-md text-primary hover:underline">Gerenciar catálogo</Link>
          </div>

          {loading ? <p className="font-body text-body-sm text-on-surface-variant">Carregando...</p>
            : topListings.length === 0 ? <Empty text="Nenhum anúncio cadastrado." actionLabel="Criar anúncio" to="/anuncios/novo" />
            : <div className="divide-y divide-outline-variant">
                {topListings.map((l) => {
                  const image = mediaUrl(l.photos);
                  const viewsCount = metric(l, ['views', 'viewsCount', 'visualizations', 'viewCount']);
                  const clicksCount = metric(l, ['clicks', 'clicksCount', 'whatsappClicks']);
                  return (
                    <div key={String(l.id)} className="py-gutter-md flex items-center justify-between gap-gutter-md">
                      <div className="flex items-center gap-gutter-md min-w-0">
                        {image
                          ? <img src={image} alt={l.title} className="w-16 h-12 rounded-DEFAULT object-cover shrink-0" />
                          : <span className="w-16 h-12 rounded-DEFAULT bg-surface-variant text-on-surface-variant flex items-center justify-center shrink-0"><span className="material-symbols-outlined" aria-hidden="true">directions_car</span></span>}
                        <div className="flex flex-col min-w-0">
                          <span className="font-label text-label-lg text-on-surface truncate">{l.title}</span>
                          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                            {formatBRL(l.price)} · {publishedLabel(l.createdAt) || statusLabel(l.status)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-gutter-lg shrink-0">
                        <div className="text-right">
                          <p className="font-label text-label-lg text-on-surface tabular-nums">{viewsCount ? formatNumber(viewsCount) : '—'}</p>
                          <p className="font-label text-label-sm text-on-surface-variant">visualizações</p>
                        </div>
                        <div className="text-right">
                          <p className="font-label text-label-lg text-primary tabular-nums">{clicksCount ? formatNumber(clicksCount) : '—'}</p>
                          <p className="font-label text-label-sm text-on-surface-variant">cliques</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>}
        </section>

        <aside className="flex flex-col gap-gutter-lg">
          <section className="bg-primary text-on-primary rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <span className="px-gutter-sm py-0.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm">
                {featuredCampaign?.status === 'active' ? 'Campanha ativa' : 'Campanhas'}
              </span>
              <span className="material-symbols-outlined text-accent text-title-md" aria-hidden="true">campaign</span>
            </div>
            <h2 className="font-title text-title-md">{featuredCampaign?.name || 'Nenhuma campanha cadastrada'}</h2>
            <p className="font-body text-body-sm text-on-primary/85 tabular-nums">
              {featuredCampaign
                ? [featuredCampaign.objective, featuredCampaign.audience, formatDateRange(featuredCampaign.startDate, featuredCampaign.endDate)].filter(Boolean).join(' · ')
                : 'Crie uma campanha para destacar seus anúncios.'}
            </p>
            <Link to="/campanhas/nova" className="self-start px-gutter-md py-gutter-xs rounded-full bg-accent text-on-accent font-label text-label-md">
              {featuredCampaign ? 'Editar campanha' : 'Criar campanha'}
            </Link>
          </section>
        </aside>
      </div>

      <section aria-labelledby="campaigns-heading" className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <div>
            <h2 id="campaigns-heading" className="font-title text-title-md text-on-surface">Campanhas de divulgação</h2>
            <p className="font-label text-label-sm text-on-surface-variant">Acompanhe banners ativos, agendados e encerrados na Home do aplicativo</p>
          </div>
          <Link to="/campanhas/nova" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-primary-container text-primary font-label text-label-md hover:bg-primary hover:text-on-primary transition-colors">
            <span className="material-symbols-outlined text-label-lg" aria-hidden="true">add</span>
            <span>Nova campanha</span>
          </Link>
        </div>

        {loading ? <p className="font-body text-body-sm text-on-surface-variant">Carregando...</p>
          : visibleCampaigns.length === 0 ? <Empty text="Nenhuma campanha cadastrada." actionLabel="Criar campanha" to="/campanhas/nova" />
          : <div className="divide-y divide-outline-variant">
              {visibleCampaigns.map((c) => {
                const image = mediaUrl(c.banner);
                const clicksCount = metric(c, ['clicks', 'clicksCount']);
                return (
                  <div key={String(c.id)} className="py-gutter-md flex items-center justify-between gap-gutter-md">
                    <div className="flex items-center gap-gutter-md min-w-0">
                      {image
                        ? <img src={image} alt={c.name} className="w-20 h-12 rounded-DEFAULT object-cover shrink-0" />
                        : <span className="w-20 h-12 rounded-DEFAULT bg-primary-container text-primary flex items-center justify-center shrink-0"><span className="material-symbols-outlined" aria-hidden="true">campaign</span></span>}
                      <div className="min-w-0">
                        <div className="flex items-center gap-gutter-sm flex-wrap">
                          <p className="font-label text-label-lg text-on-surface truncate">{c.name}</p>
                          <span className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${statusTone(c.status)}`}>{statusLabel(c.status)}</span>
                        </div>
                        <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                          {[formatDateRange(c.startDate, c.endDate), c.audience, c.budget ? formatBRL(c.budget) : ''].filter(Boolean).join(' · ') || 'Sem período ou público informado'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-lg shrink-0">
                      <div className="text-right">
                        <p className="font-label text-label-lg text-primary tabular-nums">{clicksCount ? formatNumber(clicksCount) : '—'}</p>
                        <p className="font-label text-label-sm text-on-surface-variant">cliques</p>
                      </div>
                      <Link to="/campanhas/nova" className="px-gutter-md py-gutter-xs rounded-DEFAULT text-primary hover:bg-primary-container font-label text-label-md">Editar</Link>
                    </div>
                  </div>
                );
              })}
            </div>}
      </section>
    </main>
  );
}

function Card({ icon, iconWrap, label, value, badge, badgeTone, note }: { icon: string; iconWrap: string; label: string; value: string; badge?: string; badgeTone?: string; note?: string }) {
  return (
    <article className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <span className="font-label text-label-md text-on-surface-variant">{label}</span>
        <span className={`w-9 h-9 rounded-DEFAULT flex items-center justify-center ${iconWrap}`}>
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">{icon}</span>
        </span>
      </div>
      <p className="font-headline text-headline-lg text-on-surface tabular-nums">{value}</p>
      {badge
        ? <span className={`self-start px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${badgeTone || 'bg-success-container text-on-success-container'}`}>{badge}</span>
        : <span className="font-label text-label-sm text-on-surface-variant">{note}</span>}
    </article>
  );
}

function Empty({ text, actionLabel, to }: { text: string; actionLabel: string; to: string }) {
  return (
    <div className="rounded-lg border border-outline-variant bg-background p-gutter-lg flex items-center justify-between gap-gutter-md flex-wrap">
      <p className="font-body text-body-sm text-on-surface-variant">{text}</p>
      <Link to={to} className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-label text-label-md">{actionLabel}</Link>
    </div>
  );
}

function mediaUrl(media?: Media | Media[] | null): string | null {
  const item = Array.isArray(media) ? media[0] : media;
  if (!item) return null;
  const raw = item.formats?.small?.url || item.formats?.thumbnail?.url || item.url;
  if (!raw) return null;
  return /^https?:\/\//.test(raw) ? raw : api.base + raw;
}

function metric(item: unknown, keys: string[]): number {
  const record = item as Record<string, unknown>;
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === 'number') return value;
    if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) return Number(value);
  }
  return 0;
}

function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR');
}

function publishedLabel(createdAt?: string): string {
  if (!createdAt) return '';
  const time = new Date(createdAt).getTime();
  if (Number.isNaN(time)) return '';
  const days = Math.max(0, Math.floor((Date.now() - time) / 86400000));
  if (days === 0) return 'Publicado hoje';
  return `Publicado há ${days} dia${days === 1 ? '' : 's'}`;
}

function isLast30Days(date?: string): boolean {
  if (!date) return false;
  const time = new Date(date).getTime();
  return !Number.isNaN(time) && Date.now() - time <= 30 * 86400000;
}

function formatDateRange(start?: string, end?: string): string {
  const fmt = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };
  const a = fmt(start); const b = fmt(end);
  if (a && b) return `${a} a ${b}`;
  return a || b || '';
}
