export const PANEL_PERMISSIONS = [
  'dashboard',
  'catalog',
  'listing:create',
  'store',
  'campaigns',
  'team',
] as const;

export type PanelPermission = (typeof PANEL_PERMISSIONS)[number];

export type PermissionOption = {
  key: PanelPermission;
  label: string;
  description: string;
  icon: string;
};

export const PERMISSION_OPTIONS: PermissionOption[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Ver indicadores, anúncios em destaque e campanhas.',
    icon: 'dashboard',
  },
  {
    key: 'catalog',
    label: 'Catálogo',
    description: 'Ver, editar, publicar e excluir anúncios da loja.',
    icon: 'inventory_2',
  },
  {
    key: 'listing:create',
    label: 'Novo anúncio',
    description: 'Cadastrar novos veículos e terrenos.',
    icon: 'add_circle',
  },
  {
    key: 'store',
    label: 'Vitrine e equipe',
    description: 'Editar dados da loja, imagens e vendedores.',
    icon: 'storefront',
  },
  {
    key: 'campaigns',
    label: 'Campanhas',
    description: 'Criar, ativar e encerrar campanhas e publicar no Instagram da loja.',
    icon: 'campaign',
  },
  {
    key: 'team',
    label: 'Equipe',
    description: 'Gerenciar funcionários e permissões de acesso.',
    icon: 'group',
  },
];

export const PERMISSION_LABEL: Record<PanelPermission, string> = PERMISSION_OPTIONS.reduce(
  (acc, option) => ({ ...acc, [option.key]: option.label }),
  {} as Record<PanelPermission, string>,
);

export function isPanelPermission(value: unknown): value is PanelPermission {
  return typeof value === 'string' && (PANEL_PERMISSIONS as readonly string[]).includes(value);
}
