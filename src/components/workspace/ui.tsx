import Link from "next/link";
import type { ReactNode } from "react";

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
export function GameCard({ id, title, subtitle }: { id: string; title: string; subtitle: string }) {
  return <Link href={`/app/library/${id}`} className="gj-game-card"><div className="gj-cover" aria-hidden="true"><span>{title.slice(0, 2).toUpperCase()}</span></div><div className="gj-game-info"><strong>{title}</strong><small>{subtitle}</small></div></Link>;
}
