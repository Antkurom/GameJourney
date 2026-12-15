import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { isTrustedMutation } from '@/lib/request-origin';
import { mutationResponse } from '@/lib/mutation-feedback';
import { collectionName,customKey,validCollectionName,personalCollections,selectableKey } from '@/lib/collections';
import { revalidatePath } from 'next/cache';
import {rotationCapacity} from '@/lib/release-helpers';
import {localDate} from '@/lib/session-time';
class Invalid extends Error {}
export async function POST(request:Request){
 if(!isTrustedMutation(request))return new Response('Invalid origin',{status:403});
 const session=await auth.api.getSession({headers:request.headers});
 if(!session)return mutationResponse(request,new Response(null,{status:303,headers:{Location:'/login'}}));
 const userId=session.user.id;
 const form=await request.formData().catch(()=>null);
 if(!form)return new Response('Invalid form',{status:400});
 const f=(k:string)=>{const v=form.get(k);return typeof v==='string'?v.trim():'';};
 const op=f('operation'),key=f('collection'),game=f('game');
 const detail=(op==='membership'||(['classify','organize'].includes(op)&&f('returnTo')==='detail'))&&/^[\w-]{1,100}$/.test(game);
 let destination=detail?`/app/library/${game}`:'/app/library';
 const filter=f('filter');
 if(!detail&&filter&&filter.length<=100)destination+=`?collection=${encodeURIComponent(filter)}`;
 let notice='collection_invalid';
 try{
  notice=await prisma.$transaction(async tx=>{
   if(op==='create_collection'||op==='rename_collection'){
    const name=collectionName(f('name'));
    if(!validCollectionName(name))throw new Invalid('collection_invalid');
    const nextKey=customKey(name);
    if(op==='create_collection'){
     if(await tx.libraryCollection.count({where:{userId,key:{startsWith:'custom:'}}})>=50)throw new Invalid('collection_limit');
     await tx.libraryCollection.create({data:{userId,key:nextKey,name}});return 'collection_saved';
    }
    if(!key.startsWith('custom:'))throw new Invalid('collection_invalid');
    const result=await tx.libraryCollection.updateMany({where:{userId,key},data:{name,key:nextKey}});
    if(result.count!==1)throw new Invalid('collection_invalid');
    destination=`/app/library?collection=${encodeURIComponent(nextKey)}`;return 'collection_updated';
   }
   if(op==='delete_collection'){
    if(!key.startsWith('custom:')||f('confirm')!=='yes')throw new Invalid('collection_invalid');
    const result=await tx.libraryCollection.deleteMany({where:{userId,key}});
    if(result.count!==1)throw new Invalid('collection_invalid');
    destination='/app/library?collection=all';return 'collection_deleted';
   }
   if(op==='organize'){
    const ids=[...new Set(form.getAll('games').map(String))],keys=[...new Set(form.getAll('collectionKeys').map(String))],commitment=f('commitment');
    if(!ids.length||ids.length>100||ids.some(id=>! /^[\w-]{1,100}$/.test(id))||keys.length>54||keys.some(k=>!selectableKey(k))||!['none','queue','active'].includes(commitment)||(!keys.length&&commitment==='none')||(detail&&(ids.length!==1||ids[0]!==game)))throw new Invalid('collection_invalid');
    const items=await tx.userGame.findMany({where:{userId,id:{in:ids}},include:{goals:{where:{status:'OPEN'},take:1},rotationSlot:true,queueEntry:true}});
    if(items.length!==ids.length)throw new Invalid('collection_invalid');
    if(commitment!=='none'&&items.some(g=>g.activityState==='RETIRED'))throw new Invalid('collection_invalid');
    for(const c of personalCollections.filter(c=>keys.includes(c.key)))await tx.libraryCollection.upsert({where:{userId_key:{userId,key:c.key}},create:{userId,key:c.key,name:c.name},update:{}});
    const cols=await tx.libraryCollection.findMany({where:{userId,key:{in:keys}},select:{id:true}});
    if(cols.length!==keys.length)throw new Invalid('collection_invalid');
    if(cols.length)await tx.libraryCollectionMember.createMany({data:ids.flatMap(userGameId=>cols.map(c=>({userId,userGameId,collectionId:c.id}))),skipDuplicates:true});
    if(commitment==='queue'){
     const next=ids.filter(id=>items.some(g=>g.id===id&&!g.rotationSlot&&!g.queueEntry));
     const max=await tx.queueEntry.aggregate({where:{userId},_max:{position:true}});
     if(next.length)await tx.queueEntry.createMany({data:next.map((userGameId,i)=>({userId,userGameId,position:(max._max.position??-1)+1+i,reason:'Manual priority'}))});
    }
    if(commitment==='active'){
     const prefs=await tx.userSettings.findUnique({where:{userId}}),slots=await tx.rotationSlot.findMany({where:{userId}}),newItems=ids.flatMap(id=>items.filter(g=>g.id===id&&!g.rotationSlot));
     const current=prefs?.rotationLimit??4,limit=rotationCapacity(current,slots.length,newItems.length,f('newLimit'));
     if(limit===null)throw new Invalid('rotation_capacity');
     if(await tx.gamingSession.findFirst({where:{userId,userGameId:{in:newItems.map(g=>g.id)},state:{in:['RUNNING','PAUSED','FINISH_PENDING']}}}))throw new Invalid('finish_session');
     if(limit!==current)await tx.userSettings.upsert({where:{userId},create:{userId,rotationLimit:limit},update:{rotationLimit:limit}});
     const used=new Set(slots.map(s=>s.position)),now=new Date(),date=localDate(now,prefs?.timezone??'Europe/Riga');
     for(const g of newItems){
      const choice=f(`goal:${g.id}`),custom=f(`custom:${g.id}`),existing=g.goals[0];
      let goalId=existing?.id;
      if(choice==='KEEP'){if(!existing)throw new Invalid('goal_required');}
      else{
       const type=(['EXPERIENCE','MAIN_STORY','STORY_AND_EXTRAS','FULL_COMPLETION','ALL_ACHIEVEMENTS','CUSTOM'] as const).find(t=>t===choice);
       if(!type||(type==='CUSTOM'&&(!custom||custom.length>150)))throw new Invalid('goal_required');
       const customLabel=type==='CUSTOM'?custom:null;
       if(existing?.type!==type||existing.customLabel!==customLabel){
        if(existing)await tx.gameGoal.update({where:{id:existing.id},data:{status:'SUPERSEDED',supersededAt:now}});
        const goal=await tx.gameGoal.create({data:{userGameId:g.id,type,customLabel}});goalId=goal.id;
       }
      }
      await tx.gameAttempt.updateMany({where:{userGameId:g.id,state:{in:['ACTIVE','PAUSED']}},data:{goalId}});
      let position=0;while(used.has(position))position++;used.add(position);
      await tx.queueEntry.deleteMany({where:{userId,userGameId:g.id}});
      await tx.rotationSlot.create({data:{userId,userGameId:g.id,position}});
      await tx.userGame.update({where:{id:g.id},data:{activityState:'ACTIVE'}});
      const paused=await tx.gameAttempt.findFirst({where:{userGameId:g.id,state:'PAUSED'},orderBy:{ordinal:'desc'}});
      if(paused)await tx.gameAttempt.update({where:{id:paused.id},data:{state:'ACTIVE'}});
      if(g.activityState==='PAUSED')await tx.gameEvent.create({data:{userGameId:g.id,eventType:'RETURNED',attemptId:paused?.id,occurredAt:now,localDate:date}});
     }
    }
    return 'organized';
   }
   if(op==='membership'){
    if(!detail||!await tx.userGame.findFirst({where:{id:game,userId},select:{id:true}}))throw new Invalid('collection_invalid');
    const keys=[...new Set(form.getAll('membership').map(String))];
    if(keys.length>54||keys.some(k=>!selectableKey(k)))throw new Invalid('collection_invalid');
    // Only update membership in collections actually displayed by this form, preserving concurrently created ones.
    const visible=[...new Set(form.getAll('visible').map(String))];
    if(visible.length>54||visible.some(k=>!selectableKey(k))||keys.some(k=>!visible.includes(k)))throw new Invalid('collection_invalid');
    for(const c of personalCollections.filter(c=>keys.includes(c.key)))await tx.libraryCollection.upsert({where:{userId_key:{userId,key:c.key}},create:{userId,...c},update:{}});
    const collections=await tx.libraryCollection.findMany({where:{userId,key:{in:visible}},select:{id:true,key:true}});
    if(keys.some(k=>!collections.some(c=>c.key===k)))throw new Invalid('collection_invalid');
    await tx.libraryCollectionMember.deleteMany({where:{userId,userGameId:game,collectionId:{in:collections.filter(c=>!keys.includes(c.key)).map(c=>c.id)}}});
    const selected=collections.filter(c=>keys.includes(c.key));
    if(selected.length)await tx.libraryCollectionMember.createMany({data:selected.map(c=>({userId,userGameId:game,collectionId:c.id})),skipDuplicates:true});
    return 'membership_saved';
   }
   if(op==='classify'){
    const ids=[...new Set(form.getAll('games').map(String))];
    if(f('returnTo')==='detail'&&(!detail||ids.length!==1||ids[0]!==game))throw new Invalid('collection_invalid');
    if(!['completed','full','paused','retired'].includes(key)||f('confirm')!=='yes'||!ids.length||ids.length>500||ids.some(id=>! /^[\w-]{1,100}$/.test(id)))throw new Invalid('collection_invalid');
    const items=await tx.userGame.findMany({where:{userId,id:{in:ids}},include:{goals:{where:{status:{in:['OPEN','REACHED']}}}}});if(items.length!==ids.length)throw new Invalid('collection_invalid');
    if(await tx.gamingSession.findFirst({where:{userId,userGameId:{in:ids},state:{in:['RUNNING','PAUSED','FINISH_PENDING']}}}))throw new Invalid('finish_session');
    const prefs=await tx.userSettings.findUnique({where:{userId}}),now=new Date(),tz=prefs?.timezone??'Europe/Riga',today=localDate(now,tz);
    if(key==='paused'||key==='retired'){
     for(const g of items){const state=key==='paused'?'PAUSED':'RETIRED';if(g.activityState===state)continue;await tx.rotationSlot.deleteMany({where:{userId,userGameId:g.id}});if(key==='retired')await tx.queueEntry.deleteMany({where:{userId,userGameId:g.id}});await tx.gameAttempt.updateMany({where:{userGameId:g.id,state:{in:['ACTIVE','PAUSED']}},data:key==='paused'?{state:'PAUSED'}:{state:'ABANDONED',endedAt:now}});await tx.userGame.update({where:{id:g.id},data:{activityState:state}});await tx.gameEvent.create({data:{userGameId:g.id,eventType:key==='paused'?'PAUSED':'RETIRED',occurredAt:now,localDate:today}});}
     return 'classification_saved';
    }
    const type=(['EXPERIENCE','MAIN_STORY','STORY_AND_EXTRAS','FULL_COMPLETION','ALL_ACHIEVEMENTS','CUSTOM'] as const).find(t=>t===f('goalType'));const kind=f('completionKind'),customLabel=f('customLabel');
    if(!type||(key==='full'&&type!=='FULL_COMPLETION')||!['historical','today','date'].includes(kind)||customLabel.length>120||(type==='CUSTOM'&&!customLabel))throw new Invalid('collection_invalid');
    let occurredAt=now,day=today;
    if(kind==='date'){const raw=f('completionDate');day=new Date(`${raw}T00:00:00Z`);if(!/^\d{4}-\d{2}-\d{2}$/.test(raw)||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==raw||day>today)throw new Invalid('collection_invalid');occurredAt=new Date(day.getTime()+12*3600000);occurredAt=new Date(occurredAt.getTime()+day.getTime()-localDate(occurredAt,tz).getTime());if(occurredAt>now)occurredAt=now;}
    for(const g of items){
     if(g.goals.some(goal=>goal.status==='REACHED'&&goal.type===type&&(type!=='CUSTOM'||goal.customLabel===customLabel)))continue;
     const open=g.goals.find(goal=>goal.status==='OPEN'&&goal.type===type&&(type!=='CUSTOM'||goal.customLabel===customLabel));
     const data={status:'REACHED' as const,reachedAt:kind==='historical'?null:occurredAt};
     const goal=open?await tx.gameGoal.update({where:{id:open.id},data}):await tx.gameGoal.create({data:{userGameId:g.id,type,customLabel:type==='CUSTOM'?customLabel:null,...data}});
     if(kind!=='historical')await tx.gameEvent.create({data:{userGameId:g.id,goalId:goal.id,eventType:'GOAL_REACHED',occurredAt,localDate:day,shortLabel:goal.customLabel}});
     if(open){await tx.rotationSlot.deleteMany({where:{userId,userGameId:g.id}});await tx.queueEntry.deleteMany({where:{userId,userGameId:g.id}});await tx.gameAttempt.updateMany({where:{userGameId:g.id,state:{in:['ACTIVE','PAUSED']}},data:{state:'PAUSED'}});if(g.activityState==='ACTIVE'||g.activityState==='PAUSED')await tx.userGame.update({where:{id:g.id},data:{activityState:'INACTIVE'}});}
     if(g.activityState==='UNPLAYED')await tx.userGame.update({where:{id:g.id},data:{activityState:'INACTIVE'}});
    }
    return 'classification_saved';
   }
   if(op==='bulk_add'||op==='bulk_remove'){
    if(!selectableKey(key))throw new Invalid('collection_invalid');
    const ids=[...new Set(form.getAll('games').map(String))];
    if(!ids.length||ids.length>500||ids.some(id=>! /^[\w-]{1,100}$/.test(id)))throw new Invalid('collection_invalid');
    const owned=await tx.userGame.count({where:{userId,id:{in:ids}}});if(owned!==ids.length)throw new Invalid('collection_invalid');
    const builtin=personalCollections.find(c=>c.key===key);
    const col=builtin&&op==='bulk_add'?await tx.libraryCollection.upsert({where:{userId_key:{userId,key}},create:{userId,key,name:builtin.name},update:{}}):await tx.libraryCollection.findUnique({where:{userId_key:{userId,key}}});
    if(!col){if(builtin&&op==='bulk_remove')return 'membership_saved';throw new Invalid('collection_invalid');}
    if(op==='bulk_add')await tx.libraryCollectionMember.createMany({data:ids.map(userGameId=>({userId,userGameId,collectionId:col.id})),skipDuplicates:true});
    else await tx.libraryCollectionMember.deleteMany({where:{userId,collectionId:col.id,userGameId:{in:ids}}});
    return 'membership_saved';
   }
   throw new Invalid('collection_invalid');
  },{isolationLevel:'Serializable'});
  try{revalidatePath('/app','layout');}catch(error){console.error('Collection revalidation failed',error);}
 }catch(error){const code=(error as {code?:string})?.code;notice=error instanceof Invalid?error.message:code==='P2002'?'collection_exists':code==='P2034'?'conflict':'failed';if(notice==='failed')console.error('Collection update failed',error);}
 const url=new URL(destination,'https://workspace.invalid');url.searchParams.set('notice',notice);
 return mutationResponse(request,new Response(null,{status:303,headers:{Location:url.pathname+url.search,'Cache-Control':'no-store'}}));
}
