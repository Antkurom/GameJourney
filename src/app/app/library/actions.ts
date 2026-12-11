import prisma from '@/lib/prisma';
import { requireUser } from '@/lib/workspace';
import { fetchSteamGames, parseSteamId, parseAppId, fetchStoreGame } from '@/lib/steam';

const str = (f: FormData, key: string) => String(f.get(key) ?? '').trim();
function settingsResult(code: string) { return '/app/settings?steam=' + code; }
export async function syncSteam(form: FormData) {
  const user = await requireUser();
  const steamId = parseSteamId(str(form, 'steamId'));
  if (!steamId) return settingsResult('invalid');
  if (!process.env.STEAM_WEB_API_KEY) return settingsResult('no_key');
  const now = new Date();
  const cutoff = new Date(now.getTime() - 300000);
  let claim: string;
  try {
    claim = await prisma.$transaction(async tx => {
      const existing = await tx.steamSource.findUnique({ where: { userId: user.id } });
      if (existing?.lastSuccessAt && existing.steamId64 !== steamId) return 'locked';
      if (existing?.lastAttemptAt && existing.lastAttemptAt > cutoff) return 'cooldown';
      if (existing?.syncStatus === 'RUNNING' && existing.lastAttemptAt && existing.lastAttemptAt > new Date(now.getTime() - 600000)) return 'cooldown';
      await tx.steamSource.upsert({ where: { userId: user.id }, create: { userId: user.id, steamId64: steamId, syncStatus: 'RUNNING', lastAttemptAt: now }, update: { steamId64: steamId, syncStatus: 'RUNNING', lastAttemptAt: now } });
      const run = await tx.syncRun.create({ data: { userId: user.id } });
      return run.id;
    }, { isolationLevel: 'Serializable' });
  } catch { return settingsResult('busy'); }
  if (claim === 'locked' || claim === 'cooldown') return settingsResult(claim);
  let outcome = 'success';
  try {
    const owned = await fetchSteamGames(steamId);
    const ownedIds = new Set(owned.map(g => g.appid));
    const merged = new Map(owned.map(g => [g.appid, g]));
    try {
      for (const g of await fetchSteamGames(steamId, true)) if (!ownedIds.has(g.appid)) merged.set(g.appid, g);
    } catch { outcome = 'family_partial'; }
    const games = [...merged.values()];
    const fetchedAt = new Date();
    await prisma.$transaction(async tx => {
      // Lock the claimed source before writing its snapshots; never change user-entered state on resync.
      const held = await tx.steamSource.updateMany({ where: { userId: user.id, steamId64: steamId, lastAttemptAt: now, syncStatus: 'RUNNING' }, data: { syncStatus: 'RUNNING' } });
      if (held.count !== 1) throw new Error('STALE');
      let imported = 0;
      for (const g of games) {
        const coverUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/library_600x900.jpg`;
        const game = await tx.game.upsert({ where: { steamAppId: g.appid }, create: { steamAppId: g.appid, title: g.name, coverUrl, metadataUpdatedAt: fetchedAt }, update: { title: g.name, metadataUpdatedAt: fetchedAt } });
        const existing = await tx.userGame.findUnique({ where: { userId_gameId: { userId: user.id, gameId: game.id } } });
        const item = await tx.userGame.upsert({ where: { userId_gameId: { userId: user.id, gameId: game.id } }, create: { userId: user.id, gameId: game.id, steamOwned: ownedIds.has(g.appid), activityState: g.total > 0 ? 'INACTIVE' : 'UNPLAYED', storyState: 'UNKNOWN' }, update: { steamOwned: ownedIds.has(g.appid), ...(existing?.activityState === 'UNPLAYED' && g.total > 0 ? { activityState: 'INACTIVE' as const } : {}) } });
        if (!existing) imported++;
        await tx.steamPlaytimeSnapshot.create({ data: { userGameId: item.id, steamId64: steamId, fetchedAt, totalMinutes: g.total, recentMinutes: g.recent, lastPlayedAt: g.lastPlayed } });
      }
      await tx.steamSource.update({ where: { userId: user.id }, data: { syncStatus: 'SUCCESS', lastSuccessAt: fetchedAt } });
      await tx.syncRun.update({ where: { id: claim }, data: { status: 'SUCCESS', importedCount: imported, updatedCount: games.length - imported, endedAt: new Date() } });
    }, { timeout: 120000 });
  } catch (e) {
    const code = e instanceof Error ? e.message : '';
    outcome = code === 'EMPTY_OR_PRIVATE' ? 'private' : code === 'RATE_LIMIT' ? 'rate' : 'failed';
    await prisma.$transaction([
      prisma.steamSource.updateMany({ where: { userId: user.id, lastAttemptAt: now, syncStatus: 'RUNNING' }, data: { syncStatus: 'FAILED' } }),
      prisma.syncRun.update({ where: { id: claim }, data: { status: 'FAILED', errorCode: outcome, endedAt: new Date() } }),
    ]).catch(() => undefined);
  }
  return settingsResult(outcome);
}
export async function addManualGame(form: FormData) {
  const user = await requireUser();
  const title = str(form, 'title');
  if (!title || title.length > 200) return ('/app/library?notice=invalid');
  const item = await prisma.userGame.create({ data: { user: { connect: { id: user.id } }, game: { create: { title, manualOwnerId: user.id } } } });
  return ('/app/library/' + item.id);
}
const goalTypes = ['EXPERIENCE','MAIN_STORY','STORY_AND_EXTRAS','FULL_COMPLETION','ALL_ACHIEVEMENTS','CUSTOM'] as const;
const storyStates = ['UNKNOWN','NOT_STARTED','IN_PROGRESS','FINISHED','NOT_APPLICABLE'] as const;
const validId = (id: string) => /^[\w-]{1,100}$/.test(id);
const detail = (id: string, notice: string) => '/app/library/' + id + '?notice=' + notice;
export async function saveGameDetails(form: FormData) {
  const user = await requireUser();
  const id = str(form, 'id');
  if (!validId(id)) return '/app/library';
  const story = storyStates.find(s => s === str(form, 'story'));
  const next = str(form, 'next').split(/\r?\n/).map(x => x.trim()).filter(Boolean).join('\n');
  const difficulty = str(form, 'difficulty');
  if (!story || next.length > 300 || difficulty.length > 100) return detail(id, 'invalid');
  const item = await prisma.userGame.updateMany({ where: { id, userId: user.id }, data: { nextObjective: next || null, difficulty: difficulty || null, storyState: story } });
  return detail(id, item.count ? 'saved' : 'failed');
}
export async function setGoal(form: FormData) {
  const user = await requireUser();
  const id = str(form, 'id');
  if (!validId(id)) return '/app/library';
  const goal = goalTypes.find(g => g === str(form, 'goal'));
  const custom = str(form, 'custom');
  if (!goal || custom.length > 150 || (goal === 'CUSTOM' && !custom)) return detail(id, 'invalid');
  try {
    await prisma.$transaction(async tx => {
      const item = await tx.userGame.findFirst({ where: { id, userId: user.id } });
      if (!item) throw new Error('NOT_FOUND');
      const current = await tx.gameGoal.findFirst({ where: { userGameId: id, status: 'OPEN' } });
      const customLabel = goal === 'CUSTOM' ? custom : null;
      if (current?.type === goal && current.customLabel === customLabel) return;
      if (current) await tx.gameGoal.update({ where: { id: current.id }, data: { status: 'SUPERSEDED', supersededAt: new Date() } });
      const nextGoal = await tx.gameGoal.create({ data: { userGameId: id, type: goal, customLabel } });
      await tx.gameAttempt.updateMany({where:{userGameId:id,state:{in:['ACTIVE','PAUSED']}},data:{goalId:nextGoal.id}});
    }, { isolationLevel: 'Serializable' });
    return detail(id, 'goal_saved');
  } catch { return detail(id, 'failed'); }
}
function localDate(now: Date, timezone: string) {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat('en-CA', {timeZone: timezone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(now); }
  catch { parts = new Intl.DateTimeFormat('en-CA', {timeZone:'UTC', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(now); }
  const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return new Date(Date.UTC(part('year'), part('month')-1, part('day')));
}
export async function completeGoal(form: FormData) {
  const user = await requireUser();
  const id = str(form, 'id'); const goalId = str(form, 'goalId');
  if (!validId(id) || !validId(goalId)) return '/app/library';
  if (str(form, 'confirm') !== 'yes') return detail(id, 'confirm_complete');
  const historical = str(form, 'completionKind') === 'historical';
  try {
    const result = await prisma.$transaction(async tx => {
      const item = await tx.userGame.findFirst({ where: { id, userId: user.id } });
      if (!item) return 'failed';
      const goal = await tx.gameGoal.findFirst({where:{id:goalId,userGameId:id,status:'OPEN'}});
      if (!goal) return 'stale_goal';
      if (await tx.gamingSession.findFirst({where:{userId:user.id,userGameId:id,state:{in:['RUNNING','PAUSED','FINISH_PENDING']}}})) return 'finish_session';
      const prefs = await tx.userSettings.findUnique({where:{userId:user.id}});
      const now = new Date();
      await tx.gameGoal.update({where:{id:goal.id},data:{status:'REACHED',reachedAt:historical ? null : now}});
      const attempt = await tx.gameAttempt.findFirst({where:{userGameId:id,state:{in:['ACTIVE','PAUSED']}},orderBy:{ordinal:'desc'}});
      if (!historical) await tx.gameEvent.create({data:{userGameId:id,goalId:goal.id,attemptId:attempt?.id,eventType:'GOAL_REACHED',occurredAt:now,localDate:localDate(now,prefs?.timezone??'Europe/Riga'),shortLabel:goal.customLabel}});
      await tx.gameAttempt.updateMany({where:{userGameId:id,state:{in:['ACTIVE','PAUSED']}},data:historical?{state:'PAUSED'}:{state:'COMPLETED',endedAt:now}});
      await tx.rotationSlot.deleteMany({where:{userId:user.id,userGameId:id}});
      await tx.queueEntry.deleteMany({where:{userId:user.id,userGameId:id}});
      await tx.userGame.update({where:{id},data:{activityState:'INACTIVE'}});
      return historical ? 'historical_completed' : 'completed';
    }, {isolationLevel:'Serializable'});
    return detail(id,result);
  } catch { return detail(id,'failed'); }
}
export async function undoCompletion(form: FormData) {
  const user = await requireUser();
  const id = str(form,'id'); const goalId = str(form,'goalId');
  if (!validId(id)||!validId(goalId)) return '/app/library';
  try {
    const result = await prisma.$transaction(async tx => {
      if (!await tx.userGame.findFirst({where:{id,userId:user.id}})) return 'failed';
      const target = await tx.gameGoal.findFirst({where:{id:goalId,userGameId:id,status:'REACHED'}});
      if (!target) return 'stale_goal';
      const latest = await tx.gameGoal.findFirst({where:{userGameId:id},orderBy:{createdAt:'desc'}});
      const open = await tx.gameGoal.findFirst({where:{userGameId:id,status:'OPEN'}});
      const event = await tx.gameEvent.findFirst({where:{userGameId:id,goalId,eventType:'GOAL_REACHED',corrections:{none:{}}},orderBy:{occurredAt:'desc'}});
      if (target.reachedAt && !event) return 'failed';
      const prefs = await tx.userSettings.findUnique({where:{userId:user.id}});
      const now = new Date();
      const reopen = !open && latest?.id === target.id;
      await tx.gameGoal.update({where:{id:goalId},data:{status:reopen?'OPEN':'CANCELLED',reachedAt:null}});
      if(reopen && event){
        const latestAttempt=await tx.gameAttempt.findFirst({where:{userGameId:id},orderBy:{ordinal:'desc'}});
        if(latestAttempt?.state==='COMPLETED' && latestAttempt.goalId===goalId) await tx.gameAttempt.update({where:{id:latestAttempt.id},data:{state:'PAUSED',endedAt:null}});
      }
      if (event) await tx.gameEvent.create({data:{userGameId:id,goalId,eventType:'CORRECTION',correctionOfId:event.id,occurredAt:now,localDate:localDate(now,prefs?.timezone??'Europe/Riga'),shortLabel:'Completion undone'}});
      return 'undone';
    },{isolationLevel:'Serializable'});
    return detail(id,result);
  } catch { return detail(id,'failed'); }
}

export async function addSharedSteamGame(form: FormData) {
  const user = await requireUser();
  const appid = parseAppId(str(form, 'appid'));
  if (!appid) return ('/app/library?notice=bad_appid');
  let id: string;
  try {
    const existing = await prisma.game.findUnique({ where: { steamAppId: appid } });
    const metadata = existing ? null : await fetchStoreGame(appid);
    id = await prisma.$transaction(async tx => {
      const game = existing ?? await tx.game.upsert({ where: { steamAppId: appid }, create: { steamAppId: appid, title: metadata!.title, coverUrl: metadata!.coverUrl, metadataUpdatedAt: new Date() }, update: {} });
      const item = await tx.userGame.upsert({ where: { userId_gameId: { userId: user.id, gameId: game.id } }, create: { userId: user.id, gameId: game.id, steamOwned: false }, update: {} });
      return item.id;
    });
  } catch { return ('/app/library?notice=store_failed'); }
  return ('/app/library/' + id + '?notice=added');
}

// Removal of manually added entries only. Retain all records that already have tracking history.
export async function removeAddedGame(form: FormData) {
  const user = await requireUser();
  const id = str(form, 'id');
  if (!/^[\w-]{1,100}$/.test(id)) return ('/app/library');
  if (str(form, 'confirm') !== 'yes') return ('/app/library/' + id + '?notice=confirm_delete');
  let ok = false;
  try {
    ok = await prisma.$transaction(async tx => {
      const item = await tx.userGame.findFirst({ where: { id, userId: user.id }, include: { game: true, _count: { select: { gamingSessions: true, attempts: true, events: true, roadmapItems: true, reminders: true, snapshots: true, achievements: true } }, rotationSlot: true, queueEntry: true } });
      if (!item || item.steamOwned === true || (item.game.steamAppId === null && item.game.manualOwnerId !== user.id) || item.rotationSlot || item.queueEntry || Object.values(item._count).some(n => n > 0)) return false;
      await tx.userGame.delete({ where: { id } });
      if (item.game.manualOwnerId === user.id) await tx.game.deleteMany({ where: { id: item.gameId, manualOwnerId: user.id, userGames: { none: {} } } });
      return true;
    }, { isolationLevel: 'Serializable' });
  } catch { /* preserve records if deletion fails */ }
  if (!ok) return ('/app/library/' + id + '?notice=delete_blocked');
  return ('/app/library?notice=deleted');
}

export async function refreshGameArtwork(form: FormData) {
  const user = await requireUser();
  const id = str(form, 'id');
  if (!/^[\w-]{1,100}$/.test(id)) return ('/app/library');
  const item = await prisma.userGame.findFirst({ where: { id, userId: user.id }, include: { game: true } });
  if (!item?.game.steamAppId) return ('/app/library');
  let outcome = 'artwork_failed';
  try {
    const data = await fetchStoreGame(item.game.steamAppId);
    if (data.coverUrl) {
      await prisma.game.update({ where: { id: item.gameId }, data: { coverUrl: data.coverUrl, metadataUpdatedAt: new Date() } });
      outcome = 'artwork_saved';
    }
  } catch { /* keep existing artwork */ }
  return ('/app/library/' + id + '?notice=' + outcome);
}
