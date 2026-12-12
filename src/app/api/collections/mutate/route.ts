import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { isTrustedMutation } from '@/lib/request-origin';
import { mutationResponse } from '@/lib/mutation-feedback';
import { collectionName,customKey,validCollectionName,personalCollections,selectableKey } from '@/lib/collections';
import { revalidatePath } from 'next/cache';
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
 const detail=op==='membership'&&/^[\w-]{1,100}$/.test(game);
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
   if(op==='membership'){
    if(!detail||!await tx.userGame.findFirst({where:{id:game,userId},select:{id:true}}))throw new Invalid('collection_invalid');
    const keys=[...new Set(form.getAll('membership').map(String))];
    if(keys.length>53||keys.some(k=>!selectableKey(k)))throw new Invalid('collection_invalid');
    // Only update membership in collections actually displayed by this form, preserving concurrently created ones.
    const visible=[...new Set(form.getAll('visible').map(String))];
    if(visible.length>53||visible.some(k=>!selectableKey(k))||keys.some(k=>!visible.includes(k)))throw new Invalid('collection_invalid');
    for(const c of personalCollections.filter(c=>keys.includes(c.key)))await tx.libraryCollection.upsert({where:{userId_key:{userId,key:c.key}},create:{userId,...c},update:{}});
    const collections=await tx.libraryCollection.findMany({where:{userId,key:{in:visible}},select:{id:true,key:true}});
    if(keys.some(k=>!collections.some(c=>c.key===k)))throw new Invalid('collection_invalid');
    await tx.libraryCollectionMember.deleteMany({where:{userId,userGameId:game,collectionId:{in:collections.filter(c=>!keys.includes(c.key)).map(c=>c.id)}}});
    const selected=collections.filter(c=>keys.includes(c.key));
    if(selected.length)await tx.libraryCollectionMember.createMany({data:selected.map(c=>({userId,userGameId:game,collectionId:c.id})),skipDuplicates:true});
    return 'membership_saved';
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
