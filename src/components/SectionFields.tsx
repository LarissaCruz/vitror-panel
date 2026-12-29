import type { ExtraValues, StoreSection } from '../lib/storeSections';

/** Campos do anúncio definidos na tela Seções. Não mostra nada quando a seção não tem campos. */
export default function SectionFields({ section, values, onChange }: { section?: StoreSection; values: ExtraValues; onChange: (values: ExtraValues) => void }) {
  if (!section?.fields.length) return null;
  const set = (key: string, value: string | boolean) => onChange({ ...values, [key]: value });
  const checks = section.fields.filter((field) => field.type === 'boolean');

  return (
    <>
      {section.fields.filter((field) => field.type !== 'boolean').map((field) => {
        const value = String(values[field.key] ?? '');
        const label = `${field.label}${field.type === 'number' && field.unit ? ` (${field.unit})` : ''}${field.required ? ' *' : ''}`;
        return (
          <label key={field.key} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">{label}</span>
            {field.type === 'select' ? (
              <select required={field.required} value={value} onChange={(e) => set(field.key, e.target.value)} className={inputCls}>
                <option value="">{field.required ? 'Selecione' : 'Não informado'}</option>
                {value && !field.options.includes(value) && <option value={value}>{value}</option>}
                {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : (
              <input required={field.required} type={field.type === 'number' ? 'number' : 'text'} min={0} step="any" maxLength={200} value={value} onChange={(e) => set(field.key, e.target.value)} className={inputCls} />
            )}
          </label>
        );
      })}
      {checks.length > 0 && (
        <div className="md:col-span-2 flex flex-wrap gap-gutter-sm">
          {checks.map((field) => (
            <label key={field.key} className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md cursor-pointer border ${values[field.key] === true ? 'bg-primary-container text-on-primary-container border-primary/30' : 'bg-background text-on-surface-variant border-outline-variant'}`}>
              <input type="checkbox" checked={values[field.key] === true} onChange={(e) => set(field.key, e.target.checked)} className="accent-primary" />
              {field.label}
            </label>
          ))}
        </div>
      )}
    </>
  );
}

const inputCls = 'w-full rounded-DEFAULT border border-outline-variant bg-background px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none';
