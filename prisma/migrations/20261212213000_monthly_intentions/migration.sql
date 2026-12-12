ALTER TABLE "gaming_profile" ADD COLUMN "monthlyRules" JSONB NOT NULL DEFAULT '[]';
CREATE TABLE "monthly_intention" (
  "userId" TEXT NOT NULL,
  "userGameId" TEXT NOT NULL,
  "monthStart" DATE NOT NULL,
  "note" VARCHAR(240) NOT NULL DEFAULT '',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "monthly_intention_pkey" PRIMARY KEY ("userId", "monthStart", "userGameId"),
  CONSTRAINT "monthly_intention_first_day" CHECK (EXTRACT(DAY FROM "monthStart") = 1),
  CONSTRAINT "monthly_intention_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "monthly_intention_userGameId_userId_fkey" FOREIGN KEY ("userGameId", "userId") REFERENCES "user_game"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE
);
