import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireUser, duration, label } from "@/lib/workspace";
import { PageHeading, Panel, Metric, Empty } from "@/components/workspace/ui";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const game = await prisma.userGame.findFirst({ where: { id, userId: user.id }, include: { game: true, goals: { orderBy: { createdAt: "desc" } }, attempts: { orderBy: { ordinal: "desc" } }, snapshots: { orderBy: { fetchedAt: "desc" }, take: 1 }, gamingSessions: { where: { state: "FINALIZED" }, orderBy: { createdAt: "desc" }, take: 5 } } });
  if (!game) notFound();
  const tracked = await prisma.gamingSession.aggregate({ where: { userId: user.id, userGameId: id, state: "FINALIZED" }, _sum: { activeSeconds: true } });
  return <><Link className="gj-text-link" href="/app/library">← Library</Link><PageHeading title={game.game.title} description={`${label(game.activityState)} · Story: ${label(game.storyState)}`} action={game.game.steamAppId ? <a className="gj-button gj-button-outline" href={`https://store.steampowered.com/app/${game.game.steamAppId}/`} target="_blank" rel="noreferrer">Open on Steam ↗</a> : undefined} /><div className="gj-metrics"><Metric title="Tracked playtime" value={duration(tracked._sum.activeSeconds ?? 0)} /><Metric title="Steam playtime" value={game.snapshots[0] ? duration(game.snapshots[0].totalMinutes * 60) : "Not synced"} /><Metric title="Attempts" value={game.attempts.length} /></div><Panel title="Next objective"><p>{game.nextObjective ?? "No objective recorded yet."}</p></Panel><Panel title="Completion goals">{game.goals.length ? <div className="gj-list">{game.goals.map(g => <div key={g.id} className="gj-list-row"><strong>{g.customLabel ?? label(g.type)}</strong><small>{label(g.status)}</small></div>)}</div> : <Empty title="No goals yet" description="Your personal completion goals will appear here." />}</Panel><Panel title="Recent sessions">{game.gamingSessions.length ? <div className="gj-list">{game.gamingSessions.map(s => <div key={s.id} className="gj-list-row"><div><strong>{s.localDate.toISOString().slice(0, 10)}</strong><p className="gj-muted">{s.updateText ?? "No update"}</p></div><strong>{duration(s.activeSeconds)}</strong></div>)}</div> : <Empty title="No sessions recorded" description="Your session history will appear here." />}</Panel></>;
}
