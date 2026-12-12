-- CreateEnum
CREATE TYPE "ActivityState" AS ENUM ('UNPLAYED', 'ACTIVE', 'PAUSED', 'INACTIVE', 'RETIRED');

-- CreateEnum
CREATE TYPE "StoryState" AS ENUM ('UNKNOWN', 'NOT_STARTED', 'IN_PROGRESS', 'FINISHED', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "GoalType" AS ENUM ('EXPERIENCE', 'MAIN_STORY', 'STORY_AND_EXTRAS', 'FULL_COMPLETION', 'ALL_ACHIEVEMENTS', 'CUSTOM');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('OPEN', 'REACHED', 'SUPERSEDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AttemptState" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "RestartKind" AS ENUM ('FIRST_PLAY', 'CONTINUE_SAVE', 'RESTART', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "GamingSessionState" AS ENUM ('RUNNING', 'PAUSED', 'FINISH_PENDING', 'FINALIZED', 'DISCARDED');

-- CreateEnum
CREATE TYPE "TrackingMode" AS ENUM ('TIMER', 'MANUAL');

-- CreateEnum
CREATE TYPE "TimePrecision" AS ENUM ('EXACT', 'DURATION_ONLY');

-- CreateEnum
CREATE TYPE "PlayMode" AS ENUM ('COMMITTED', 'SPONTANEOUS');

-- CreateEnum
CREATE TYPE "PlayPurpose" AS ENUM ('STORY', 'ACHIEVEMENTS', 'EXPLORATION', 'MULTIPLAYER', 'REPLAY', 'OTHER');

-- CreateEnum
CREATE TYPE "Mood" AS ENUM ('VERY_NEGATIVE', 'NEGATIVE', 'NEUTRAL', 'POSITIVE', 'VERY_POSITIVE');

-- CreateEnum
CREATE TYPE "SessionProgress" AS ENUM ('NONE', 'SOME', 'MILESTONE', 'STORY_FINISHED', 'GOAL_REACHED');

-- CreateEnum
CREATE TYPE "StopReason" AS ENUM ('TIME', 'NATURAL_STOP', 'DIFFICULTY', 'OTHER_GAME', 'TIRED', 'LOST_INTEREST', 'OTHER');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('NEVER', 'RUNNING', 'SUCCESS', 'FAILED', 'PARTIAL');

-- CreateEnum
CREATE TYPE "EstimateSource" AS ENUM ('MANUAL', 'IGDB', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ReminderKind" AS ENUM ('STEAM_REVIEW', 'RECOVERY');

-- CreateEnum
CREATE TYPE "ReminderStatus" AS ENUM ('PENDING', 'DISMISSED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('MILESTONE', 'STORY_FINISHED', 'GOAL_REACHED', 'RESTARTED', 'RETURNED', 'PAUSED', 'RETIRED', 'CORRECTION');

-- CreateTable
CREATE TABLE "user_settings" (
    "userId" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Riga',
    "rotationLimit" INTEGER NOT NULL DEFAULT 4,
    "reservePercent" INTEGER NOT NULL DEFAULT 25,
    "observationStartedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "capacityOverrideMinutes" INTEGER,
    "reviewRemindersEnabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "steam_source" (
    "userId" TEXT NOT NULL,
    "steamId64" VARCHAR(20) NOT NULL,
    "sourceVerified" BOOLEAN NOT NULL DEFAULT false,
    "syncStatus" "SyncStatus" NOT NULL DEFAULT 'NEVER',
    "lastSuccessAt" TIMESTAMPTZ(3),
    "lastAttemptAt" TIMESTAMPTZ(3),

    CONSTRAINT "steam_source_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "game" (
    "id" TEXT NOT NULL,
    "steamAppId" INTEGER,
    "title" TEXT NOT NULL,
    "coverUrl" TEXT,
    "igdbId" INTEGER,
    "manualOwnerId" TEXT,
    "metadataUpdatedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "game_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_game" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "activityState" "ActivityState" NOT NULL DEFAULT 'UNPLAYED',
    "storyState" "StoryState" NOT NULL DEFAULT 'UNKNOWN',
    "nextObjective" TEXT,
    "difficulty" TEXT,
    "manualPriority" INTEGER NOT NULL DEFAULT 0,
    "firstLocalPlayAt" TIMESTAMPTZ(3),
    "lastLocalPlayAt" TIMESTAMPTZ(3),
    "steamOwned" BOOLEAN,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_game_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_goal" (
    "id" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "type" "GoalType" NOT NULL,
    "status" "GoalStatus" NOT NULL DEFAULT 'OPEN',
    "customLabel" TEXT,
    "remainingMinutes" INTEGER,
    "estimateSource" "EstimateSource" NOT NULL DEFAULT 'UNKNOWN',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reachedAt" TIMESTAMPTZ(3),
    "supersededAt" TIMESTAMPTZ(3),

    CONSTRAINT "game_goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_attempt" (
    "id" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "goalId" TEXT,
    "ordinal" INTEGER NOT NULL,
    "state" "AttemptState" NOT NULL DEFAULT 'ACTIVE',
    "startedAt" TIMESTAMPTZ(3),
    "endedAt" TIMESTAMPTZ(3),
    "restartKind" "RestartKind" NOT NULL DEFAULT 'UNKNOWN',
    "estimatedHistoricalMinutes" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gaming_session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "attemptId" TEXT,
    "goalId" TEXT,
    "state" "GamingSessionState" NOT NULL DEFAULT 'RUNNING',
    "trackingMode" "TrackingMode" NOT NULL DEFAULT 'TIMER',
    "timePrecision" "TimePrecision" NOT NULL DEFAULT 'EXACT',
    "startedAt" TIMESTAMPTZ(3),
    "endedAt" TIMESTAMPTZ(3),
    "localDate" DATE NOT NULL,
    "timezone" TEXT NOT NULL,
    "elapsedSeconds" INTEGER,
    "breakSeconds" INTEGER,
    "activeSeconds" INTEGER NOT NULL DEFAULT 0,
    "playMode" "PlayMode" NOT NULL DEFAULT 'COMMITTED',
    "purpose" "PlayPurpose" NOT NULL DEFAULT 'OTHER',
    "mood" "Mood",
    "progress" "SessionProgress",
    "updateText" TEXT,
    "stopReason" "StopReason",
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gaming_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_break" (
    "id" TEXT NOT NULL,
    "gamingSessionId" TEXT NOT NULL,
    "startedAt" TIMESTAMPTZ(3),
    "endedAt" TIMESTAMPTZ(3),
    "durationSeconds" INTEGER,
    "position" INTEGER NOT NULL,

    CONSTRAINT "session_break_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_event" (
    "id" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "sessionId" TEXT,
    "goalId" TEXT,
    "attemptId" TEXT,
    "eventType" "EventType" NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "localDate" DATE NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'USER',
    "shortLabel" TEXT,
    "correctionOfId" TEXT,

    CONSTRAINT "game_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rotation_slot" (
    "userGameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rotation_slot_pkey" PRIMARY KEY ("userGameId")
);

-- CreateTable
CREATE TABLE "queue_entry" (
    "userGameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "queue_entry_pkey" PRIMARY KEY ("userGameId")
);

-- CreateTable
CREATE TABLE "steam_playtime_snapshot" (
    "id" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "steamId64" VARCHAR(20) NOT NULL,
    "fetchedAt" TIMESTAMPTZ(3) NOT NULL,
    "totalMinutes" INTEGER NOT NULL,
    "recentMinutes" INTEGER,
    "lastPlayedAt" TIMESTAMPTZ(3),

    CONSTRAINT "steam_playtime_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achievement_definition" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "apiName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "iconUrl" TEXT,

    CONSTRAINT "achievement_definition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_achievement" (
    "userGameId" TEXT NOT NULL,
    "achievementDefinitionId" TEXT NOT NULL,
    "unlocked" BOOLEAN,
    "unlockAt" TIMESTAMPTZ(3),
    "fetchedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_achievement_pkey" PRIMARY KEY ("userGameId","achievementDefinitionId")
);

-- CreateTable
CREATE TABLE "metadata_estimate" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "source" "EstimateSource" NOT NULL,
    "goalMapping" "GoalType" NOT NULL,
    "totalSeconds" INTEGER NOT NULL,
    "sampleCount" INTEGER,
    "fetchedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "metadata_estimate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roadmap" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "monthStart" DATE NOT NULL,
    "capacityMinutes" INTEGER NOT NULL,
    "reserveMinutes" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "coverageDays" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "roadmap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roadmap_item" (
    "id" TEXT NOT NULL,
    "roadmapId" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "goalId" TEXT,
    "allocatedMinutes" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "estimateSource" "EstimateSource" NOT NULL DEFAULT 'UNKNOWN',
    "manualOverride" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "roadmap_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "observation_exclusion" (
    "userId" TEXT NOT NULL,
    "localDate" DATE NOT NULL,
    "reason" TEXT,

    CONSTRAINT "observation_exclusion_pkey" PRIMARY KEY ("userId","localDate")
);

-- CreateTable
CREATE TABLE "reminder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userGameId" TEXT NOT NULL,
    "kind" "ReminderKind" NOT NULL,
    "status" "ReminderStatus" NOT NULL DEFAULT 'PENDING',
    "dueAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_run" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'STEAM',
    "status" "SyncStatus" NOT NULL DEFAULT 'RUNNING',
    "importedCount" INTEGER NOT NULL DEFAULT 0,
    "updatedCount" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMPTZ(3),

    CONSTRAINT "sync_run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_record" (
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "responseReference" TEXT,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_record_pkey" PRIMARY KEY ("userId","key")
);

-- CreateIndex
CREATE UNIQUE INDEX "game_steamAppId_key" ON "game"("steamAppId");

-- CreateIndex
CREATE INDEX "game_manualOwnerId_idx" ON "game"("manualOwnerId");

-- CreateIndex
CREATE INDEX "user_game_userId_activityState_idx" ON "user_game"("userId", "activityState");

-- CreateIndex
CREATE INDEX "user_game_userId_lastLocalPlayAt_idx" ON "user_game"("userId", "lastLocalPlayAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_game_userId_gameId_key" ON "user_game"("userId", "gameId");

-- CreateIndex
CREATE UNIQUE INDEX "user_game_id_userId_key" ON "user_game"("id", "userId");

-- CreateIndex
CREATE INDEX "game_goal_userGameId_status_idx" ON "game_goal"("userGameId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "game_attempt_userGameId_ordinal_key" ON "game_attempt"("userGameId", "ordinal");

-- CreateIndex
CREATE INDEX "gaming_session_userId_startedAt_idx" ON "gaming_session"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "gaming_session_userId_localDate_idx" ON "gaming_session"("userId", "localDate");

-- CreateIndex
CREATE INDEX "gaming_session_userGameId_createdAt_idx" ON "gaming_session"("userGameId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "session_break_gamingSessionId_position_key" ON "session_break"("gamingSessionId", "position");

-- CreateIndex
CREATE INDEX "game_event_userGameId_occurredAt_idx" ON "game_event"("userGameId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "rotation_slot_userId_position_key" ON "rotation_slot"("userId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "rotation_slot_userGameId_userId_key" ON "rotation_slot"("userGameId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "queue_entry_userId_position_key" ON "queue_entry"("userId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "queue_entry_userGameId_userId_key" ON "queue_entry"("userGameId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "steam_playtime_snapshot_userGameId_steamId64_fetchedAt_key" ON "steam_playtime_snapshot"("userGameId", "steamId64", "fetchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "achievement_definition_gameId_apiName_key" ON "achievement_definition"("gameId", "apiName");

-- CreateIndex
CREATE INDEX "user_achievement_achievementDefinitionId_idx" ON "user_achievement"("achievementDefinitionId");

-- CreateIndex
CREATE UNIQUE INDEX "metadata_estimate_gameId_source_goalMapping_key" ON "metadata_estimate"("gameId", "source", "goalMapping");

-- CreateIndex
CREATE UNIQUE INDEX "roadmap_userId_monthStart_key" ON "roadmap"("userId", "monthStart");

-- CreateIndex
CREATE UNIQUE INDEX "roadmap_item_roadmapId_position_key" ON "roadmap_item"("roadmapId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "roadmap_item_roadmapId_userGameId_key" ON "roadmap_item"("roadmapId", "userGameId");

-- CreateIndex
CREATE INDEX "reminder_userId_status_dueAt_idx" ON "reminder"("userId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "sync_run_userId_startedAt_idx" ON "sync_run"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "idempotency_record_expiresAt_idx" ON "idempotency_record"("expiresAt");

-- AddForeignKey
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "steam_source" ADD CONSTRAINT "steam_source_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game" ADD CONSTRAINT "game_manualOwnerId_fkey" FOREIGN KEY ("manualOwnerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_game" ADD CONSTRAINT "user_game_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_game" ADD CONSTRAINT "user_game_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_goal" ADD CONSTRAINT "game_goal_userGameId_fkey" FOREIGN KEY ("userGameId") REFERENCES "user_game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_attempt" ADD CONSTRAINT "game_attempt_userGameId_fkey" FOREIGN KEY ("userGameId") REFERENCES "user_game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_attempt" ADD CONSTRAINT "game_attempt_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "game_goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gaming_session" ADD CONSTRAINT "gaming_session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gaming_session" ADD CONSTRAINT "gaming_session_userGameId_userId_fkey" FOREIGN KEY ("userGameId", "userId") REFERENCES "user_game"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gaming_session" ADD CONSTRAINT "gaming_session_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "game_attempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gaming_session" ADD CONSTRAINT "gaming_session_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "game_goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_break" ADD CONSTRAINT "session_break_gamingSessionId_fkey" FOREIGN KEY ("gamingSessionId") REFERENCES "gaming_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_event" ADD CONSTRAINT "game_event_userGameId_fkey" FOREIGN KEY ("userGameId") REFERENCES "user_game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_event" ADD CONSTRAINT "game_event_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "gaming_session"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_event" ADD CONSTRAINT "game_event_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "game_goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_event" ADD CONSTRAINT "game_event_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "game_attempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_event" ADD CONSTRAINT "game_event_correctionOfId_fkey" FOREIGN KEY ("correctionOfId") REFERENCES "game_event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rotation_slot" ADD CONSTRAINT "rotation_slot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rotation_slot" ADD CONSTRAINT "rotation_slot_userGameId_userId_fkey" FOREIGN KEY ("userGameId", "userId") REFERENCES "user_game"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "queue_entry" ADD CONSTRAINT "queue_entry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "queue_entry" ADD CONSTRAINT "queue_entry_userGameId_userId_fkey" FOREIGN KEY ("userGameId", "userId") REFERENCES "user_game"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "steam_playtime_snapshot" ADD CONSTRAINT "steam_playtime_snapshot_userGameId_fkey" FOREIGN KEY ("userGameId") REFERENCES "user_game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achievement_definition" ADD CONSTRAINT "achievement_definition_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievement" ADD CONSTRAINT "user_achievement_userGameId_fkey" FOREIGN KEY ("userGameId") REFERENCES "user_game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievement" ADD CONSTRAINT "user_achievement_achievementDefinitionId_fkey" FOREIGN KEY ("achievementDefinitionId") REFERENCES "achievement_definition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metadata_estimate" ADD CONSTRAINT "metadata_estimate_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap" ADD CONSTRAINT "roadmap_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_item" ADD CONSTRAINT "roadmap_item_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_item" ADD CONSTRAINT "roadmap_item_userGameId_fkey" FOREIGN KEY ("userGameId") REFERENCES "user_game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roadmap_item" ADD CONSTRAINT "roadmap_item_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "game_goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "observation_exclusion" ADD CONSTRAINT "observation_exclusion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminder" ADD CONSTRAINT "reminder_userGameId_userId_fkey" FOREIGN KEY ("userGameId", "userId") REFERENCES "user_game"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_run" ADD CONSTRAINT "sync_run_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_record" ADD CONSTRAINT "idempotency_record_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Append to the NEW, unapplied init_gamejourney migration only.
CREATE UNIQUE INDEX "one_unfinished_session_per_user"
ON "gaming_session" ("userId")
WHERE "state" IN ('RUNNING', 'PAUSED', 'FINISH_PENDING');

CREATE UNIQUE INDEX "one_open_goal_per_game"
ON "game_goal" ("userGameId") WHERE "status" = 'OPEN';

CREATE UNIQUE INDEX "one_open_break_per_session"
ON "session_break" ("gamingSessionId")
WHERE "startedAt" IS NOT NULL AND "endedAt" IS NULL;

ALTER TABLE "user_settings" ADD CONSTRAINT "settings_valid_ranges"
CHECK ("rotationLimit" BETWEEN 1 AND 10 AND "reservePercent" BETWEEN 0 AND 100
AND ("capacityOverrideMinutes" IS NULL OR "capacityOverrideMinutes" >= 0));
ALTER TABLE "game" ADD CONSTRAINT "game_source_valid"
CHECK (("steamAppId" IS NOT NULL AND "steamAppId" > 0 AND "manualOwnerId" IS NULL)
OR ("steamAppId" IS NULL AND "manualOwnerId" IS NOT NULL));
ALTER TABLE "game_goal" ADD CONSTRAINT "goal_remaining_nonnegative"
CHECK ("remainingMinutes" IS NULL OR "remainingMinutes" >= 0);
ALTER TABLE "game_attempt" ADD CONSTRAINT "attempt_valid"
CHECK ("ordinal" > 0 AND ("estimatedHistoricalMinutes" IS NULL OR "estimatedHistoricalMinutes" >= 0)
AND ("endedAt" IS NULL OR "startedAt" IS NULL OR "endedAt" >= "startedAt"));
ALTER TABLE "gaming_session" ADD CONSTRAINT "session_valid_durations"
CHECK ("activeSeconds" >= 0 AND ("elapsedSeconds" IS NULL OR "elapsedSeconds" >= 0)
AND ("breakSeconds" IS NULL OR "breakSeconds" >= 0)
AND ("elapsedSeconds" IS NULL OR "breakSeconds" IS NULL OR "breakSeconds" <= "elapsedSeconds")
AND ("endedAt" IS NULL OR "startedAt" IS NULL OR "endedAt" >= "startedAt")
AND ("state" <> 'FINALIZED' OR "elapsedSeconds" IS NULL OR "breakSeconds" IS NULL
OR "activeSeconds" = "elapsedSeconds" - "breakSeconds"));
ALTER TABLE "session_break" ADD CONSTRAINT "break_valid"
CHECK ("position" >= 0 AND ("durationSeconds" IS NULL OR "durationSeconds" >= 0)
AND ("endedAt" IS NULL OR ("startedAt" IS NOT NULL AND "endedAt" >= "startedAt"))
AND ("startedAt" IS NOT NULL OR "durationSeconds" IS NOT NULL));
ALTER TABLE "rotation_slot" ADD CONSTRAINT "rotation_position_nonnegative" CHECK ("position" >= 0);
ALTER TABLE "queue_entry" ADD CONSTRAINT "queue_position_nonnegative" CHECK ("position" >= 0);
ALTER TABLE "steam_playtime_snapshot" ADD CONSTRAINT "snapshot_valid"
CHECK ("totalMinutes" >= 0 AND ("recentMinutes" IS NULL OR "recentMinutes" >= 0));
ALTER TABLE "metadata_estimate" ADD CONSTRAINT "estimate_valid"
CHECK ("totalSeconds" > 0 AND ("sampleCount" IS NULL OR "sampleCount" > 0));
ALTER TABLE "roadmap" ADD CONSTRAINT "roadmap_valid_budget"
CHECK ("capacityMinutes" >= 0 AND "reserveMinutes" BETWEEN 0 AND "capacityMinutes"
AND "coverageDays" >= 0 AND EXTRACT(DAY FROM "monthStart") = 1);
ALTER TABLE "roadmap_item" ADD CONSTRAINT "roadmap_item_valid"
CHECK ("allocatedMinutes" > 0 AND "position" >= 0);
