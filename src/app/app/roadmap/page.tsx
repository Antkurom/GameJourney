import type { Metadata } from "next";
import Link from "@/components/workspace/fresh-link";
import prisma from "@/lib/prisma";
import { requireUser, getPreferences, currentMonth, duration } from "@/lib/workspace";
import { PageHeading, Panel, Empty, Metric } from "@/components/workspace/ui";
export const metadata: Metadata = { title: "Roadmap" };
export default async function RoadmapPage() {
  const user = await requireUser();
  const prefs = await getPreferences(user.id);
  const month = currentMonth(prefs?.timezone ?? "Europe/Riga");
  const roadmap = await prisma.roadmap.findUnique({ where: { userId_monthStart: { userId: user.id, monthStart: month } }, include: { items: { where: { userGame: { userId: user.id } }, orderBy: { position: "asc" }, include: { userGame: { include: { game: true } } } } } });
  const planned = roadmap?.items.reduce((sum, item) => sum + item.allocatedMinutes, 0) ?? 0;
  return <><PageHeading eyebrow={month.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })} title="Gaming roadmap" description="A flexible time budget, with space for spontaneous adventures. No appointments or overdue games." /><div className="gj-metrics"><Metric title="Monthly capacity" value={roadmap ? duration(roadmap.capacityMinutes * 60) : "Not estimated"} /><Metric title="Planned time" value={roadmap ? duration(planned * 60) : "—"} /><Metric title="Free choice" value={roadmap ? duration(roadmap.reserveMinutes * 60) : `${prefs?.reservePercent ?? 25}%`} detail="Reserved for spontaneous gaming" /></div><Panel title="Your priorities">{roadmap?.items.length ? <div className="gj-list">{roadmap.items.map(i => <Link className="gj-list-row" key={i.id} href={`/app/library/${i.userGameId}`}><strong>{i.userGame.game.title}</strong><small>{duration(i.allocatedMinutes * 60)}</small></Link>)}</div> : <Empty title="No planned games yet" description="Roadmap generation will use your actual session history and available time." />}</Panel></>;
}
