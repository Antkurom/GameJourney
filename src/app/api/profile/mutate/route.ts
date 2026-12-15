import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { isTrustedMutation } from '@/lib/request-origin';
import { mutationResponse } from '@/lib/mutation-feedback';
import { validInterests,validStrategy,eligible } from '@/lib/recommendations';
import { profileGames,storeGenres } from '@/lib/profile';
import {personalCollections,selectableKey} from '@/lib/collections';
import { revalidatePath } from 'next/cache';
class Invalid extends Error {}
export async function POST(request:Request){
 if(!isTrustedMutation(request))return new Response('Invalid origin',{status:403});
 const session=await auth.api.getSession({headers:request.headers});
 const respond=(destination:string)=>mutationResponse(request,new Response(null,{status:303,headers:{Location:destination,'Cache-Control':'no-store'}}));
 if(!session)return respond('/login');
 const userId=session.user.id;
 const form=await request.formData().catch(()=>null);if(!form)return new Response('Invalid form',{status:400});
 const f=(key:string)=>String(form.get(key)??'');const op=f('operation');
 let step='preferences',notice='profile_invalid';
 try{
  if(op==='preferences'){
   const raw=form.getAll('interests').map(String);const interests=validInterests(raw);const strategy=f('strategy');
   if(raw.length>40||interests.length!==new Set(raw).size||!validStrategy(strategy))throw new Invalid('profile_invalid');
   await prisma.gamingProfile.upsert({where:{userId},create:{userId,interests,strategy},update:{interests,strategy}});notice='profile_saved';
   step=f('next')==='history'?'history':'preferences';
  }else if(op==='practice'){
   step='organize';const ids=[...new Set(form.getAll('games').map(String))];
   if(ids.length>5||ids.some(id=>! /^[\w-]{1,100}$/.test(id)))throw new Invalid('profile_invalid');
   await prisma.$transaction(async tx=>{
    if(await tx.userGame.count({where:{userId,id:{in:ids}}})!==ids.length)throw new Invalid('profile_invalid');
    for(const id of ids){const key=f(`category:${id}`);if(!key)continue;if(!selectableKey(key))throw new Invalid('profile_invalid');
     const builtin=personalCollections.find(c=>c.key===key);
     const col=builtin?await tx.libraryCollection.upsert({where:{userId_key:{userId,key}},create:{userId,key,name:builtin.name},update:{}}):await tx.libraryCollection.findUnique({where:{userId_key:{userId,key}}});
     if(!col)throw new Invalid('profile_invalid');
     await tx.libraryCollectionMember.createMany({data:[{userId,userGameId:id,collectionId:col.id}],skipDuplicates:true});
    }
   },{isolationLevel:'Serializable'});notice='practice_saved';step='preferences';
  }else if(op==='favorites'){
   step='history';const ids=[...new Set(form.getAll('favorites').map(String))];
   if(ids.length>100||ids.some(id=>! /^[\w-]{1,100}$/.test(id)))throw new Invalid('profile_invalid');
   await prisma.$transaction(async tx=>{
    if(await tx.userGame.count({where:{userId,id:{in:ids}}})!==ids.length)throw new Invalid('profile_invalid');
    if(ids.length){const collection=await tx.libraryCollection.upsert({where:{userId_key:{userId,key:'favorites'}},create:{userId,key:'favorites',name:'Favorites'},update:{}});await tx.libraryCollectionMember.createMany({data:ids.map(userGameId=>({userId,userGameId,collectionId:collection.id})),skipDuplicates:true});}
   },{isolationLevel:'Serializable'});notice='favorites_saved';step='recommend';
  }else if(op==='genres'){
   step='recommend';const now=new Date(),cutoff=new Date(now.getTime()-60000);
   // Claim a bounded metadata request before calling the external store.
   await prisma.$transaction(async tx=>{
    await tx.gamingProfile.upsert({where:{userId},create:{userId},update:{}});
    const claimed=await tx.gamingProfile.updateMany({where:{userId,OR:[{metadataRequestedAt:null},{metadataRequestedAt:{lt:cutoff}}]},data:{metadataRequestedAt:now}});
    if(claimed.count!==1)throw new Invalid('profile_cooldown');
   },{isolationLevel:'Serializable'});
   const all=await profileGames(userId);const expired=now.getTime()-86400000;
   const games=all.filter(g=>g.steamAppId!==null&&(!g.genresCheckedAt||g.genresCheckedAt.getTime()<expired)&&(g.collections.includes('favorites')||eligible(g))).sort((a,b)=>Number(b.collections.includes('favorites'))-Number(a.collections.includes('favorites'))||Number(b.collections.includes('want'))-Number(a.collections.includes('want'))||Number(!b.genresCheckedAt)-Number(!a.genresCheckedAt)).slice(0,6);
   const results=await Promise.allSettled(games.map(async g=>{const appid=g.steamAppId!;try{const genres=await storeGenres(appid);await prisma.game.update({where:{steamAppId:appid},data:{storeGenres:genres,genresCheckedAt:now}});return true;}catch{await prisma.game.update({where:{steamAppId:appid},data:{genresCheckedAt:now}});return false;}}));
   notice=results.some(r=>r.status==='fulfilled'&&r.value)?'genres_saved':games.length?'genres_unavailable':'genres_current';
  }else if(op==='queue'){
   step='recommend';const ids=[...new Set(form.getAll('games').map(String))];
   if(!ids.length||ids.length>10||ids.some(id=>! /^[\w-]{1,100}$/.test(id)))throw new Invalid('profile_invalid');
   await prisma.$transaction(async tx=>{
    const owned=await tx.userGame.findMany({where:{userId,id:{in:ids},activityState:{notIn:['ACTIVE','RETIRED']},rotationSlot:null,queueEntry:null,collectionMemberships:{none:{collection:{key:'avoid'}}},OR:[{goals:{some:{status:'OPEN'}}},{storyState:{not:'FINISHED'},goals:{none:{status:'REACHED'}}}]},select:{id:true}});
    if(owned.length!==ids.length)throw new Invalid('profile_conflict');
    const last=await tx.queueEntry.aggregate({where:{userId},_max:{position:true}});
    await tx.queueEntry.createMany({data:ids.map((userGameId,i)=>({userId,userGameId,position:(last._max.position??-1)+1+i,reason:'Selected from getting started'}))});
   },{isolationLevel:'Serializable'});notice='starter_queued';step='tour';
  }else if(op==='finish'||op==='skip'){
   step='recommend';const finishedAt=new Date();await prisma.gamingProfile.upsert({where:{userId},create:{userId,finishedAt},update:{finishedAt}});notice='guide_finished';
  }else throw new Invalid('profile_invalid');
  try{revalidatePath('/app','layout');}catch(error){console.error('Profile revalidation failed',error);}
 }catch(error){notice=error instanceof Invalid?error.message:(error as {code?:string})?.code==='P2034'||(error as {code?:string})?.code==='P2002'?'profile_conflict':'profile_failed';if(notice==='profile_failed')console.error('Profile update failed',error);}
 return respond(notice==='guide_finished'?'/app?notice=guide_finished':`/app/guide?${new URLSearchParams({step,notice})}`);
}
