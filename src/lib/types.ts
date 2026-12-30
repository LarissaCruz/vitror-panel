import type { PanelPermission } from './permissions';

export type ID = number | string;

export type Media = { id?: number; url?: string; formats?: any; alternativeText?: string | null } | null;

export type Store = {
  id: ID;
  documentId?: string;
  name: string;
  slug?: string;
  /** Chave da seção: 'vehicles', 'land' ou uma criada na tela Seções. */
  category: string;
  subtitle?: string;
  description?: string;
  city: string;
  address?: string;
  active?: boolean;
  verified?: boolean;
  official?: boolean;
  whatsapp: string;
  creci?: string;
  responseTime?: string;
  activeListingsCount?: number;
  rating?: number;
  reviewsCount?: number;
  avatar?: Media;
  cover?: Media;
  sellers?: Array<{ id: ID; name?: string; username?: string; email?: string }> | { data?: Array<{ id: ID; name?: string; username?: string; email?: string }> } | null;
  owner?: { id: ID; username?: string; email?: string } | null;
  createdAt?: string;
  updatedAt?: string;
};

export type VehicleDetails = {
  brand?: string;
  model?: string;
  year?: number | string;
  mileageKm?: number | string;
  fuel?: string;
  transmission?: string;
  bodyType?: string;
  color?: string;
  doors?: number | string;
  condition?: string;
};

export type LandDetails = {
  transaction?: 'Venda' | 'Aluguel';
  areaM2?: number | string;
  frontageM?: number | string;
  depthM?: number | string;
  zoning?: string;
  topography?: string;
  hasWater?: boolean;
  hasEnergy?: boolean;
  hasSewage?: boolean;
  hasStreetAccess?: boolean;
};

export type Listing = {
  id: ID;
  documentId?: string;
  title: string;
  slug?: string;
  kind: 'car' | 'moto' | 'land' | 'item';
  /** Seção do anúncio quando `kind` é 'item'. */
  section?: string | null;
  /** Valores dos campos definidos na tela Seções. */
  extras?: Record<string, string | number | boolean> | null;
  price: number;
  city: string;
  cities?: string[];
  regionLabel?: string;
  badgeText?: string;
  badgeTone?: 'accent' | 'success' | 'primary';
  description?: string;
  featured?: boolean;
  status?: 'published' | 'paused' | 'sold';
  views?: number;
  clicks?: number;
  photos?: Media[] | Media;
  vehicle?: VehicleDetails | null;
  land?: LandDetails | null;
  store?: Store | { id: ID; name?: string } | null;
  seller?: { id: ID; name?: string; username?: string; email?: string } | null;
  campaign?: { id: ID; name?: string } | null;
  createdAt?: string;
  updatedAt?: string;
};

export type TeamMember = {
  id: ID;
  documentId?: string;
  permissions?: PanelPermission[];
  active?: boolean;
  phone?: string;
  user?: { id: ID; username?: string; email?: string; name?: string } | null;
  store?: { id: ID; documentId?: string; name?: string } | null;
  createdAt?: string;
  updatedAt?: string;
};

export type MeAccess = {
  permissions: PanelPermission[];
  ownedStoreIds: number[];
  storeIds: number[];
};

export type InstagramAccount = { id: string; username: string };

export type InstagramStatus = {
  connected: boolean;
  igUserId?: string;
  igUsername?: string;
  accounts?: InstagramAccount[];
  expiresAt?: string | null;
};

export type InstagramCallbackResult = {
  connected: boolean;
  igUserId: string;
  igUsername: string;
  accounts: InstagramAccount[];
};

/** Modelo visual dos posts da loja no Instagram. */
export type InstagramTemplate = {
  background: { id: number; url: string } | null;
  logo: { id: number; url: string } | null;
  color: string;
  showTitle: boolean;
  showPrice: boolean;
  footerText: string;
};

/** `account`: usuário do Instagram conectado à loja; null sem conexão. */
export type InstagramTemplateState = InstagramTemplate & { saved: boolean; account: string | null };

export type InstagramPublishResult = { mediaId: string; permalink: string | null; account: string };

export type AiVehicleSuggestion = {
  brand: string;
  model: string;
  title: string;
  bodyType: string;
  confidence: string;
};

export type TeamCandidate = {
  id: number;
  username?: string;
  email?: string;
  storeId?: number;
  storeName?: string;
};

export type Pagination = { page: number; pageSize: number; pageCount: number; total: number };

export type TeamList = {
  data: TeamMember[];
  meta?: { candidates?: TeamCandidate[]; lookup?: TeamCandidate; activeTotal?: number; pagination?: Pagination };
};

/** Totais dos anúncios das lojas acessíveis, calculados no backend. */
export type ListingSummary = {
  total: number;
  published: number;
  paused: number;
  sold: number;
  publishedLast30Days: number;
  views: number;
  clicks: number;
  favorites: number;
  withFavorites: number;
};

export type Campaign = {
  id: ID;
  documentId?: string;
  name: string;
  objective?: string;
  audience?: string;
  budget?: number;
  startDate?: string;
  endDate?: string;
  status?: 'draft' | 'active' | 'finished';
  clicks?: number;
  banner?: Media;
  /** Cor de fundo do banner (#RRGGBB). Vazia quando a imagem enviada já é a arte pronta. */
  bannerColor?: string | null;
  store?: Store | { id: ID; name?: string } | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ListingDraft = {
  kind: SiteImportKind;
  title: string;
  price?: number;
  city?: string;
  description?: string;
  status: 'published' | 'paused';
  store?: number;
  vehicle?: VehicleDetails;
  land?: LandDetails;
};

export type CampaignDraft = {
  name: string;
  objective?: string;
  audience?: string;
  budget?: number;
  startDate?: string;
  endDate?: string;
  status: 'draft' | 'active';
  store?: number;
};

/** Rascunho preparado pelo assistente; só é gravado quando o usuário confirma. */
export type AssistantAction =
  | { type: 'listing'; draft: ListingDraft; updated?: boolean }
  | { type: 'campaign'; draft: CampaignDraft; updated?: boolean };

export type SiteImportKind = 'car' | 'moto' | 'land';

export type SiteImportJob = {
  id: string;
  url: string;
  status: 'searching' | 'ready' | 'running' | 'done' | 'error';
  message?: string;
  found: number;
  suggestedStore?: number;
  unpriced: number;
  /** Anúncios do site que cabem em cada loja, por tipo (definido pela categoria da loja). */
  kinds: Record<string, Record<SiteImportKind, number>>;
  /** Desses, os que ainda não estão cadastrados. */
  fresh: Record<string, Record<SiteImportKind, number>>;
  samples: Array<{ title: string; price: number | null }>;
  total: number;
  done: number;
  created: number;
  paused: number;
  failed: number;
  photosFailed: number;
  errors: string[];
};

export type AssistantReply = { reply: string; action?: AssistantAction; job?: SiteImportJob };
