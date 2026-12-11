import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { localDate, secondsBetween, timerTotals } from '@/lib/session-time';

const redirect=(notice:string)=>new Response(null,{status:303,headers:{Location:`/app/activity?notice=${notice}`,'Cache-Control':'no-store'}});
const unfinished=['RUNNING','PAUSED','FINISH_PENDING'] as const;
const moods=['VERY_NEGATIVE','NEGATIVE','NEUTRAL','POSITIVE','VERY_POSITIVE'] as const;
const purposes=['STORY','ACHIEVEMENTS','EXPLORATION','MULTIPLAYER','REPLAY','OTHER'] as const;
const progresses=['NONE','SOME','MILESTONE'] as const;
const reasons=['TIME','NATURAL_STOP','DIFFICULTY','OTHER_GAME','TIRED','LOST_INTEREST','OTHER'] as const;
class Invalid extends Error {}
function optionalEnum<T extends string>(value:string, options:readonly T[]): T|null {
  if(!value) return null;
  if(!options.includes(value as T)) throw new Invalid('invalid');
  return value as T;
}
function integer(value:string,min:number,max:number) {
  if(!/^\d+$/.test(value)) throw new Invalid('invalid');
  const n=Number(value); if(!Number.isSafeInteger(n)||n<min||n>max) throw new Invalid('invalid'); return n;
}
function minutes(hours:string,mins:string) { return integer(hours,0,100000)*60+integer(mins,0,59); }
function dateField(value:string, today:Date) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Invalid('invalid');
  const d=new Date(`${value}T00:00:00Z`);
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value||d>today) throw new Invalid('invalid'); return d;
}
export async function POST(request:Request) {
  const origin=request.headers.get('origin'),host=request.headers.get('host');
  try { if(!origin||!host||new URL(origin).host!==host||new URL(origin).protocol!==new URL(request.url).protocol) return new Response('Invalid origin',{status:403}); }
  catch { return new Response('Invalid origin',{status:403}); }
  const session=await auth.api.getSession({headers:request.headers});
  if(!session) return new Response(null,{status:303,headers:{Location:'/login'}});
  const userId=session.user.id;
  const form=await request.formData().catch(()=>null); if(!form) return redirect('invalid');
  const field=(key:string)=>{const v=form.get(key); return typeof v==='string'?v.trim():'';};
  const op=field('operation');
  const id=field('id');
  const metadata=()=>{
    const updateText=field('updateText'); if(updateText.length>500) throw new Invalid('invalid');
    return {mood:optionalEnum(field('mood'),moods),progress:optionalEnum(field('progress'),progresses),stopReason:optionalEnum(field('stopReason'),reasons),updateText:updateText||null};
  };
  try {
    const notice=await prisma.$transaction(async tx=>{
      const now=new Date();
      const settings=await tx.userSettings.findUnique({where:{userId}});
      const timezone=settings?.timezone??'Europe/Riga',today=localDate(now,timezone);
      if(op==='start'||op==='manual') {
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Invalid('invalid');
        const existing=await tx.gamingSession.findUnique({where:{id},select:{userId:true}});
        if(existing) {if(existing.userId!==userId) throw new Invalid('invalid'); return 'already_saved';}
        const userGameId=field('game');
        const game=await tx.userGame.findFirst({where:{id:userGameId,userId},include:{rotationSlot:true,goals:{where:{status:'OPEN'},take:1}}});
        if(!game) throw new Invalid('invalid');
        const mode=field('mode'); if(mode!=='SPONTANEOUS'&&mode!=='COMMITTED') throw new Invalid('invalid');
        if(mode==='COMMITTED'&&!game.rotationSlot) throw new Invalid('rotation_required');
        const purpose=optionalEnum(field('purpose'),purposes)??'OTHER';
        const common={id,userId,userGameId,goalId:game.goals[0]?.id,timezone,playMode:mode,purpose} as const;
        const attemptForPlay=async()=>{
          if(mode!=='COMMITTED') return undefined;
          const existing=await tx.gameAttempt.findFirst({where:{userGameId,state:'ACTIVE'},orderBy:{ordinal:'desc'}});
          if(existing) return existing.id;
          const latest=await tx.gameAttempt.findFirst({where:{userGameId},orderBy:{ordinal:'desc'}});
          const snapshot=await tx.steamPlaytimeSnapshot.findFirst({where:{userGameId},orderBy:{fetchedAt:'desc'}});
          const attempt=await tx.gameAttempt.create({data:{userGameId,goalId:game.goals[0]?.id,ordinal:(latest?.ordinal??0)+1,state:'ACTIVE',startedAt:op==='start'?now:null,restartKind:latest||game.firstLocalPlayAt||snapshot?.totalMinutes?'CONTINUE_SAVE':game.storyState==='NOT_STARTED'?'FIRST_PLAY':'UNKNOWN'}});
          return attempt.id;
        };
        if(op==='start') {
          if(await tx.gamingSession.findFirst({where:{userId,state:{in:[...unfinished]}}})) throw new Invalid('active_exists');
          await tx.gamingSession.create({data:{...common,attemptId:await attemptForPlay(),startedAt:now,localDate:today,state:'RUNNING'}}); return 'started';
        }
        const activeSeconds=minutes(field('hours'),field('minutes'))*60;
        if(activeSeconds<=0) throw new Invalid('invalid');
        const day=dateField(field('date'),today);
        const data=metadata();
        const duplicate=await tx.gamingSession.findFirst({where:{userId,userGameId,localDate:day,state:'FINALIZED',activeSeconds}});
        if(duplicate&&field('allowDuplicate')!=='yes') throw new Invalid('possible_duplicate');
        await tx.gamingSession.create({data:{...common,...data,attemptId:await attemptForPlay(),localDate:day,trackingMode:'MANUAL',timePrecision:'DURATION_ONLY',state:'FINALIZED',activeSeconds}});
        // Duration-only records have no known clock time. Record date at UTC midnight as a date marker, not a fabricated session start.
        if(game.activityState==='UNPLAYED') await tx.userGame.update({where:{id:userGameId},data:{activityState:'INACTIVE'}});
        return 'saved';
      }
      if(!['pause','resume','finish','save','discard','delete'].includes(op)) throw new Invalid('invalid');
      const version=integer(field('version'),0,2147483646);
      const current=await tx.gamingSession.findFirst({where:{id,userId},include:{breaks:{orderBy:{position:'asc'}},userGame:true}});
      if(!current||current.version!==version) throw new Invalid('conflict');
      if(op==='delete') {
        if(current.state!=='FINALIZED'||field('confirm')!=='yes') throw new Invalid('invalid');
        // Retain linked history when later modules attach events or attempts.
        if(await tx.gameEvent.count({where:{sessionId:id}})) throw new Invalid('linked_history');
        const updated=await tx.gamingSession.updateMany({where:{id,userId,version,state:'FINALIZED'},data:{state:'DISCARDED',version:{increment:1}}});
        if(updated.count!==1) throw new Invalid('conflict'); return 'deleted';
      }
      if(!unfinished.some(s=>s===current.state)||!current.startedAt) throw new Invalid('conflict');
      const open=current.breaks.find(b=>b.startedAt&&!b.endedAt);
      if(op==='pause'&&current.state!=='RUNNING'||op==='resume'&&(current.state!=='PAUSED'||!open)||op==='finish'&&current.state==='FINISH_PENDING'||op==='save'&&current.state!=='FINISH_PENDING') throw new Invalid('conflict');
      if(op==='discard'&&field('confirm')!=='yes') throw new Invalid('invalid');
      const changed=await tx.gamingSession.updateMany({where:{id,userId,version,state:current.state},data:{version:{increment:1}}});
      if(changed.count!==1) throw new Invalid('conflict');
      if(op==='pause') {
        await tx.sessionBreak.create({data:{gamingSessionId:id,startedAt:now,position:(current.breaks[current.breaks.length-1]?.position??-1)+1}});
        await tx.gamingSession.update({where:{id},data:{state:'PAUSED'}}); return 'paused';
      }
      if(op==='resume'||op==='finish'||op==='discard') {
        if(open?.startedAt) await tx.sessionBreak.update({where:{id:open.id},data:{endedAt:now,durationSeconds:secondsBetween(open.startedAt,now)}});
      }
      if(op==='resume') {await tx.gamingSession.update({where:{id},data:{state:'RUNNING'}}); return 'resumed';}
      if(op==='finish') {
        const totals=timerTotals(current.startedAt,now,current.breaks);
        await tx.gamingSession.update({where:{id},data:{...totals,endedAt:now,state:'FINISH_PENDING'}}); return 'finished';
      }
      if(op==='discard') {await tx.gamingSession.update({where:{id},data:{state:'DISCARDED',endedAt:current.endedAt??now}}); return 'discarded';}
      const data=metadata();
      if(current.activeSeconds<=0&&field('correct')!=='yes') throw new Invalid('zero_time');
      if(field('correct')==='yes') {
        const activeSeconds=minutes(field('hours'),field('minutes'))*60;
        if(activeSeconds<=0) throw new Invalid('invalid');
        // Correction supplies duration only, so no false exact timestamps or break intervals survive.
        await tx.sessionBreak.deleteMany({where:{gamingSessionId:id}});
        await tx.gamingSession.update({where:{id},data:{...data,state:'FINALIZED',timePrecision:'DURATION_ONLY',startedAt:null,endedAt:null,elapsedSeconds:null,breakSeconds:null,activeSeconds}});
      } else await tx.gamingSession.update({where:{id},data:{...data,state:'FINALIZED'}});
      const game=current.userGame;
      await tx.userGame.update({where:{id:game.id},data:{firstLocalPlayAt:game.firstLocalPlayAt??current.startedAt,lastLocalPlayAt:game.lastLocalPlayAt&&game.lastLocalPlayAt>current.startedAt?game.lastLocalPlayAt:current.startedAt,...(game.activityState==='UNPLAYED'?{activityState:'INACTIVE' as const}:{})}});
      return 'saved';
    },{isolationLevel:'Serializable'});
    try { revalidatePath('/app','layout'); } catch(error) { console.error('Session revalidation failed',error); }
    return redirect(notice);
  } catch(error) {
    if(error instanceof Invalid) return redirect(error.message);
    const code=(error as {code?:string})?.code;
    if(code==='P2002'||code==='P2034') return redirect('conflict');
    console.error('Session mutation failed',error); return redirect('failed');
  }
}
