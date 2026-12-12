-- Additive: existing accounts, game history and collections remain unchanged.
ALTER TABLE "game" ADD COLUMN "storeGenres" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], ADD COLUMN "genresCheckedAt" TIMESTAMPTZ(3);
CREATE TABLE "gaming_profile" (
  "userId" TEXT NOT NULL,
  "interests" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "strategy" TEXT NOT NULL DEFAULT 'balanced',
  "finishedAt" TIMESTAMPTZ(3),
  "metadataRequestedAt" TIMESTAMPTZ(3),
  CONSTRAINT "gaming_profile_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "gaming_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
