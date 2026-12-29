import type { SectionField } from '../lib/sections';

type Tab = { id: string; name: string; icon: string };

/** Prévia simplificada: abas do app, filtros do cliente e formulário do lojista. */
export default function SectionPreview({ tabs, current, fields, coreFields }: { tabs: Tab[]; current: string; fields: SectionField[]; coreFields: string[] }) {
  const named = fields.filter((field) => field.label.trim());
  const filters = named.filter((field) => field.filter && field.type !== 'text');
  const card = named.filter((field) => field.card);

  return (
    <div className="flex flex-col gap-gutter-md">
      <Block title="Abas no app">
        <div className="flex overflow-x-auto border-b border-outline-variant">
          {tabs.map((tab) => (
            <div key={tab.id} className={`shrink-0 flex flex-col items-center gap-0.5 px-gutter-sm pt-gutter-xs pb-gutter-sm border-b-[3px] ${tab.id === current ? 'border-accent text-primary' : 'border-transparent text-on-surface-variant'}`} style={{ minWidth: tabs.length > 4 ? 84 : `${100 / tabs.length}%` }}>
              <span className="material-symbols-outlined text-title-md" style={{ fontVariationSettings: '"FILL" 1' }} aria-hidden="true">{tab.icon}</span>
              <span className="font-label text-label-sm whitespace-nowrap">{tab.name || 'Sem nome'}</span>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Cartão do anúncio">
        <div className="w-40 flex flex-col">
          <div className="h-24 rounded-lg bg-surface-variant flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined" aria-hidden="true">image</span>
          </div>
          <strong className="font-label text-label-lg text-on-surface mt-gutter-xs">R$ 1.500</strong>
          <span className="font-body text-body-sm text-on-surface">Título do anúncio</span>
          {card.length > 0 && <span className="font-label text-label-sm text-on-surface-variant break-words">{card.map(sample).join(' • ')}</span>}
        </div>
      </Block>

      <Block title="Filtros do cliente">
        <div className="flex flex-col gap-gutter-md">
          <Fixed items={['Cidade', 'Preço']} />
          {filters.map((field, index) => (
            <div key={index} className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{withUnit(field)}</span>
              {field.type === 'select' && (
                <div className="flex flex-wrap gap-gutter-xs">
                  {field.options.filter((option) => option.trim()).slice(0, 8).map((option, i) => <Chip key={i}>{option}</Chip>)}
                  {field.options.length > 8 && <Chip>+{field.options.length - 8}</Chip>}
                </div>
              )}
              {field.type === 'number' && <div className="grid grid-cols-2 gap-gutter-sm"><Box>Mínimo</Box><Box>Máximo</Box></div>}
              {field.type === 'boolean' && <div className="flex gap-gutter-xs"><Chip>Sim</Chip><Chip>Não</Chip></div>}
            </div>
          ))}
        </div>
      </Block>

      <Block title="Formulário do lojista">
        <div className="flex flex-col gap-gutter-md">
          <Fixed items={['Título', 'Preço', 'Cidade', 'Fotos', 'Descrição', ...coreFields]} />
          {named.map((field, index) => field.type === 'boolean' ? (
            <span key={index} className="flex items-center gap-gutter-sm font-body text-body-sm text-on-surface">
              <span className="w-4 h-4 rounded-sm border border-outline-variant bg-background" />{field.label}
            </span>
          ) : (
            <div key={index} className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">{withUnit(field)}{field.required && ' *'}</span>
              <Box>{field.type === 'select' ? 'Selecione' : field.type === 'number' ? '0' : 'Digite'}
                {field.type === 'select' && <span className="material-symbols-outlined text-title-md" aria-hidden="true">expand_more</span>}
              </Box>
            </div>
          ))}
        </div>
      </Block>
    </div>
  );
}

const withUnit = (field: SectionField) => field.type === 'number' && field.unit.trim() ? `${field.label} (${field.unit.trim()})` : field.label;

function sample(field: SectionField): string {
  if (field.type === 'select') return field.options.find((option) => option.trim()) || field.label;
  if (field.type === 'number') return `128 ${field.unit}`.trim();
  return field.label;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-surface rounded-xl shadow-sm p-gutter-md flex flex-col gap-gutter-sm min-w-0">
      <h3 className="font-label text-label-md text-on-surface-variant">{title}</h3>
      {children}
    </section>
  );
}
const Chip = ({ children }: { children: React.ReactNode }) => <span className="px-gutter-sm py-gutter-xs rounded-full border border-outline-variant font-label text-label-sm text-on-surface">{children}</span>;
const Box = ({ children }: { children: React.ReactNode }) => <span className="flex items-center justify-between rounded-DEFAULT border border-outline-variant bg-background px-gutter-sm py-gutter-xs font-body text-body-sm text-on-surface-variant">{children}</span>;
const Fixed = ({ items }: { items: string[] }) => <p className="font-body text-label-sm text-on-surface-variant">Já incluídos: {items.join(', ')}.</p>;
