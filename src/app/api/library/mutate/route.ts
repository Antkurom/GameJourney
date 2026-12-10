import { revalidatePath } from "next/cache";
import { auth } from '@/lib/auth';
import { syncSteam, addManualGame, addSharedSteamGame, saveGameDetails, setGoal, completeGoal, undoCompletion, refreshGameArtwork, removeAddedGame } from '@/app/app/library/actions';

const actions = { syncSteam, addManualGame, addSharedSteamGame, saveGameDetails, setGoal, completeGoal, undoCompletion, refreshGameArtwork, removeAddedGame };
const go = (path: string) => new Response(null, {status:303, headers:{Location:path,'Cache-Control':'no-store'}});
export async function POST(request: Request) {
  // Native same-origin POST; never trust a form-supplied user id or redirect URL.
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  try {
    if (!origin || !host || new URL(origin).host !== host || new URL(origin).protocol !== new URL(request.url).protocol) return new Response('Invalid origin',{status:403});
  } catch { return new Response('Invalid origin',{status:403}); }
  if (!await auth.api.getSession({headers:request.headers})) return go('/login');
  const form = await request.formData().catch(()=>null);
  if (!form) return new Response('Invalid form',{status:400});
  const op = String(form.get('operation')??'');
  if (!Object.hasOwn(actions,op)) return new Response('Unknown operation',{status:400});
  let destination: string;
  try { destination = await actions[op as keyof typeof actions](form); }
  catch { return go(op==='syncSteam'?'/app/settings?steam=failed':'/app/library?notice=failed'); }
  // Revalidate the workspace on the server after a mutation. Native document
  // navigation also avoids a potentially stale client-side Router Cache.
  try { revalidatePath('/app', 'layout'); }
  catch (error) { console.error('Workspace revalidation failed', error); }
  return go(destination);
}
