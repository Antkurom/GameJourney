import type { Prisma } from '@/generated/prisma/client';
import prisma from '@/lib/prisma';
import { localDate } from '@/lib/session-time';
import { DAY, dateKey, nextMonth, capacityEstimate, allocate, rankCandidates, type Candidate } from './roadmap-math';

type Db = Prisma.TransactionClient;
export async function roadmapContext(userId:string, month:Date, db:Db=prisma) {
  const [user,prefs] = await Promise.all([db.user.findUniqueOrThrow({where:{id:userId},select:{createdAt:true}}),db.userSettings.findUnique({where:{userId}})]);
  const timezone=prefs?.timezone??'Europe/Riga',today=localDate(new Date(),timezone);
  const observationStart=localDate(prefs?.observationStartedAt??user.createdAt,timezone);
  const from=new Date(Math.max(observationStart.getTime(),today.getTime()-28*DAY));
  const [exclusions,observed,games,actual,plan] = await Promise.all([
    db.observationExclusion.findMany({where:{userId,localDate:{gte:from,lt:today}},select:{localDate:true}}),
    db.gamingSession.groupBy({by:['localDate'],where:{userId,state:'FINALIZED',localDate:{gte:from,lt:today}},_sum:{activeSeconds:true}}),
    db.userGame.findMany({where:{userId,activityState:{not:'RETIRED'}},include:{game:{select:{title:true}},rotationSlot:true,queueEntry:true,collectionMemberships:{where:{collection:{key:'avoid'}},select:{collectionId:true},take:1},goals:{where:{status:{in:['OPEN','REACHED']}},orderBy:{createdAt:'desc'}},snapshots:{orderBy:{fetchedAt:'desc'},take:1}}}),
    db.gamingSession.groupBy({by:['userGameId','playMode'],where:{userId,state:'FINALIZED',localDate:{gte:month,lt:nextMonth(month)}},_sum:{activeSeconds:true}}),
    db.roadmap.findUnique({where:{userId_monthStart:{userId,monthStart:month}},include:{items:{where:{userGame:{userId}},orderBy:{position:'asc'},include:{userGame:{include:{game:true}}}}}}),
  ]);
  const excluded=new Set(exclusions.map(x=>dateKey(x.localDate)));
  const days=Math.max(0,Math.round((today.getTime()-from.getTime())/DAY)-excluded.size);
  const seconds=observed.filter(x=>!excluded.has(dateKey(x.localDate))).reduce((sum,x)=>sum+(x._sum.activeSeconds??0),0);
  const estimate=capacityEstimate(seconds,days,Math.round((nextMonth(month).getTime()-month.getTime())/DAY),prefs?.capacityOverrideMinutes??null);
  const candidates:Candidate[]=[];
  for(const g of games){
    if (!g.rotationSlot && !g.queueEntry && g.collectionMemberships.length) continue;
    const open=g.goals.find(x=>x.status==='OPEN');
    if(!open && (g.goals.some(x=>x.status==='REACHED')||g.storyState==='FINISHED')) continue;
    const snap=g.snapshots[0],local=g.lastLocalPlayAt?.getTime()??0,steam=snap?.lastPlayedAt?.getTime()??0,lastPlay=Math.max(local,steam);
    const age=lastPlay ? (Date.now()-lastPlay)/DAY : Infinity;
    const started=!!g.firstLocalPlayAt || (snap?.totalMinutes??0)>0 || g.storyState==='IN_PROGRESS';
    const remaining=open?.remainingMinutes??null;
    const score=(started?40:0)+(age<=14?20:age<=30?10:0)+(remaining!==null?(remaining<=300?20:remaining<=900?10:0):0)+(g.manualPriority>0?30:0);
    const priority=g.rotationSlot?g.rotationSlot.position:g.queueEntry?100+g.queueEntry.position:1000000000;
    const reason=g.rotationSlot?'Active rotation':g.queueEntry?'Your priority queue':started?'Previously started':'Available to try';
    candidates.push({id:g.id,title:g.game.title,goalId:open?.id??null,remaining,estimateSource:remaining===null?'UNKNOWN':'MANUAL',score,lastPlay,priority,reason});
  }
  const reservePercent=prefs?.reservePercent??25;
  return {today,observationStart,from,days,seconds,excluded:[...excluded],estimate,reservePercent,override:prefs?.capacityOverrideMinutes??null,candidates:rankCandidates(candidates),actual,plan,draft:estimate.minutes===null?null:allocate(estimate.minutes,reservePercent,candidates)};
}
