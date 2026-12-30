import { api } from './api';
import type { InstagramTemplate, Media } from './types';

/** Retrato 4:5, o formato mais alto que o Instagram aceita no feed. */
export const ART = { width: 1080, height: 1350 };

const MARGIN = 60;
const LOGO = { top: 50, width: 520, height: 170 };

export type ArtSpec = {
  template: Pick<InstagramTemplate, 'color' | 'showTitle' | 'showPrice' | 'footerText'>;
  backgroundUrl?: string | null;
  logoUrl?: string | null;
  /** Aparece no lugar da logo enquanto ela não é enviada. */
  storeName: string;
  photoUrl?: string | null;
  title: string;
  price: string;
};

export function absoluteUrl(url: string) {
  return /^(https?|blob):/.test(url) ? url : api.base + url;
}

/** Versão da foto do anúncio com resolução suficiente para a arte. */
export function photoUrl(media: Media): string | null {
  const url = media?.formats?.large?.url || media?.url;
  return url ? absoluteUrl(url) : null;
}

const cache = new Map<string, Promise<ImageBitmap>>();

function loadImage(url: string): Promise<ImageBitmap> {
  let image = cache.get(url);
  if (!image) {
    image = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error();
      return createImageBitmap(await response.blob());
    }).catch(() => {
      cache.delete(url);
      throw new Error('Não foi possível carregar uma das imagens do post.');
    });
    cache.set(url, image);
  }
  return image;
}

const font = (size: number) => `700 ${size}px Inter, sans-serif`;

/** Preto ou branco, o que der mais leitura sobre a cor escolhida pela loja. */
function textOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? '#16202A' : '#FFFFFF';
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && ctx.measureText(joined).width <= width) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

/** Maior letra em que o texto cabe em até `maxLines`; no menor tamanho, corta com reticências. */
function fitText(ctx: CanvasRenderingContext2D, text: string, width: number, max: number, min: number, maxLines: number) {
  let size = max;
  let lines: string[] = [];
  for (; size >= min; size -= 2) {
    ctx.font = font(size);
    lines = wrap(ctx, text, width);
    if (lines.length <= maxLines && lines.every((line) => ctx.measureText(line).width <= width)) return { size, lines };
  }
  lines = [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')];
  lines = lines.map((line) => {
    if (ctx.measureText(line).width <= width) return line;
    let cut = line;
    while (cut && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  });
  return { size: min, lines };
}

function drawCover(ctx: CanvasRenderingContext2D, image: ImageBitmap, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height);
  const w = width / scale;
  const h = height / scale;
  ctx.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, x, y, width, height);
}

/** Texto de uma linha com sombra leve, para ler sobre qualquer fundo. */
function drawLoose(ctx: CanvasRenderingContext2D, text: string, y: number, max: number) {
  const { size, lines } = fitText(ctx, text, ART.width - MARGIN * 2, max, 24, 1);
  ctx.save();
  ctx.font = font(size);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0,0,0,.75)';
  ctx.shadowBlur = 14;
  ctx.fillText(lines[0], ART.width / 2, y);
  ctx.restore();
}

/** Carrega tudo antes de desenhar; `isCurrent` descarta o desenho que já ficou velho. */
export async function drawArt(canvas: HTMLCanvasElement, spec: ArtSpec, isCurrent: () => boolean = () => true) {
  const load = (url?: string | null) => (url ? loadImage(url) : null);
  const [background, logo, photo] = await Promise.all([
    load(spec.backgroundUrl),
    load(spec.logoUrl),
    load(spec.photoUrl),
    document.fonts.load(font(40)).catch(() => undefined),
  ]);
  if (!isCurrent()) return;

  canvas.width = ART.width;
  canvas.height = ART.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador não consegue montar a imagem.');
  const { color, showTitle, showPrice, footerText } = spec.template;
  const center = ART.width / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ART.width, ART.height);
  if (background) drawCover(ctx, background, 0, 0, ART.width, ART.height);

  if (logo) {
    const scale = Math.min(LOGO.width / logo.width, LOGO.height / logo.height);
    const w = logo.width * scale;
    const h = logo.height * scale;
    ctx.drawImage(logo, center - w / 2, LOGO.top + (LOGO.height - h) / 2, w, h);
  } else {
    drawLoose(ctx, spec.storeName, LOGO.top + LOGO.height / 2, 64);
  }

  let top = LOGO.top + LOGO.height + 30;
  let bottom = ART.height - MARGIN;
  const ink = textOn(color);

  const title = showTitle ? spec.title.trim().toLocaleUpperCase('pt-BR') : '';
  if (title) {
    const { size, lines } = fitText(ctx, title, ART.width - MARGIN * 2 - 110, 54, 34, 2);
    const height = lines.length * size * 1.15 + 44;
    const slant = 28;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(MARGIN + slant, top);
    ctx.lineTo(ART.width - MARGIN, top);
    ctx.lineTo(ART.width - MARGIN - slant, top + height);
    ctx.lineTo(MARGIN, top + height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = font(size);
    lines.forEach((line, i) => ctx.fillText(line, center, top + height / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + 2));
    top += height + 30;
  }

  const footer = footerText.trim();
  if (footer) {
    drawLoose(ctx, footer, bottom - 22, 40);
    bottom -= 44 + 24;
  }

  if (showPrice && spec.price) {
    const height = 96;
    ctx.font = font(56);
    const width = Math.min(ctx.measureText(spec.price).width + 100, ART.width - MARGIN * 2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(center - width / 2, bottom - height, width, height, height / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.fillText(spec.price, center, bottom - height / 2 + 3, width - 60);
    bottom -= height + 30;
  }

  // A moldura acompanha a proporção da foto; só fotos muito altas ou muito largas são cortadas.
  const area = { width: ART.width - MARGIN * 2, height: bottom - top };
  const ratio = Math.min(1.9, Math.max(0.75, photo ? photo.width / photo.height : 4 / 3));
  const width = Math.min(area.width, area.height * ratio);
  const height = width / ratio;
  const x = center - width / 2;
  const y = top + (area.height - height) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 40);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 6, width - 12, height - 12, 34);
  ctx.clip();
  if (photo) drawCover(ctx, photo, x + 6, y + 6, width - 12, height - 12);
  else {
    ctx.fillStyle = '#DFE3EA';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#54606B';
    ctx.font = font(40);
    ctx.fillText('Foto do anúncio', center, y + height / 2);
  }
  ctx.restore();
}

export async function renderArt(spec: ArtSpec): Promise<Blob> {
  const canvas = document.createElement('canvas');
  await drawArt(canvas, spec);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível gerar a imagem do post.'))), 'image/jpeg', 0.92);
  });
}
