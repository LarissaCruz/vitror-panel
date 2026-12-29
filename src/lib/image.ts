/**
 * Lê a imagem, reduz para no máximo `maxSize` px e devolve um data URL JPEG.
 * Mantém o payload pequeno antes de enviar para a análise por IA.
 */
export async function fileToCompressedDataUrl(file: File, maxSize = 1024, quality = 0.8): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas indisponível.');
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    return canvas.toDataURL('image/jpeg', quality);
  } catch {
    // Fallback: envia o arquivo original como data URL.
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
      reader.readAsDataURL(file);
    });
  }
}

/** Menor tamanho que não fica borrado no banner do aplicativo. */
export const BANNER_MIN = { width: 600, height: 400 };

/** Mensagem para o lojista quando a imagem não serve para o banner; null quando serve. */
export async function bannerProblem(file: File): Promise<string | null> {
  try {
    const { width, height } = await createImageBitmap(file);
    if (width >= BANNER_MIN.width && height >= BANNER_MIN.height) return null;
    return `Esta imagem tem ${width} × ${height} pixels e ficaria borrada no aplicativo. Use uma de pelo menos ${BANNER_MIN.width} × ${BANNER_MIN.height}.`;
  } catch {
    return 'Não foi possível abrir esta imagem. Use um arquivo JPG, PNG ou WEBP.';
  }
}
