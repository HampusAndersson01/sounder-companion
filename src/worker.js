const headers = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const respond = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'content-type': 'application/json' },
  });
async function resolveCard(id) {
  if (!/^[a-z0-9]{5}$/i.test(id)) return null;
  const page = await fetch('https://game.sounder.se/v/' + id, {
    headers: { accept: 'text/html' },
  });
  if (!page.ok) throw Error('Sounder unavailable');
  const html = await page.text();
  const file = html.match(
    /<script\b[^>]*\bsrc=["'](\/assets\/index-[a-zA-Z0-9_-]+\.js)["']/,
  );
  if (!file) throw Error('player not found');
  const res = await fetch('https://game.sounder.se' + file[1]);
  if (!res.ok) throw Error('player unavailable');
  const js = await res.text();
  const pattern = new RegExp(
    'id:\\s*["\']' +
      id +
      '["\']\\s*,\\s*youtubeId:\\s*["\']([A-Za-z0-9_-]{11})["\'](?:\\s*,\\s*startTime:\\s*(\\d+))?',
  );
  const card = js.match(pattern);
  return card ? { videoId: card[1], start: Number(card[2] || 0) } : null;
}
export { resolveCard };
export default {
  async fetch(request) {
    const u = new URL(request.url);
    if (u.pathname === '/api/resolve') {
      try {
        const id = u.searchParams.get('id') || '';
        const card = await resolveCard(id);
        return card ? respond(card) : respond({ error: 'Card not found' }, 404);
      } catch {
        return respond({ error: 'Source unavailable' }, 502);
      }
    }
    const assetPath = u.pathname === '/' ? '/index.html' : u.pathname;
    if (Object.hasOwn(ASSETS, assetPath)) {
      const { body, contentType, cacheControl } = ASSETS[assetPath];
      return new Response(body, {
        headers: {
          ...headers,
          'content-type': contentType,
          'cache-control': cacheControl,
        },
      });
    }
    return new Response('Not found', { status: 404 });
  },
};
