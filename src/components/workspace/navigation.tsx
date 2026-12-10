"use client";

import Link from "@/components/workspace/fresh-link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const links = [
  { path: "/app", name: "Overview", icon: "overview" },
  { path: "/app/library", name: "Library", icon: "library" },
  { path: "/app/rotation", name: "Rotation", icon: "rotation" },
  { path: "/app/roadmap", name: "Roadmap", icon: "roadmap" },
  { path: "/app/activity", name: "Activity", icon: "activity" },
  { path: "/app/insights", name: "Insights", icon: "insights" },
  { path: "/app/settings", name: "Settings", icon: "settings" },
] as const;

function NavIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    library: "M4 4h4v16H4z M11 4h4v16h-4z M17 5l3-1 4 15-3 1z",
    rotation: "M12 3 2 8l10 5 10-5-10-5z M2 12l10 5 10-5 M2 16l10 5 10-5",
    roadmap: "M4 5h4v4H4z M16 15h4v4h-4z M8 7h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h8",
    activity: "M3 12h4l3-7 4 14 3-7h4",
    insights: "M4 3v18h17 M8 17v-5 M13 17V8 M18 17V5",
    settings: "M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export default function Navigation() {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  // Browsers can restore a whole old document via the back/forward cache.
  useEffect(() => {
    const refreshRestoredPage = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", refreshRestoredPage);
    return () => window.removeEventListener("pageshow", refreshRestoredPage);
  }, []);
  function isActive(path: string) {
    return path === "/app" ? pathname === path : pathname === path || pathname.startsWith(path + "/");
  }
  function renderLink({ path, name, icon }: (typeof links)[number]) {
    const active = isActive(path);
    return <Link key={path} href={path} onClick={() => setMore(false)} className={active ? "gj-nav-link gj-nav-active" : "gj-nav-link"} aria-current={active ? "page" : undefined}><NavIcon name={icon} /><span>{name}</span></Link>;
  }
  return <>
    <nav className="gj-nav gj-desktop-nav" aria-label="Workspace navigation">{links.map(renderLink)}</nav>
    <nav className="gj-mobile-nav" aria-label="Mobile workspace navigation">
      {links.slice(0, 3).map(renderLink)}
      <button type="button" className={`gj-nav-link ${links.slice(3).some(l => isActive(l.path)) ? "gj-nav-active" : ""}`} onClick={() => setMore(v => !v)} aria-expanded={more} aria-controls="gj-mobile-more"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg><span>More</span></button>
      {more && <div id="gj-mobile-more" className="gj-more-menu">{links.slice(3).map(renderLink)}</div>}
    </nav>
  </>;
}
