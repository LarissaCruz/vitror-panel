// Worker do Cloudflare que serve o painel e faz proxy da API para a VM.
// Assim o painel em HTTPS fala com a API HTTP sem mixed content.
// Workers não podem fazer fetch para IP puro (erro 1003), então usamos um
// hostname wildcard público que resolve para o IP da VM.
import { assetLinks, sharePage } from './share.js';

const API_ORIGIN = 'http://136.248.90.80.nip.io';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isApi = /^\/(api|uploads)(\/|$)/.test(url.pathname);

    if (isApi) {
      const target = new URL(url.pathname + url.search, API_ORIGIN);

      // Não repassar o Host original: o Cloudflare responde 1003 quando o
      // Host é de um domínio proxied mas a conexão vai para um IP de origem.
      const headers = new Headers(request.headers);
      headers.delete('host');
      headers.set('x-forwarded-host', url.host);
      headers.set('x-forwarded-proto', 'https');

      const init = { method: request.method, headers, redirect: 'manual' };
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = request.body;
      }

      const response = await fetch(target.toString(), init);

      // Reaproveita o corpo mas garante que redirects do Strapi continuem válidos
      return response;
    }

    if (url.pathname === '/.well-known/assetlinks.json') return assetLinks();
    const shared = url.pathname.match(/^\/(listing|store)\/([a-z0-9]{10,40})\/?$/i);
    if (shared) return sharePage(shared[1], shared[2], url.origin, API_ORIGIN);

    const response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      // Fallback de SPA: qualquer rota desconhecida serve o index.html
      return env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers }));
    }
    return response;
  },
};
