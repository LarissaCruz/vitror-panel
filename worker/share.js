// Página pública dos links compartilhados pelo app (/listing/:id e /store/:id).
// No Android abre o app; sem ele instalado, o navegador segue para a Google Play.
const PACKAGE = 'br.com.vitror.app';
const PLAY_URL = `https://play.google.com/store/apps/details?id=${PACKAGE}`;

// SHA-256 dos certificados que assinam o app. Falta incluir o da Play Console
// (Integridade do app > Chave de assinatura do app) para o link abrir direto no app.
const CERTIFICATES = [
  '27:58:28:DB:7B:0E:6F:A8:C1:1E:6E:B3:F0:46:68:62:79:62:14:B7:35:79:5C:26:C1:FD:F3:E7:A5:A3:6E:0F',
];

export function assetLinks() {
  return Response.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: PACKAGE, sha256_cert_fingerprints: CERTIFICATES },
    },
  ]);
}

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

// O WhatsApp ignora fotos pesadas na prévia: usa a versão reduzida, com as medidas.
function pickImage(file, origin) {
  const image = file?.formats?.large ?? file?.formats?.medium ?? file;
  if (!image?.url) return null;
  const url = /^https?:\/\//.test(image.url) ? image.url : `${origin}${image.url}`;
  return { url, width: image.width, height: image.height };
}

async function load(kind, id, apiOrigin) {
  const query =
    kind === 'listing'
      ? 'fields[0]=title&fields[1]=price&fields[2]=city&fields[3]=regionLabel&populate[photos][fields][0]=url&populate[photos][fields][1]=formats&populate[photos][fields][2]=width&populate[photos][fields][3]=height&populate[store][fields][0]=name&populate[land][fields][0]=transaction&sections=1'
      : 'fields[0]=name&fields[1]=city&populate[avatar][fields][0]=url&populate[avatar][fields][1]=formats&populate[cover][fields][0]=url&populate[cover][fields][1]=formats&sections=1';
  try {
    const response = await fetch(`${apiOrigin}/api/${kind === 'listing' ? 'listings' : 'stores'}/${id}?${query}`);
    if (!response.ok) return { missing: response.status === 404 };
    return { data: (await response.json()).data };
  } catch {
    return {};
  }
}

function describe(kind, data, origin) {
  if (kind === 'store') {
    return {
      title: data.name.trim(),
      price: '',
      detail: data.city ?? '',
      image: pickImage(data.cover ?? data.avatar, origin),
      action: 'Ver loja no aplicativo',
    };
  }
  const price = Number(data.price);
  const formatted = price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  return {
    title: data.title.trim(),
    price: price > 0 ? formatted + (data.land?.transaction === 'Aluguel' ? '/mês' : '') : 'Valor sob consulta',
    detail: [data.store?.name?.trim(), data.regionLabel || data.city].filter(Boolean).join(' • '),
    image: pickImage(data.photos?.[0], origin),
    action: 'Ver anúncio no aplicativo',
  };
}

export async function sharePage(kind, id, origin, apiOrigin) {
  const { data, missing } = await load(kind, id, apiOrigin);
  const info = data
    ? describe(kind, data, origin)
    : {
        title: missing ? 'Este conteúdo não está mais disponível' : 'Veja no aplicativo Vitror',
        price: '',
        detail: 'Encontre veículos e imóveis de lojas da sua região.',
        image: null,
        action: 'Abrir o aplicativo',
      };

  const path = missing ? '' : `${kind}/${id}`;
  const intent = `intent://${path}#Intent;scheme=vitror;package=${PACKAGE};S.browser_fallback_url=${encodeURIComponent(PLAY_URL)};end`;
  const description = [info.price, info.detail].filter(Boolean).join(' • ');
  const nonce = crypto.randomUUID();
  const e = escapeHtml;

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(info.title)} | Vitror</title>
<meta name="description" content="${e(description)}">
<meta property="og:site_name" content="Vitror">
<meta property="og:type" content="website">
<meta property="og:title" content="${e(info.title)}">
<meta property="og:description" content="${e(description)}">
<meta property="og:url" content="${e(`${origin}/${kind}/${id}`)}">
<meta property="og:image" content="${e(info.image?.url || `${origin}/vitror-logo.jpeg`)}">
${info.image?.width && info.image?.height ? `<meta property="og:image:width" content="${e(info.image.width)}">\n<meta property="og:image:height" content="${e(info.image.height)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/vitror-logo.jpeg">
<style nonce="${nonce}">
*{box-sizing:border-box;margin:0}
body{min-height:100vh;background:#f7f8fa;color:#1f2933;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;justify-content:center;padding:24px 16px}
main{width:100%;max-width:460px}
.brand{display:block;color:#173b57;font-size:24px;font-weight:700;margin-bottom:16px}
.card{background:#fff;border:1px solid #dfe4ea;border-radius:16px;overflow:hidden}
.card img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#eef1f5}
.body{padding:20px}
h1{font-size:20px;line-height:1.3;overflow-wrap:anywhere}
.price{color:#173b57;font-size:26px;font-weight:700;margin-top:8px}
.detail{color:#52606d;margin-top:8px;line-height:1.4}
a.button{display:block;text-align:center;text-decoration:none;font-weight:600;border-radius:10px;padding:15px;margin-top:12px}
.primary{background:#173b57;color:#fff}
.secondary{border:1px solid #b8c4d0;color:#173b57;background:#fff}
.note{color:#52606d;font-size:14px;text-align:center;margin-top:16px;line-height:1.4}
</style>
</head>
<body>
<main>
<span class="brand">Vitror</span>
<div class="card">
${info.image ? `<img src="${e(info.image.url)}" alt="${e(info.title)}">` : ''}
<div class="body">
<h1>${e(info.title)}</h1>
${info.price ? `<p class="price">${e(info.price)}</p>` : ''}
${info.detail ? `<p class="detail">${e(info.detail)}</p>` : ''}
</div>
</div>
<a class="button primary" id="open" href="${PLAY_URL}">${e(info.action)}</a>
<a class="button secondary" href="${PLAY_URL}">Baixar na Google Play</a>
<p class="note">Aplicativo disponível para celulares Android.</p>
</main>
<script nonce="${nonce}">
if (/Android/i.test(navigator.userAgent)) {
  var intent = ${JSON.stringify(intent)};
  document.getElementById('open').href = intent;
  // Tenta abrir só uma vez, para o botão Voltar não reabrir o app sem parar.
  var key = 'vitror:' + location.pathname, tried = false;
  try { tried = sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (error) {}
  if (!tried${missing ? ' && false' : ''}) location.href = intent;
}
</script>
</body>
</html>`;

  return new Response(html, {
    status: missing ? 404 : 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': data ? 'public, max-age=300' : 'no-store',
      'content-security-policy': `default-src 'none'; img-src 'self' https:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'`,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  });
}
