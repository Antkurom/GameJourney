import prisma from '@/lib/prisma';
import type { Candidate } from '@/lib/recommendations';
export async function profileGames(userId:string){
 const rows=await prisma.userGame.findMany({where:{userId},select:{id:true,activityState:true,storyState:true,lastLocalPlayAt:true,game:{select:{title:true,steamAppId:true,coverUrl:true,storeGenres:true,genresCheckedAt:true}},snapshots:{orderBy:{fetchedAt:'desc'},take:1,select:{totalMinutes:true}},goals:{where:{status:{in:['OPEN','REACHED']}},select:{status:true}},rotationSlot:{select:{userGameId:true}},queueEntry:{select:{userGameId:true}},collectionMemberships:{select:{collection:{select:{key:true,name:true}}}}},orderBy:{game:{title:'asc'}}});
 return rows.map(g=>({id:g.id,title:g.game.title,state:g.activityState,storyFinished:g.storyState==='FINISHED',reached:g.goals.some(x=>x.status==='REACHED'),open:g.goals.some(x=>x.status==='OPEN'),queued:!!g.queueEntry,active:!!g.rotationSlot,tags:[...g.game.storeGenres,...g.collectionMemberships.filter(m=>m.collection.key.startsWith('custom:')).map(m=>m.collection.name)],collections:g.collectionMemberships.map(m=>m.collection.key),played:!!g.lastLocalPlayAt||(g.snapshots[0]?.totalMinutes??0)>0||g.storyState==='IN_PROGRESS'||g.storyState==='FINISHED'||g.activityState==='PAUSED',knownUnplayed:!!g.snapshots[0]&&g.snapshots[0].totalMinutes===0&&!g.lastLocalPlayAt&&g.activityState==='UNPLAYED',steamAppId:g.game.steamAppId,coverUrl:g.game.coverUrl,genresCheckedAt:g.game.genresCheckedAt} satisfies Candidate & {steamAppId:number|null;coverUrl:string|null;genresCheckedAt:Date|null}));
}
// Optional enrichment of a few titles, never a request per title during library import.
export async function storeGenres(appid:number):Promise<string[]>{
 const url=new URL('https://store.steampowered.com/api/appdetails');
 url.search=new URLSearchParams({appids:String(appid),l:'english',filters:'genres'}).toString();
 const res=await fetch(url,{next:{revalidate:86400},signal:AbortSignal.timeout(6000),redirect:'error'});
 if(!res.ok)throw new Error('Store unavailable');
 const value=(await res.json())?.[String(appid)];
 if(!value?.success||!Array.isArray(value.data?.genres))throw new Error('No genre metadata');
 return [...new Set<string>(value.data.genres.flatMap((x:{description?:unknown})=>typeof x?.description==='string'&&x.description.trim()?[x.description.trim().slice(0,80)]:[]))].slice(0,30);
}
