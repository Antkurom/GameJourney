import { mutationResponse } from "@/lib/mutation-feedback";
import { isTrustedMutation } from '@/lib/request-origin';
import { revalidatePath } from "next/cache";
import { auth } from '@/lib/auth';
import { syncSteam, addManualGame, addSharedSteamGame, saveGameDetails, setGoal, completeGoal, undoCompletion, refreshGameArtwork, removeAddedGame } from '@/app/app/library/actions';

import { refreshCompletionEstimates } from '@/app/app/library/estimate-actions';

const actions = { refreshCompletionEstimates, syncSteam, addManualGame, addSharedSteamGame, saveGameDetails, setGoal, completeGoal, undoCompletion, refreshGameArtwork, removeAddedGame };
const go = (path: string) => new Response(null, {status:303, headers:{Location:path,'Cache-Control':'no-store'}});
async function mutate(request: Request) {
  // Native same-origin POST; never trust a form-supplied user id or redirect URL.
  if (!isTrustedMutation(request)) return new Response('Invalid origin',{status:403});
  if (!await auth.api.getSession({headers:request.headers})) return go('/login');
  const form = await request.formData().catch(()=>null);
  if (!form) return new Response('Invalid form',{status:400});
  const op = String(form.get('operation')??'');
  if (!Object.hasOwn(actions,op)) return new Response('Unknown operation',{status:400});
  const guideImport=op==='syncSteam'&&form.get('returnTo')==='guide';
  const importDestination=(path:string)=>{if(!guideImport||!path.startsWith('/app/settings?steam='))return path;const code=new URL(path,'https://workspace.invalid').searchParams.get('steam')??'failed';return `/app/guide?step=${['success','family_partial'].includes(code)?'organize':'import'}&steam=${encodeURIComponent(code)}`;};
  let destination: string;
  try { destination = await actions[op as keyof typeof actions](form); }
  catch { return go(importDestination(op==='syncSteam'?'/app/settings?steam=failed':'/app/library?notice=failed'));  }
  // Revalidate the workspace on the server after a mutation. Native document
  // navigation also avoids a potentially stale client-side Router Cache.
  try { revalidatePath('/app', 'layout'); }
  catch (error) { console.error('Workspace revalidation failed', error); }
  return go(importDestination(destination));
}

export async function POST(request:Request) {
  return mutationResponse(request, await mutate(request));
}
