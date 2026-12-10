import type { Metadata } from "next";
import Link from "@/components/workspace/fresh-link";
import prisma from "@/lib/prisma";
import { requireUser, getPreferences, label } from "@/lib/workspace";
import { PageHeading, Panel, Empty, GameCard } from "@/components/workspace/ui";
export const metadata: Metadata = { title: "Rotation" };
export default async function RotationPage() {
  const user = await requireUser();
  const [prefs, slots, queue] = await Promise.all([getPreferences(user.id), prisma.rotationSlot.findMany({ where: { userId: user.id }, orderBy: { position: "asc" }, include: { userGame: { include: { game: true } } } }), prisma.queueEntry.findMany({ where: { userId: user.id }, orderBy: { position: "asc" }, include: { userGame: { include: { game: true } } } })]);
  const limit = prefs?.rotationLimit ?? 4;
  return <><PageHeading title="Active rotation" description="Give a few adventures your attention without losing the rest." /><Panel title={`${slots.length} / ${limit} slots occupied`}><div className="gj-game-grid">{slots.map(s => <GameCard key={s.userGameId} id={s.userGameId} title={s.userGame.game.title} subtitle={label(s.userGame.activityState)} />)}{Array.from({ length: Math.max(0, limit - slots.length) }, (_, i) => <div key={i} className="gj-slot"><span aria-hidden="true">+</span><small>Available slot</small></div>)}</div><p className="gj-muted gj-small">Adding, pausing and replacing games will be enabled in the rotation stage.</p></Panel><Panel title="Up next">{queue.length ? <div className="gj-list">{queue.map((q, i) => <Link className="gj-list-row" key={q.userGameId} href={`/app/library/${q.userGameId}`}><strong>{i + 1}. {q.userGame.game.title}</strong><small>{q.reason ?? label(q.userGame.activityState)}</small></Link>)}</div> : <Empty title="No upcoming games" description="Paused games and future priorities will appear here." href="/app/library" link="Browse library" />}</Panel></>;
}
