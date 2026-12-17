// Worker do Cloudflare que serve o painel e faz proxy da API para a VM.
// Assim o painel em HTTPS fala com a API HTTP sem mixed content.
const API_ORIGIN = 'http://136.248.90.80';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isApi = /^\/(api|uploads)(\/|$)/.test(url.pathname);

    if (isApi) {
      const target = new URL(url.pathname + url.search, API_ORIGIN);
      return fetch(new Request(target, request));
    }

    const response = await env.ASSETS.fetch(request);
    if (response.status === 404) {
      // Fallback de SPA: qualquer rota desconhecida serve o index.html
      return env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers }));
    }
    return response;
  },
};
