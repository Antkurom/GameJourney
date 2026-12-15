import prisma from '@/lib/prisma';
import {requireUser} from '@/lib/workspace';
import {fetchBenchmarks,igdbConfigured} from '@/lib/igdb';
export async function refreshCompletionEstimates(form:FormData){
 const user=await requireUser(),id=String(form.get('id')??'');
 if(!/^[\w-]{1,100}$/.test(id))return '/app/library?notice=invalid';
 const result=(notice:string)=>`/app/library/${id}?notice=${notice}`;
 if(!igdbConfigured())return result('estimate_config');
 const item=await prisma.userGame.findFirst({where:{userId:user.id,id},include:{game:{include:{estimates:{where:{source:'IGDB'}}}}}});
 if(!item||!item.game.steamAppId)return result('estimate_missing');
 const now=new Date(),fresh=item.game.estimates.some(e=>now.getTime()-e.fetchedAt.getTime()<30*86400000);
 if(fresh)return result('estimate_current');
 try{
  const claimed=await prisma.$transaction(async tx=>{
   await tx.gamingProfile.upsert({where:{userId:user.id},create:{userId:user.id},update:{}});
   return tx.gamingProfile.updateMany({where:{userId:user.id,OR:[{metadataRequestedAt:null},{metadataRequestedAt:{lt:new Date(now.getTime()-60000)}}]},data:{metadataRequestedAt:now}});
  },{isolationLevel:'Serializable'});
  if(claimed.count!==1)return result('estimate_cooldown');
  const found=await fetchBenchmarks(item.game.steamAppId,item.game.igdbId);
  if(!found)return result('estimate_missing');
  await prisma.$transaction(async tx=>{
   await tx.game.update({where:{id:item.gameId},data:{igdbId:found.id}});
   for(const row of found.rows)await tx.metadataEstimate.upsert({where:{gameId_source_goalMapping:{gameId:item.gameId,source:'IGDB',goalMapping:row.goalMapping}},create:{gameId:item.gameId,source:'IGDB',...row,fetchedAt:now},update:{...row,fetchedAt:now}});
  });
  return result(found.rows.length?'estimate_saved':'estimate_missing');
 }catch{return result('estimate_failed');}
}
