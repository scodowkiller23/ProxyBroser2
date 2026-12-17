export function selectOffers(data, now = Date.now()) {
  const games = data?.specials?.items ?? [];
  return games.filter(g => g.type === 0 && Number.isSafeInteger(g.id) && g.id > 0 &&
    typeof g.name === 'string' && g.currency === 'EUR' && Number.isInteger(g.final_price) &&
    g.final_price >= 0 && g.final_price < g.original_price && g.discount_percent > 0 &&
    (!g.discount_expiration || g.discount_expiration * 1000 > now))
    .sort((a,b) => b.discount_percent - a.discount_percent)
    .slice(0,12).map(g => ({ id:g.id, name:g.name, price:g.final_price, off:g.discount_percent,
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
        refresh = Date.now() + 900000;
      }).catch(() => { cache = []; refresh = Date.now() + 60000; })
      .finally(() => { pending = null; });
  }
  await pending;
  return { deals:cache.filter(g => !g.until || g.until > Date.now()) };
}
