export function selectOffers(data, now = Date.now()) {
  const games = data?.specials?.items ?? [];
  return games.filter(g => g.type === 0 && Number.isSafeInteger(g.id) && g.id > 0 &&
    typeof g.name === 'string' && g.currency === 'EUR' && Number.isInteger(g.final_price) &&
    g.final_price >= 0 && g.final_price < g.original_price && g.discount_percent > 0 &&
    (!g.discount_expiration || g.discount_expiration * 1000 > now))
    .sort((a,b) => b.discount_percent - a.discount_percent)
    .slice(0,12).map(g => ({ id:g.id, name:g.name, price:g.final_price, original:g.original_price, art:g.header_image || g.large_capsule_image || g.small_capsule_image, off:g.discount_percent,
      until:g.discount_expiration * 1000 || null }));
}

let cache = [], refresh = 0, pending;
export async function offers() {
  if (Date.now() >= refresh && !pending) {
    pending = fetch('https://store.steampowered.com/api/featuredcategories?cc=es&l=spanish',
      { signal: AbortSignal.timeout(6000) })
      .then(async r => {
        if (!r.ok) throw Error('Steam '+r.status);
        cache = selectOffers(await r.json());
        covers.clear();
        refresh = Date.now() + 900000;
      }).catch(() => { cache = []; refresh = Date.now() + 60000; })
      .finally(() => { pending = null; });
  }
  await pending;
  return { deals:cache.filter(g => !g.until || g.until > Date.now()) };
}

// Solo portadas de la selección actual. No aceptar URLs del cliente.
const covers = new Map();
async function download(game) {
  const base = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+game.id+'/header.jpg';
  for (const url of new Set([game.art,base])) {
    if (!url || !/^https:\/\/[a-z0-9.-]+\.steamstatic\.com\//i.test(url)) continue;
    try {
      const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(4500)});
      const type=r.headers.get('content-type')?.split(';')[0];
      if (!r.ok || !['image/jpeg','image/webp','image/png','image/avif'].includes(type)) continue;
      const bytes=Buffer.from(await r.arrayBuffer());
      if(bytes.length && bytes.length<2000000) return {type,bytes};
    } catch { /* Probar la ruta alternativa de Steam. */ }
  }
  return null;
}

export async function cover(req,reply) {
  const {deals}=await offers();
  const game=deals.find(g=>String(g.id)===req.params.id);
  if (!game) return reply.code(404).send();
  for(const id of covers.keys()) if(!deals.some(g=>g.id===id)) covers.delete(id);
  if(!covers.has(game.id)) covers.set(game.id,download(game));
  const result=await covers.get(game.id);
  if(!result) { covers.delete(game.id); return reply.code(404).send(); }
  return reply.header('Cache-Control','private, max-age=3600').type(result.type).send(result.bytes);
}
