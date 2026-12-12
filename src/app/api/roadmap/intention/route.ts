import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { isTrustedMutation } from '@/lib/request-origin';
import { mutationResponse } from '@/lib/mutation-feedback';
import { monthFrom } from '@/lib/roadmap-math';
import { currentMonth } from '@/lib/workspace';
import { parseRules } from '@/lib/intention-rules';
import { personalCollections } from '@/lib/collections';
import { revalidatePath } from 'next/cache';
class Invalid extends Error {}
export async function POST(request:Request){
 if(!isTrustedMutation(request))return new Response('Invalid origin',{status:403});
 const session=await auth.api.getSession({headers:request.headers});
 if(!session)return mutationResponse(request,new Response(null,{status:303,headers:{Location:'/login'}}));
 const userId=session.user.id,form=await request.formData().catch(()=>null);
 const f=(k:string)=>{const v=form?.get(k);return typeof v==='string'?v.trim():'';};
 const month=monthFrom(f('month'));if(!month)return new Response('Invalid month',{status:400});
 const go=(notice:string)=>mutationResponse(request,new Response(null,{status:303,headers:{Location:`/app/roadmap?month=${month.toISOString().slice(0,7)}&notice=${notice}`,'Cache-Control':'no-store'}}));
 try{
 const notice=await prisma.$transaction(async tx=>{
  const prefs=await tx.userSettings.findUnique({where:{userId}}),current=currentMonth(prefs?.timezone??'Europe/Riga');
  if(month>new Date(Date.UTC(current.getUTCFullYear(),current.getUTCMonth()+12,1)))throw new Invalid('invalid');
  const op=f('operation'),note=f('note');if(note.length>240)throw new Invalid('invalid');
  if(op==='save_rules'){
   let raw:unknown;try{raw=JSON.parse(f('rules'));}catch{throw new Invalid('invalid');}const rules=parseRules(raw);if(!rules)throw new Invalid('invalid');
   const custom=await tx.libraryCollection.findMany({where:{userId},select:{key:true}});const keys=new Set(['all','uncategorized','playing','paused','unplayed',...personalCollections.map(c=>c.key),...custom.map(c=>c.key)]);if(rules.some(r=>!keys.has(r.collection)||r.collection==='avoid'))throw new Invalid('invalid');
   await tx.gamingProfile.upsert({where:{userId},create:{userId,monthlyRules:rules},update:{monthlyRules:rules}});return 'rules_saved';
  }
  if(op==='import_advanced'){
   const plan=await tx.roadmap.findUnique({where:{userId_monthStart:{userId,monthStart:month}},include:{items:{where:{userGame:{userId}},select:{userGameId:true}}}});
   if(plan?.items.length)await tx.monthlyIntention.createMany({data:plan.items.map(i=>({userId,monthStart:month,userGameId:i.userGameId})),skipDuplicates:true});return 'intention_saved';
  }
  const ids=[...new Set((form?.getAll('games')??[]).map(String).concat(f('game')?[f('game')]:[]))];
  if(!ids.length||ids.length>80||ids.some(id=>! /^[\w-]{1,100}$/.test(id)))throw new Invalid('invalid');
  if(await tx.userGame.count({where:{userId,id:{in:ids}}})!==ids.length)throw new Invalid('invalid');
  if(op==='add_intention'){await tx.monthlyIntention.createMany({data:ids.map(userGameId=>({userId,monthStart:month,userGameId,note})),skipDuplicates:true});return 'intention_saved';}
  if(ids.length!==1)throw new Invalid('invalid');
  const where={userId,monthStart:month,userGameId:ids[0]};
  if(op==='remove_intention'){await tx.monthlyIntention.deleteMany({where});return 'intention_removed';}
  if(op==='edit_intention'){await tx.monthlyIntention.updateMany({where,data:{note}});return 'intention_saved';}
  throw new Invalid('invalid');
 },{isolationLevel:'Serializable'});
 revalidatePath('/app','layout');return go(notice);
 }catch(error){return go(error instanceof Invalid?error.message:(error as {code?:string})?.code==='P2034'?'conflict':'failed');}
}
