import type { Prisma } from '@/generated/prisma/client';
import prisma from '@/lib/prisma';
export const personalCollections=[{key:'favorites',name:'Favorites'},{key:'want',name:'Want to play'},{key:'avoid',name:'Don’t want to play'},{key:'online',name:'Online / ongoing games'}] as const;
export const systemCollections=[{key:'all',name:'All games'},{key:'uncategorized',name:'Uncategorized'},{key:'playing',name:'Playing'},{key:'paused',name:'Stopped / paused'},{key:'completed',name:'Completed'},{key:'full',name:'100% completed'},{key:'retired',name:'Abandoned / retired'},{key:'unplayed',name:'Unplayed'}] as const;
export function collectionName(raw:string){return raw.trim().replace(/\s+/g,' ');}
export function customKey(name:string){return `custom:${name.toLowerCase()}`;}
export function validCollectionName(name:string){const normalized=(value:string)=>value.toLowerCase().replaceAll('’',"'");return name.length>=1&&name.length<=80&&customKey(name).length<=100&&![...personalCollections,...systemCollections].some(c=>normalized(c.name)===normalized(name));}
export async function listCollections(userId:string){
 const rows=await prisma.libraryCollection.findMany({where:{userId},orderBy:{name:'asc'},include:{_count:{select:{members:true}}}});
 return [...personalCollections.map(c=>({key:c.key,name:c.name,count:rows.find(r=>r.key===c.key)?._count.members??0,custom:false})),...rows.filter(r=>r.key.startsWith('custom:')).map(r=>({key:r.key,name:r.name,count:r._count.members,custom:true}))];
}
export function collectionFilter(key:string):Prisma.UserGameWhereInput {
 switch(key){
  case 'playing':return {activityState:'ACTIVE'};
  case 'paused':return {activityState:'PAUSED'};
  case 'retired':return {activityState:'RETIRED'};
  case 'unplayed':return {activityState:'UNPLAYED',OR:[{game:{steamAppId:null}},{snapshots:{some:{}}}]};
  case 'completed':return {OR:[{storyState:'FINISHED'},{goals:{some:{status:'REACHED'}}}]};
  case 'full':return {goals:{some:{type:'FULL_COMPLETION',status:'REACHED'}}};
  case 'uncategorized':return {collectionMemberships:{none:{}},storyState:{not:'FINISHED'},goals:{none:{status:'REACHED'}},activityState:{notIn:['ACTIVE','PAUSED','RETIRED']}};
  case 'all':return {};
  default:return {collectionMemberships:{some:{collection:{key}}}};
 }
}
export function selectableKey(key:string){return personalCollections.some(c=>c.key===key)||(key.startsWith('custom:')&&key.length>7&&key.length<=100);}
