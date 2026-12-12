import { useRef } from 'react';

export type Photo = { file: File; url: string };

export default function PhotoUpload({ photos, onChange, max = 10 }: { photos: Photo[]; onChange: (photos: Photo[]) => void; max?: number }) {
  const fileInput = useRef<HTMLInputElement>(null);

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files).filter((file) => file.type.startsWith('image/'));
    const next = [...photos];
    for (const file of incoming) {
      if (next.length >= max) break;
      next.push({ file, url: URL.createObjectURL(file) });
    }
    onChange(next);
  }

  function removePhoto(index: number) {
    URL.revokeObjectURL(photos[index].url);
    onChange(photos.filter((_, i) => i !== index));
  }

  return (
    <section className="bg-surface rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-md text-on-surface">Fotos do anúncio</h2>
        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{photos.length} de {max} fotos</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
        {photos.map((photo, index) => (
          <div key={photo.url} className={`relative aspect-[4/3] rounded-md overflow-hidden border-2 ${index === 0 ? 'border-primary' : 'border-outline-variant'}`}>
            <img src={photo.url} alt={`Foto ${index + 1}`} className="w-full h-full object-cover" />
            {index === 0 && (
              <span className="absolute bottom-1.5 left-1.5 px-gutter-xs py-0.5 rounded-sm bg-surface text-primary border border-outline-variant font-label text-label-sm">Capa</span>
            )}
            <button type="button" onClick={() => removePhoto(index)} aria-label={`Remover foto ${index + 1}`} className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-surface/90 text-error border border-outline-variant flex items-center justify-center hover:bg-error-container">
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">close</span>
            </button>
          </div>
        ))}
        {photos.length < max && (
          <button type="button" onClick={() => fileInput.current?.click()} className="aspect-[4/3] rounded-md border-2 border-dashed border-outline-variant bg-background flex flex-col items-center justify-center gap-gutter-xs text-primary hover:bg-primary-container transition-colors">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">add_a_photo</span>
            <span className="font-label text-label-sm">Adicionar foto</span>
          </button>
        )}
      </div>
      <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
      <p className="font-body text-label-sm text-on-surface-variant">A primeira foto será usada como capa. Formatos JPG, PNG ou WEBP, até {max} fotos.</p>
    </section>
  );
}
