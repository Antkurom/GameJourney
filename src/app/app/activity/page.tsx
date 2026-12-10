import type { Metadata } from "next";
import Link from "@/components/workspace/fresh-link";
import prisma from "@/lib/prisma";
import { requireUser, duration, moods } from "@/lib/workspace";
import { PageHeading, Panel, Empty } from "@/components/workspace/ui";
export const metadata: Metadata = { title: "Activity" };
export default async function ActivityPage() {
  const user = await requireUser();
  const sessions = await prisma.gamingSession.findMany({ where: { userId: user.id, state: "FINALIZED" }, orderBy: [{ localDate: "desc" }, { createdAt: "desc" }], take: 50, include: { userGame: { include: { game: true } }, _count: { select: { breaks: true } } } });
  return <><PageHeading title="Gaming activity" description="Sessions, breaks and small updates — without a mandatory journal." /><Panel title="Recent sessions">{sessions.length ? <div className="gj-list">{sessions.map(s => { const mood = moods.find(m => m.key === s.mood); return <article className="gj-activity-row" data-mood={s.mood ?? "UNREPORTED"} key={s.id}><div className="gj-list-row"><div><Link className="gj-text-link" href={`/app/library/${s.userGameId}`}>{s.userGame.game.title}</Link><p className="gj-muted gj-small">{s.localDate.toISOString().slice(0,10)} · {s._count.breaks} breaks</p></div><strong>{duration(s.activeSeconds)}</strong></div><p className="gj-muted gj-small">{mood ? `${mood.emoji} ${mood.name}` : "Mood not reported"}</p>{s.updateText && <p>{s.updateText}</p>}</article>; })}</div> : <Empty title="No gaming sessions yet" description="The session timer and manual logging will be added after library integration." />}</Panel></>;
}
