type Props = {
  name: string;
  offer?: string;
  /** Cor de fundo #RRGGBB. Sem cor, a imagem é a arte pronta e aparece inteira. */
  color?: string | null;
  image?: string | null;
  storeName: string;
  storeLogo?: string | null;
};

const LIGHT = '#FFFFFF';
const DARK = '#16232E';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Texto claro ou escuro, o que tiver mais contraste com a cor escolhida. */
function textColorOn(hex: string) {
  const bg = luminance(hex);
  return 1.05 / (bg + 0.05) >= (bg + 0.05) / (luminance(DARK) + 0.05) ? LIGHT : DARK;
}

/** Banner da campanha como aparece no aplicativo (16:9). Medidas em cqw para acompanhar a largura. */
export default function CampaignBanner({ name, offer, color, image, storeName, storeLogo }: Props) {
  if (!color) {
    return (
      <div className="aspect-video rounded-lg overflow-hidden bg-surface-variant flex items-center justify-center">
        {image
          ? <img src={image} alt="Banner da campanha" className="w-full h-full object-cover" />
          : <p className="px-gutter-md text-center font-body text-body-sm text-on-surface-variant">Escolha a imagem do banner pronto.</p>}
      </div>
    );
  }

  const titleSize = name.length <= 14 ? 10 : name.length <= 24 ? 8 : 6.2;
  return (
    <div className="@container">
      <div className="relative aspect-video rounded-lg overflow-hidden" style={{ backgroundColor: color, color: textColorOn(color) }}>
        {image && <img src={image} alt="" className="absolute right-0 top-0 h-full w-[62%] object-cover" />}
        <div className="absolute inset-y-0 left-0 w-[60%]" style={{ backgroundColor: color, clipPath: 'polygon(0 0, 100% 0, 80% 100%, 0 100%)' }} />
        <div className="absolute flex flex-col justify-between" style={{ left: '5cqw', top: '4.5cqw', bottom: '4cqw', width: '46cqw' }}>
          <div className="flex flex-col items-start" style={{ gap: '2.2cqw' }}>
            <p className="uppercase line-clamp-3 break-words max-w-full" style={{ fontFamily: 'Anton, Impact, sans-serif', fontSize: `${titleSize}cqw`, lineHeight: 1.16 }}>{name}</p>
            {offer && (
              <p className={`${name.length > 14 ? 'line-clamp-1' : 'line-clamp-2'} font-bold max-w-full`} style={{ backgroundColor: LIGHT, color: DARK, fontSize: '3.6cqw', lineHeight: 1.3, padding: '1cqw 2.4cqw', borderRadius: '1.6cqw' }}>{offer}</p>
            )}
          </div>
          <div className="flex items-center font-bold" style={{ gap: '2cqw', fontSize: '3.6cqw', lineHeight: 1.3, width: '40cqw' }}>
            {storeLogo && <img src={storeLogo} alt="" className="rounded-full object-cover bg-white shrink-0" style={{ width: '7.2cqw', height: '7.2cqw' }} />}
            <span className="truncate">{storeName}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
