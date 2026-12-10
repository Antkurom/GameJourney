import Link from "@/components/workspace/fresh-link";
import type { ReactNode } from "react";
import { GameCover } from "./game-cover";

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <header className="gj-page-heading"><div>{eyebrow && <p className="gj-eyebrow">{eyebrow}</p>}<h1>{title}</h1><p className="gj-muted">{description}</p></div>{action}</header>;
}
export function Panel({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <section className="gj-panel"><div className="gj-panel-heading"><h2>{title}</h2>{action}</div>{children}</section>;
}
export function Empty({ title, description, href, link }: { title: string; description: string; href?: string; link?: string }) {
  return <div className="gj-empty"><span className="gj-empty-symbol" aria-hidden="true">◇</span><strong>{title}</strong><p>{description}</p>{href && link && <Link className="gj-button gj-button-outline" href={href}>{link}</Link>}</div>;
}
export function Metric({ title, value, detail }: { title: string; value: string | number; detail?: string }) {
  return <div className="gj-metric"><p>{title}</p><strong>{value}</strong>{detail && <small>{detail}</small>}</div>;
}
export function GameCard({ id, title, subtitle, steamAppId, coverUrl }: { id: string; title: string; subtitle: string; steamAppId?: number | null; coverUrl?: string | null }) {
  const urls: string[] = [];
  if (steamAppId) {
    const old = `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamAppId}`;
    const current = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steamAppId}`;

    if (coverUrl) {
      try {
        const img = new URL(coverUrl);
        if (img.protocol === "https:" && !img.username && !img.password && !img.port && ["cdn.cloudflare.steamstatic.com", "shared.akamai.steamstatic.com", "shared.steamstatic.com", "cdn.akamai.steamstatic.com"].includes(img.hostname)) {
          if (img.pathname.endsWith("/header.jpg")) urls.push(new URL("library_600x900.jpg", img).href);
          else urls.push(img.href);
        }
      } catch { /* ignore invalid metadata */ }
    }
    urls.push(`${old}/library_600x900.jpg`, `${current}/library_600x900.jpg`, `${current}/library_600x900_2x.jpg`);
    if (coverUrl) {
      try {
        const img = new URL(coverUrl);
        if (img.protocol === "https:" && !img.username && !img.password && !img.port && ["cdn.cloudflare.steamstatic.com", "shared.akamai.steamstatic.com", "shared.steamstatic.com", "cdn.akamai.steamstatic.com"].includes(img.hostname) && img.pathname.endsWith("/header.jpg")) urls.push(img.href);
      } catch { /* ignore invalid metadata */ }
    }
    // Resolve current store metadata if these candidates fail.
  }
  return <Link href={`/app/library/${id}`} className="gj-game-card"><GameCover key={urls.join("|")} urls={[...new Set(urls)]} title={title} metadataId={steamAppId ? id : undefined} /><div className="gj-game-info"><strong>{title}</strong><small>{subtitle}</small></div></Link>;
}
