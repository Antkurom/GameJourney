import type { Metadata } from 'next';
import prisma from '@/lib/prisma';
import { requireUser, getPreferences, duration, moods, label } from '@/lib/workspace';
import { dayKey, zoneDay, periodFor, summarize, startDay, DAY } from '@/lib/insights-math';
import { PageHeading, Panel, Empty, Metric } from '@/components/workspace/ui';
import Link from '@/components/workspace/fresh-link';
import './insights.css';
export const metadata: Metadata = { title: 'Insights' };
const periods = [{key:'7',name:'7 days'},{key:'30',name:'30 days'},{key:'year',name:'This year'},{key:'all',name:'All time'}];
const percent=(n:number,d:number)=>d?`${Math.round(n/d*100)}%`:'Not enough data';
function Bars({rows,denominator,empty}:{rows:{title:string;value:number;display:string;href?:string;mood?:string}[];denominator:number;empty:string}){
  if(!denominator)return <Empty title="Not enough data" description={empty}/>;
  return <div className="gj-mood-list">{rows.map(r=><div key={r.href??r.title}><div className="gj-list-row"><span>{r.href?<Link className="gj-text-link" href={r.href}>{r.title}</Link>:r.title}</span><strong>{r.display}</strong></div><div className="gj-progress-track" aria-hidden="true"><div data-mood={r.mood} style={{width:`${Math.min(100,r.value/denominator*100)}%`}}/></div></div>)}</div>;
}
export default async function InsightsPage({searchParams}:{searchParams:Promise<{period?:string}>}){
  const user=await requireUser();const prefs=await getPreferences(user.id);const zone=prefs?.timezone??'Europe/Riga',today=zoneDay(new Date(),zone);
  const {period,start,end}=periodFor((await searchParams).period,today);
  const dates={...(start?{gte:new Date(`${start}T00:00:00Z`)}:{}),lt:new Date(`${end}T00:00:00Z`)};
  const [records,events,historical,attempts,exclusions]=await Promise.all([
    prisma.gamingSession.findMany({where:{userId:user.id,state:'FINALIZED'},select:{userGameId:true,localDate:true,timePrecision:true,startedAt:true,endedAt:true,activeSeconds:true,elapsedSeconds:true,breakSeconds:true,playMode:true,purpose:true,mood:true,breaks:{select:{startedAt:true,endedAt:true}},userGame:{select:{game:{select:{title:true}}}}}}),
    prisma.gameEvent.findMany({where:{userGame:{userId:user.id},localDate:dates,corrections:{none:{}},OR:[{eventType:'GOAL_REACHED',goal:{status:'REACHED',reachedAt:{not:null}}},{eventType:'RETURNED'}]},select:{userGameId:true,goalId:true,eventType:true}}),
    prisma.userGame.count({where:{userId:user.id,goals:{some:{status:'REACHED',reachedAt:null}}}}),
    prisma.gameAttempt.findMany({where:{userGame:{userId:user.id}},select:{startedAt:true,createdAt:true}}),
    prisma.observationExclusion.findMany({where:{userId:user.id},select:{localDate:true}}),
  ]);
  const stats=summarize(records,zone,start,end);
  const inPeriod=(d:string)=>(!start||d>=start)&&d<end;
  const completed=events.filter(e=>e.eventType==='GOAL_REACHED');
  const titles=new Map(records.map(r=>[r.userGameId,r.userGame.game.title]));
  const firstObserved=zoneDay(prefs?.observationStartedAt??user.createdAt,zone);
  const coverageStart=start&&start>firstObserved?start:firstObserved;
  const observedDays=Math.max(0,Math.round((Date.parse(today)-Date.parse(coverageStart))/DAY)-exclusions.filter(e=>dayKey(e.localDate)>=coverageStart&&dayKey(e.localDate)<today).length);
  const monthly=period==='all'||period==='year';
  const buckets=new Map<string,number>();
  if(!monthly&&start){for(let d=Date.parse(start);d<Date.parse(end);d+=DAY)buckets.set(dayKey(new Date(d)),0);}
  if(period==='year'){for(let m=1;m<=Number(today.slice(5,7));m++)buckets.set(`${today.slice(0,4)}-${String(m).padStart(2,'0')}`,0);}
  for(const [day,value] of stats.days){const key=monthly?day.slice(0,7):day;buckets.set(key,(buckets.get(key)??0)+value);}
  const trend=[...buckets].sort(([a],[b])=>a.localeCompare(b));
  const max=Math.max(0,...trend.map(([,v])=>v));
  const top=[...stats.games].sort((a,b)=>b[1]-a[1]).slice(0,10);
  const attemptCount=attempts.filter(a=>inPeriod(zoneDay(a.startedAt??a.createdAt,zone))).length;
  const starting=records.filter(r=>inPeriod(startDay(r,zone)));
  const knownBreaks=starting.filter(r=>r.breakSeconds!==null);
  const knownElapsed=starting.filter(r=>r.elapsedSeconds!==null);
  const returned=new Set(events.filter(e=>e.eventType==='RETURNED').map(e=>e.userGameId)).size;
  return <><PageHeading eyebrow="YOUR RECORDED ACTIVITY" title="Personal insights" description="Understand your habits using saved sessions, not estimates of Steam playtime."/>
    <nav aria-label="Analytics period" className="gj-insights-period">{periods.map(p=><Link key={p.key} href={`/app/insights?period=${p.key}`} aria-current={p.key===period?'page':undefined} className={`gj-button ${p.key===period?'':'gj-button-outline'}`}>{p.name}</Link>)}</nav>
    <p className="gj-muted gj-small">{start??'All recorded dates'} – {today} · {zone} · {observedDays} completed observation days after exclusions. Missing sessions are not proof that you did not play.</p>
    <div className="gj-metrics"><Metric title="Actual playtime" value={duration(stats.seconds)}/><Metric title="Sessions started" value={stats.sessions}/><Metric title="Average session" value={stats.average===null?'Not enough data':duration(stats.average)} detail="Full duration of sessions starting in period"/><Metric title="Games played" value={stats.games.size}/><Metric title="Known break time" value={knownBreaks.length?duration(knownBreaks.reduce((sum,r)=>sum+(r.breakSeconds??0),0)):'Not enough data'} detail={`${knownBreaks.length} of ${stats.sessions} sessions starting in period`}/><Metric title="Known elapsed time" value={knownElapsed.length?duration(knownElapsed.reduce((sum,r)=>sum+(r.elapsedSeconds??0),0)):'Not enough data'} detail={`${knownElapsed.length} of ${stats.sessions} sessions starting in period`}/><Metric title="First locally tracked games" value={stats.first} detail="Not first-ever Steam play"/><Metric title="Games completed" value={new Set(completed.map(e=>e.userGameId)).size}/><Metric title="Goals completed" value={new Set(completed.map(e=>e.goalId).filter(Boolean)).size}/><Metric title="Recorded attempts started" value={attemptCount}/><Metric title="Games returned to" value={returned}/><Metric title="Previously completed games" value={historical} detail="All-time classification; excluded from dated totals"/></div>
    <Panel title={monthly?'Monthly tracked playtime':'Daily tracked playtime'}>{max?<div className="gj-insights-chart">{trend.map(([key,value])=><div className="gj-insights-column" key={key} title={`${key}: ${duration(value)}`}><span className="gj-insights-value">{value?duration(value):'0h'}</span><div className="gj-insights-barbox"><div style={{height:`${value/max*100}%`}}/></div><span className="gj-insights-date">{monthly?key:key.slice(5)}</span></div>)}</div>:<Empty title="No tracked playtime in this period" description="Save a gaming session to start building your activity trend." href="/app/activity" link="Open activity"/>}<p className="gj-muted gj-small">Zero bars mean no recorded active time. Exact sessions split across calendar days; duration-only records use their saved date.</p></Panel>
    <div className="gj-two-col"><Panel title="Most played games"><Bars rows={top.map(([id,value])=>({title:titles.get(id)??'Game',value,display:duration(value),href:`/app/library/${id}`}))} denominator={stats.seconds} empty="Save a session to see your most played games."/></Panel><Panel title="Play mode"><Bars rows={['COMMITTED','SPONTANEOUS'].map(k=>({title:label(k),value:stats.modes.get(k)??0,display:`${duration(stats.modes.get(k)??0)} · ${percent(stats.modes.get(k)??0,stats.seconds)}`}))} denominator={stats.seconds} empty="Record committed or spontaneous gaming to see the balance."/></Panel></div>
    <div className="gj-two-col"><Panel title="Gaming purposes"><Bars rows={['STORY','ACHIEVEMENTS','EXPLORATION','MULTIPLAYER','REPLAY','OTHER'].map(k=>({title:label(k),value:stats.purposes.get(k)??0,display:`${duration(stats.purposes.get(k)??0)} · ${percent(stats.purposes.get(k)??0,stats.seconds)}`}))} denominator={stats.seconds} empty="Your recorded session purposes will appear here."/></Panel><Panel title="Session experiences"><p className="gj-muted">{stats.reported} of {stats.sessions} sessions have a mood report. Unreported sessions are not neutral.</p><Bars rows={moods.map(m=>({title:`${m.emoji} ${m.name}`,value:stats.moods.get(m.key)??0,display:`${stats.moods.get(m.key)??0} · ${percent(stats.moods.get(m.key)??0,stats.reported)}`,mood:m.key}))} denominator={stats.reported} empty="Mood is optional. No mood reports in this period."/></Panel></div>
  </>;
}
