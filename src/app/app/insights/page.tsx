import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requireUser, duration, moods } from "@/lib/workspace";
import { PageHeading, Panel, Empty, Metric } from "@/components/workspace/ui";
export const metadata: Metadata = { title: "Insights" };
export default async function InsightsPage() {
  const user = await requireUser();
  const where = { userId: user.id, state: "FINALIZED" as const };
  const [totals, groups, games, goals, historical] = await Promise.all([prisma.gamingSession.aggregate({ where, _sum: { activeSeconds: true }, _count: true }), prisma.gamingSession.groupBy({ by: ["mood"], where, _count: { _all: true } }), prisma.gamingSession.groupBy({ by: ["userGameId"], where: { ...where, activeSeconds: { gt: 0 } } }), prisma.gameEvent.count({ where: { userGame: { userId: user.id }, eventType: "GOAL_REACHED", goal: { status: "REACHED", reachedAt: { not: null } }, corrections: { none: {} } } }), prisma.userGame.count({ where: { userId: user.id, goals: { some: { status: "REACHED", reachedAt: null } } } })]);
  const reported = groups.filter(g => g.mood !== null).reduce((sum,g) => sum + g._count._all, 0);
  const seconds = totals._sum.activeSeconds ?? 0;
  return <><PageHeading eyebrow="ALL-TIME · LOCAL RECORDS" title="Personal insights" description="Understand your habits through actual recorded activity, without judging how you play." /><div className="gj-metrics"><Metric title="Actual playtime" value={duration(seconds)} /><Metric title="Sessions" value={totals._count} /><Metric title="Average session" value={totals._count ? duration(seconds / totals._count) : "Not enough data"} /><Metric title="Games played" value={games.length} /><Metric title="Tracked goals reached" value={goals} /><Metric title="Previously completed games" value={historical} detail="Historical classification, no invented dates" /></div><Panel title="Session experiences">{reported ? <><p className="gj-muted">{reported} of {totals._count} sessions have a mood report.</p><div className="gj-mood-list">{moods.map(m => { const count = groups.find(g => g.mood === m.key)?._count._all ?? 0; return <div key={m.key}><div className="gj-list-row"><span>{m.emoji} {m.name}</span><strong>{count}</strong></div><div className="gj-progress-track"><div data-mood={m.key} style={{ width: `${count / reported * 100}%` }} /></div></div>; })}</div></> : <Empty title="Not enough mood data" description="Optional mood emojis will be summarized here. Unreported sessions are never counted as neutral." />}</Panel></>;
}
