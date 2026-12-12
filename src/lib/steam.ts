// Server-side only: imported exclusively by the authenticated server actions.
export type SteamGame = { appid: number; name: string; total: number; recent: number | null; lastPlayed: Date | null };
export function parseSteamId(value: string): string | null {
  const match = /^(?:https:\/\/steamcommunity\.com\/profiles\/)?(\d{17})\/?$/.exec(value.trim());
  if (!match) return null;
  const id = BigInt(match[1]);
  return id > BigInt("76561197960265728") && id <= BigInt("76561202255233023") ? match[1] : null;
}
const validInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2147483647;
export async function fetchSteamGames(steamId: string, includeFamily = false): Promise<SteamGame[]> {
  const key = process.env.STEAM_WEB_API_KEY;
  if (!key) throw new Error('NO_KEY');
  const url = new URL('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/');
  url.search = new URLSearchParams({ key, steamid: steamId, include_appinfo: '1', include_played_free_games: '1', format: 'json', ...(includeFamily ? { include_family_licenses: '1' } : {}) }).toString();
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000), redirect: 'error' });
  if (!res.ok) throw new Error(res.status === 429 ? 'RATE_LIMIT' : 'STEAM_ERROR');
  const data = await res.json();
  const response = data?.response;
  if (!response || !Array.isArray(response.games) || !response.games.length) throw new Error('EMPTY_OR_PRIVATE');
  if (response.games.length > 20000) throw new Error('STEAM_ERROR');
  const games = new Map<number, SteamGame>();
  for (const g of response.games) {
    if (!g || !validInt(g.appid) || g.appid === 0 || !validInt(g.playtime_forever) || typeof g.name !== 'string' || !g.name.trim()) throw new Error('STEAM_ERROR');
    const stamp = g.rtime_last_played;
    games.set(g.appid, { appid: g.appid, name: g.name.trim().slice(0, 300), total: g.playtime_forever, recent: validInt(g.playtime_2weeks) ? g.playtime_2weeks : null, lastPlayed: validInt(stamp) && stamp > 0 ? new Date(stamp * 1000) : null });
  }
  return [...games.values()];
}

// Only accept a numeric AppID or a Steam store app URL; never fetch user-supplied URLs.
export function parseAppId(value: string): number | null {
  const match = /^(?:https:\/\/store\.steampowered\.com\/app\/)?(\d{1,10})(?:\/[^\s]*)?$/.exec(value.trim());
  const id = match ? Number(match[1]) : 0;
  return validInt(id) && id > 0 ? id : null;
}
export async function fetchStoreGame(appid: number) {
  const url = new URL('https://store.steampowered.com/api/appdetails');
  url.search = new URLSearchParams({ appids: String(appid), l: 'english', filters: 'basic' }).toString();
  const res = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(12000), redirect: 'error' });
  if (!res.ok) throw new Error('STORE_UNAVAILABLE');
  const data = (await res.json())?.[String(appid)];
  if (!data?.success || data.data?.steam_appid !== appid || typeof data.data.name !== 'string' || !data.data.name.trim() || data.data.type !== 'game') throw new Error('STORE_UNAVAILABLE');
  let coverUrl: string | null = null;
  try {
    const img = new URL(data.data.header_image);
    if (img.protocol === 'https:' && ['shared.akamai.steamstatic.com','shared.steamstatic.com','cdn.cloudflare.steamstatic.com','cdn.akamai.steamstatic.com'].includes(img.hostname) && !img.username && !img.password && !img.port) coverUrl = img.href;
  } catch { /* use static artwork fallback */ }
  return { title: data.data.name.trim().slice(0,300) as string, coverUrl };
}
