import { mutationResponse } from "@/lib/mutation-feedback";
import { isTrustedMutation } from '@/lib/request-origin';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { localDate } from '@/lib/session-time';
import { currentMonth } from '@/lib/workspace';
import { roadmapContext } from '@/lib/roadmap';
import { DAY, monthFrom, parseHours } from '@/lib/roadmap-math';
class Invalid extends Error {}
async function mutate(request:Request){
  if (!isTrustedMutation(request)) return new Response('Invalid origin',{status:403});
  const session=await auth.api.getSession({headers:request.headers});
  if(!session)return new Response(null,{status:303,headers:{Location:'/login'}});
  const userId=session.user.id;
  const form=await request.formData().catch(()=>null);
  const f=(k:string)=>{const v=form?.get(k);return typeof v==='string'?v.trim():'';};
  const month=monthFrom(f('month'))??currentMonth('Europe/Riga');
  const go=(notice:string,preview=false)=>new Response(null,{status:303,headers:{Location:`/app/roadmap/advanced?month=${month.toISOString().slice(0,7)}&notice=${notice}${preview?'&preview=1':''}`,'Cache-Control':'no-store'}});
  try {
    const operation=f('operation');
    const notice=await prisma.$transaction(async tx=>{
      const prefs=await tx.userSettings.findUnique({where:{userId}});
      const now=new Date(),today=localDate(now,prefs?.timezone??'Europe/Riga');
      const current=currentMonth(prefs?.timezone??'Europe/Riga');
      if(month<current && operation!=='edit') throw new Invalid('past');
      if(month>new Date(Date.UTC(current.getUTCFullYear(),current.getUTCMonth()+12,1))) throw new Invalid('invalid');
      const user=await tx.user.findUniqueOrThrow({where:{id:userId},select:{createdAt:true}});
      if(operation==='settings'){
        const percent=Number(f('reserve'));
        const override=f('hours')===''?null:parseHours(f('hours'));
        const start=f('start');
        const date=new Date(`${start}T00:00:00Z`);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==start||date>today||date<localDate(user.createdAt,prefs?.timezone??'Europe/Riga')||!/^\d{1,3}$/.test(f('reserve'))||percent>100||(f('hours')!==''&&override===null))throw new Invalid('invalid');
        // Encode the selected calendar date as a local midday instant so conversion is stable in all supported timezones.
        const previous=prefs?.observationStartedAt??user.createdAt;
        let observationStartedAt=previous;
        if(localDate(previous,prefs?.timezone??'Europe/Riga').getTime()!==date.getTime()){
          observationStartedAt=new Date(date.getTime()+12*3600000);
          const actual=localDate(observationStartedAt,prefs?.timezone??'Europe/Riga');
          observationStartedAt=new Date(observationStartedAt.getTime()+date.getTime()-actual.getTime());
        }
        await tx.userSettings.upsert({where:{userId},create:{userId,reservePercent:percent,capacityOverrideMinutes:override,observationStartedAt},update:{reservePercent:percent,capacityOverrideMinutes:override,observationStartedAt}});
        return 'settings_saved';
      }
      if(operation==='exclude'||operation==='include'){
        const raw=f('date'),date=new Date(`${raw}T00:00:00Z`);
        if(!/^\d{4}-\d{2}-\d{2}$/.test(raw)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==raw||date>=today||date.getTime()<today.getTime()-28*DAY||date<localDate(prefs?.observationStartedAt??user.createdAt,prefs?.timezone??'Europe/Riga'))throw new Invalid('invalid');
        if(operation==='exclude')await tx.observationExclusion.upsert({where:{userId_localDate:{userId,localDate:date}},create:{userId,localDate:date,reason:'Incomplete tracking'},update:{reason:'Incomplete tracking'}});
        else await tx.observationExclusion.deleteMany({where:{userId,localDate:date}});
        return 'observation_saved';
      }
      const ctx=await roadmapContext(userId,month,tx);
      if(f('version')!==String(ctx.plan?.version??-1))throw new Invalid('conflict');
      if(operation==='generate'){
        if(ctx.estimate.minutes===null||!ctx.draft)throw new Invalid('insufficient');
        if(ctx.plan&&f('confirm')!=='yes')throw new Invalid('confirm');
        const capacity=ctx.estimate.minutes;
        // Draft allocations are submitted from the preview; if the draft has changed, request another preview.
        const fingerprint=JSON.stringify([capacity,ctx.draft.reserve,ctx.estimate.source,ctx.days,ctx.draft.items.map(i=>[i.id,i.goalId,i.minutes])]);
        if(f('draft')!==fingerprint)throw new Invalid('draft_changed');
        const plan=await tx.roadmap.upsert({where:{userId_monthStart:{userId,monthStart:month}},create:{userId,monthStart:month,capacityMinutes:capacity,reserveMinutes:ctx.draft.reserve,source:ctx.estimate.source,coverageDays:ctx.days},update:{capacityMinutes:capacity,reserveMinutes:ctx.draft.reserve,source:ctx.estimate.source,coverageDays:ctx.days,version:{increment:1}}});
        await tx.roadmapItem.deleteMany({where:{roadmapId:plan.id}});
        if(ctx.draft.items.length)await tx.roadmapItem.createMany({data:ctx.draft.items.map((i,position)=>({roadmapId:plan.id,userGameId:i.id,goalId:i.goalId,allocatedMinutes:i.minutes,position,estimateSource:i.estimateSource}))});
        return 'generated';
      }
      if(!ctx.plan)throw new Invalid('invalid');
      const plan=ctx.plan;
      if(operation==='edit'){
        const values=plan.items.map(i=>({i,minutes:parseHours(f(`hours_${i.id}`))}));
        if(values.some(v=>v.minutes===null)||values.reduce((sum,v)=>sum+(v.minutes??0),0)>plan.capacityMinutes-plan.reserveMinutes)throw new Invalid('budget');
        for(const v of values){if(v.minutes===0)await tx.roadmapItem.delete({where:{id:v.i.id}});else if(v.minutes!==v.i.allocatedMinutes)await tx.roadmapItem.update({where:{id:v.i.id},data:{allocatedMinutes:v.minutes!,manualOverride:true}});}
      }else if(operation==='add'){
        const game=ctx.candidates.find(g=>g.id===f('game')),minutes=parseHours(f('hours'));
        if(!game||plan.items.some(i=>i.userGameId===game.id)||!minutes||plan.items.reduce((sum,i)=>sum+i.allocatedMinutes,0)+minutes>plan.capacityMinutes-plan.reserveMinutes)throw new Invalid('budget');
        await tx.roadmapItem.create({data:{roadmapId:plan.id,userGameId:game.id,goalId:game.goalId,allocatedMinutes:minutes,position:Math.max(-1,...plan.items.map(i=>i.position))+1,estimateSource:game.estimateSource,manualOverride:true}});
      }else throw new Invalid('invalid');
      await tx.roadmap.update({where:{id:plan.id},data:{version:{increment:1}}});
      return 'edited';
    },{isolationLevel:'Serializable'});
    try{revalidatePath('/app','layout');}catch(error){console.error('Roadmap revalidation failed',error);}
    return go(notice,notice==='settings_saved'||notice==='observation_saved');
  }catch(error){if(error instanceof Invalid)return go(error.message,error.message==='draft_changed'||error.message==='confirm');if((error as {code?:string})?.code==='P2034')return go('conflict');console.error('Roadmap mutation failed',error);return go('failed');}
}

export async function POST(request:Request) {
  return mutationResponse(request, await mutate(request));
}
