import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requireUser, label } from "@/lib/workspace";
import { PageHeading, Panel, Empty, GameCard } from "@/components/workspace/ui";
export const metadata: Metadata = { title: "Library" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const user = await requireUser();
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const games = await prisma.userGame.findMany({ where: { userId: user.id, ...(q ? { game: { title: { contains: q, mode: "insensitive" as const } } } : {}) }, include: { game: true }, orderBy: { game: { title: "asc" } } });
  return <><PageHeading title="Your library" description="A collection of the games you already own, not a shopping list." /><Panel title={`${games.length} ${games.length === 1 ? "game" : "games"}`}><form className="gj-search" action="/app/library"><label className="gj-sr-only" htmlFor="library-search">Search games</label><input id="library-search" name="q" defaultValue={q} placeholder="Search your games…" maxLength={100} /><button className="gj-button" type="submit">Search</button></form>{games.length ? <div className="gj-game-grid">{games.map(g => <GameCard key={g.id} id={g.id} title={g.game.title} subtitle={label(g.activityState)} />)}</div> : <Empty title={q ? "No matching games" : "Your library is empty"} description={q ? "Try a different search." : "Steam synchronization and manual game entry will be implemented in the library stage."} href={q ? "/app/library" : "/app/settings"} link={q ? "Clear search" : "View settings"} />}</Panel></>;
}
