import { mutationResponse } from "@/lib/mutation-feedback";
import { isTrustedMutation } from '@/lib/request-origin';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { localDate } from '@/lib/session-time';

const go=(notice:string,game?:string)=>{
 const params=new URLSearchParams({notice});
 if(game&&game.length<=200) params.set('game',game);
 return new Response(null,{status:303,headers:{Location:`/app/rotation?${params}${params.has('game')?'#activate':''}`,'Cache-Control':'no-store'}});
};
class Invalid extends Error {}
async function mutate(request:Request){
  if (!isTrustedMutation(request)) return new Response('Invalid origin',{status:403});
  const session=await auth.api.getSession({headers:request.headers});
  if(!session) return new Response(null,{status:303,headers:{Location:'/login'}});
  const userId=session.user.id;
  const form=await request.formData().catch(()=>null); if(!form) return go('invalid');
  const f=(k:string)=>{const v=form.get(k);return typeof v==='string'?v.trim():'';};
  const op=f('operation'),id=f('game');
  const pending=op==='activate'?id:op==='pause'?f('pendingGame'):'';
  try {
    const notice=await prisma.$transaction(async tx=>{
      const prefs=await tx.userSettings.findUnique({where:{userId}});
      const limit=prefs?.rotationLimit??4,now=new Date(),date=localDate(now,prefs?.timezone??'Europe/Riga');
      const slots=await tx.rotationSlot.findMany({where:{userId},orderBy:{position:'asc'}});
      if(op==='limit'){
        const n=Number(f('limit'));if(!/^\d+$/.test(f('limit'))||!Number.isInteger(n)||n<1||n>10) throw new Invalid('invalid');
        if(n<slots.length) throw new Invalid('limit_low');
        await tx.userSettings.upsert({where:{userId},create:{userId,rotationLimit:n},update:{rotationLimit:n}});return 'limit_saved';
      }
      const game=await tx.userGame.findFirst({where:{id,userId},include:{goals:{where:{status:'OPEN'},take:1}}});
      if(!game) throw new Invalid('invalid');
      let currentGoalId=game.goals[0]?.id;
      const queue=await tx.queueEntry.findMany({where:{userId},orderBy:{position:'asc'}});
      type Entry={userGameId:string;reason:string|null;createdAt:Date};
      const writeQueue=async(items:Entry[])=>{
        await tx.queueEntry.deleteMany({where:{userId}});
        if(items.length) await tx.queueEntry.createMany({data:items.map((e,position)=>({userId,userGameId:e.userGameId,reason:e.reason,createdAt:e.createdAt,position}))});
      };
      const without=(gameId:string)=>queue.filter(q=>q.userGameId!==gameId);
      const guard=async(gameId:string)=>{if(await tx.gamingSession.findFirst({where:{userId,userGameId:gameId,state:{in:['RUNNING','PAUSED','FINISH_PENDING']}}})) throw new Invalid('finish_session');};
      const event=async(gameId:string,eventType:'PAUSED'|'RETURNED'|'RESTARTED'|'RETIRED',attemptId?:string)=>{await tx.gameEvent.create({data:{userGameId:gameId,eventType,attemptId,occurredAt:now,localDate:date}});};
      const pause=async(gameId:string)=>{
        await guard(gameId);
        await tx.rotationSlot.delete({where:{userGameId:gameId}});
        await tx.userGame.update({where:{id:gameId},data:{activityState:'PAUSED'}});
        await tx.gameAttempt.updateMany({where:{userGameId:gameId,state:'ACTIVE'},data:{state:'PAUSED'}});
        await event(gameId,'PAUSED');
      };
      const restart=async(kind:'RESTART'|'CONTINUE_SAVE')=>{
        await guard(id);
        await tx.gameAttempt.updateMany({where:{userGameId:id,state:{in:['ACTIVE','PAUSED']}},data:{state:'ABANDONED',endedAt:now}});
        const max=await tx.gameAttempt.aggregate({where:{userGameId:id},_max:{ordinal:true}});
        const attempt=await tx.gameAttempt.create({data:{userGameId:id,goalId:currentGoalId,ordinal:(max._max.ordinal??0)+1,restartKind:kind,startedAt:now,state:'ACTIVE'}});
        await event(id,kind==='RESTART'?'RESTARTED':'RETURNED',attempt.id);
      };
      const active=slots.find(s=>s.userGameId===id);
      if(op==='activate'){
        if(active) return 'already_active';
        if(game.activityState==='RETIRED') throw new Invalid('retired');
        await guard(id);
        const choice=f('attempt'); if(!['continue','new_continue','restart'].includes(choice)) throw new Invalid('invalid');
        const goalChoice=f('goal'),custom=f('customGoal'),existing=game.goals[0];
        if(goalChoice==='KEEP'){if(!existing)throw new Invalid('goal_required');}
        else if(goalChoice){
         const type=(['EXPERIENCE','MAIN_STORY','STORY_AND_EXTRAS','FULL_COMPLETION','ALL_ACHIEVEMENTS','CUSTOM'] as const).find(t=>t===goalChoice);
         if(!type||(type==='CUSTOM'&&(!custom||custom.length>150)))throw new Invalid('goal_required');
         const customLabel=type==='CUSTOM'?custom:null;
         if(existing?.type!==type||existing.customLabel!==customLabel){if(existing)await tx.gameGoal.update({where:{id:existing.id},data:{status:'SUPERSEDED',supersededAt:now}});const next=await tx.gameGoal.create({data:{userGameId:id,type,customLabel}});currentGoalId=next.id;await tx.gameAttempt.updateMany({where:{userGameId:id,state:{in:['ACTIVE','PAUSED']}},data:{goalId:currentGoalId}});}
        }else throw new Invalid('goal_required');
        const remaining=without(id);let position=0;
        if(slots.length>=limit){
          const displaced=slots.find(s=>s.userGameId===f('replace'));
          if(!displaced) throw new Invalid('full');
          await pause(displaced.userGameId);position=displaced.position;
          await writeQueue([{userGameId:displaced.userGameId,reason:'Recently paused',createdAt:now},...remaining.filter(q=>q.userGameId!==displaced.userGameId)]);
        }else{
          while(slots.some(s=>s.position===position)) position++;
          await writeQueue(remaining);
        }
        await tx.rotationSlot.create({data:{userId,userGameId:id,position}});
        await tx.userGame.update({where:{id},data:{activityState:'ACTIVE'}});
        if(choice==='restart'||choice==='new_continue') await restart(choice==='restart'?'RESTART':'CONTINUE_SAVE');
        else {
          const resumed=await tx.gameAttempt.findFirst({where:{userGameId:id,state:'PAUSED'},orderBy:{ordinal:'desc'}});
          if(resumed) await tx.gameAttempt.update({where:{id:resumed.id},data:{state:'ACTIVE'}});
          if(game.activityState==='PAUSED') await event(id,'RETURNED',resumed?.id);
        }
        return 'activated';
      }
      if(op==='restart'||op==='new_continue'){
        if(!active||f('confirm')!=='yes') throw new Invalid('invalid');
        await restart(op==='restart'?'RESTART':'CONTINUE_SAVE');return 'attempt_saved';
      }
      if(op==='pause'){
        if(!active) throw new Invalid('invalid'); await pause(id);
        await writeQueue([{userGameId:id,reason:'Recently paused',createdAt:now},...without(id)]);return 'paused';
      }
      if(op==='enqueue'){
        if(active||game.activityState==='RETIRED') throw new Invalid('invalid');
        if(queue.some(q=>q.userGameId===id)) return 'queued';
        await writeQueue([...queue,{userGameId:id,reason:'Manual priority',createdAt:now}]);return 'queued';
      }
      if(op==='remove'||op==='up'||op==='down'){
        const index=queue.findIndex(q=>q.userGameId===id);if(index<0) throw new Invalid('invalid');
        if(op==='remove') await writeQueue(without(id));
        else {const target=index+(op==='up'?-1:1);if(target>=0&&target<queue.length){[queue[index],queue[target]]=[queue[target],queue[index]];await writeQueue(queue);}}
        return 'queue_saved';
      }
      if(op==='retire'){
        if(f('confirm')!=='yes') throw new Invalid('invalid');await guard(id);
        await tx.rotationSlot.deleteMany({where:{userId,userGameId:id}});await writeQueue(without(id));
        await tx.gameAttempt.updateMany({where:{userGameId:id,state:{in:['ACTIVE','PAUSED']}},data:{state:'ABANDONED',endedAt:now}});
        await tx.userGame.update({where:{id},data:{activityState:'RETIRED'}});await event(id,'RETIRED');return 'retired_saved';
      }
      if(op==='restore'){
        if(game.activityState!=='RETIRED') throw new Invalid('invalid');await tx.userGame.update({where:{id},data:{activityState:'INACTIVE'}});return 'restored';
      }
      throw new Invalid('invalid');
    },{isolationLevel:'Serializable'});
    try{revalidatePath('/app','layout');}catch(error){console.error('Rotation revalidation failed',error);}
    if(op==='enqueue'&&f('returnTo')==='library'){
      const params=new URLSearchParams({notice});const collection=f('collection');if(collection&&collection.length<=100)params.set('collection',collection);
      return new Response(null,{status:303,headers:{Location:`/app/library?${params}`,'Cache-Control':'no-store'}});
    }
    return go(notice,op==='pause'?pending:undefined);
  }catch(error){if(error instanceof Invalid)return go(error.message,pending);const code=(error as {code?:string})?.code;if(code==='P2002'||code==='P2034')return go('conflict',pending);console.error('Rotation mutation failed',error);return go('failed',pending);}
}

export async function POST(request:Request) {
  return mutationResponse(request, await mutate(request));
}
