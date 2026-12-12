import Link from "@/components/workspace/fresh-link";
import prisma from "@/lib/prisma";
import {profileGames} from "@/lib/profile";
import {dailyMoods,dailySuggestions,type DailyMood} from "@/lib/recommendations";
import DailyChoice from "@/components/workspace/daily-choice";
import { requireUser, getPreferences, duration, currentMonth, label } from "@/lib/workspace";
import { PageHeading, Panel, Empty, Metric, GameCard } from "@/components/workspace/ui";

export default async function OverviewPage() {
  const user = await requireUser();
  const prefs = await getPreferences(user.id);
  const month = currentMonth(prefs?.timezone ?? "Europe/Riga");
  const year = month.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year + 1, 0, 1));
  const [rotation, queue, tracked, completed, libraryCount, latest, intentions, profile, candidates] = await Promise.all([
    prisma.rotationSlot.findMany({ where: { userId: user.id }, orderBy: { position: "asc" }, include: { userGame: { include: { game: true } } } }),
    prisma.queueEntry.findMany({ where: { userId: user.id }, orderBy: { position: "asc" }, take: 3, include: { userGame: { include: { game: true } } } }),
    prisma.gamingSession.aggregate({ where: { userId: user.id, state: "FINALIZED" }, _sum: { activeSeconds: true }, _count: true }),
    prisma.gameEvent.groupBy({ by: ["userGameId"], where: { userGame: { userId: user.id }, eventType: "GOAL_REACHED", goal: { status: "REACHED", reachedAt: { not: null } }, localDate: { gte: yearStart, lt: yearEnd }, corrections: { none: {} } } }),
    prisma.userGame.count({ where: { userId: user.id } }),
    prisma.gamingSession.findFirst({ where: { userId: user.id, state: "FINALIZED" }, orderBy: { createdAt: "desc" }, include: { userGame: { include: { game: true } } } }),
    prisma.monthlyIntention.findMany({where:{userId:user.id,monthStart:month},include:{userGame:{include:{game:true}}},orderBy:{createdAt:"asc"}}),
    prisma.gamingProfile.findUnique({where:{userId:user.id},select:{finishedAt:true,interests:true}}),
    profileGames(user.id),
  ]);
  const limit = prefs?.rotationLimit ?? 4;
  const current = rotation[0]?.userGame;
  const suggestions = Object.fromEntries(dailyMoods.map(m=>[m.key,dailySuggestions(candidates,profile?.interests??[],m.key).map(({game,reason})=>({id:game.id,title:game.title,reason,steam:!!game.steamAppId,urls:game.steamAppId?[`https://cdn.cloudflare.steamstatic.com/steam/apps/${game.steamAppId}/library_600x900.jpg`,`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.steamAppId}/library_600x900.jpg`]:[]}))])) as Record<DailyMood,{id:string;title:string;reason:string;steam:boolean;urls:string[]}[]>;
  return <>
    <PageHeading eyebrow="YOUR PERSONAL GAMING SPACE" title={`Welcome, ${user.name}`} description="Make time for the games you love. Progress at your own pace." />
    {!profile?.finishedAt?<Panel title="Make GameJourney your own"><p>Import games, choose your interests and find your first recommendations. All steps are optional.</p><Link className="gj-button" href="/app/guide">Getting started</Link></Panel>:<Link className="gj-text-link" href="/app/guide">Getting started · Find your own approach →</Link>}
    <div className="gj-overview-grid">
      <section className="gj-hero"><p className="gj-eyebrow">{current ? "PICK UP WHERE YOU LEFT OFF" : "YOUR NEXT ADVENTURE"}</p><h2>{current?.game.title ?? "A journey worth playing"}</h2><p>{current?.nextObjective ?? (current ? "Return whenever you are ready." : "Build a collection of the games you already own, choose your priorities and make the most of your gaming time.")}</p>{current && latest?.userGameId === current.id && latest.updateText && <p className="gj-muted">Last update: {latest.updateText}</p>}<Link className="gj-button" href={current ? `/app/library/${current.id}` : "/app/library"}>{current ? "View game" : "Explore your library"} <span aria-hidden="true">→</span></Link></section>
      <div className="gj-metrics gj-metrics-side"><Metric title="Tracked playtime" value={duration(tracked._sum.activeSeconds ?? 0)} detail="All finalized local sessions" /><Metric title="Games completed this year" value={completed.length} detail={`Distinct games with a recorded goal completion in ${year}`} /><Metric title="Games in library" value={libraryCount} /></div>
    </div>
    {libraryCount>0&&<Panel title="What should I play?"><DailyChoice suggestions={suggestions}/></Panel>}
    <Panel title="Active rotation" action={<Link className="gj-text-link" href="/app/rotation">View rotation →</Link>}><p className="gj-muted gj-small">{rotation.length} of {limit} slots occupied</p><div className="gj-game-grid">{rotation.map(slot => <GameCard key={slot.userGameId} id={slot.userGameId} title={slot.userGame.game.title} steamAppId={slot.userGame.game.steamAppId} coverUrl={slot.userGame.game.coverUrl} subtitle={label(slot.userGame.activityState)} />)}{Array.from({ length: Math.max(0, limit - rotation.length) }, (_, i) => <Link key={`empty-${i}`} href="/app/rotation" className="gj-slot"><span aria-hidden="true">+</span><small>Available slot</small></Link>)}</div></Panel>
    <div className="gj-two-col"><Panel title="Up next" action={<Link className="gj-text-link" href="/app/rotation">View queue →</Link>}>{queue.length ? <div className="gj-list">{queue.map(q => <Link className="gj-list-row" key={q.userGameId} href={`/app/library/${q.userGameId}`}><strong>{q.userGame.game.title}</strong><small>{label(q.userGame.activityState)}</small></Link>)}</div> : <Empty title="Your queue is clear" description="Upcoming priorities will appear here." />}</Panel>
    <Panel title="Monthly roadmap" action={<Link className="gj-text-link" href="/app/roadmap">View plan →</Link>}>{intentions.length ? <div className="gj-list">{intentions.slice(0,4).map(i=><Link className="gj-list-row" key={i.userGameId} href={`/app/library/${i.userGameId}`}><strong>{i.userGame.game.title}</strong><small>{i.note||"Optional intention"}</small></Link>)}</div> : <Empty title="Keep the month open" description="Choose a few games you might enjoy, or play spontaneously." />}</Panel></div>
    <Panel title="Last session" action={<Link className="gj-text-link" href="/app/activity">All activity →</Link>}>{latest ? <div className="gj-list-row"><div><strong>{latest.userGame.game.title}</strong><p className="gj-muted">{latest.updateText ?? "No session update recorded."}</p></div><strong>{duration(latest.activeSeconds)}</strong></div> : <Empty title="Ready when you are" description="Your recorded sessions and short updates will appear here." />}</Panel>
  </>;
}
