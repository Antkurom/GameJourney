-- Additive, no existing tables or user records modified.
CREATE TABLE "library_collection" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "key" VARCHAR(100) NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "library_collection_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "library_collection_member" (
  "collectionId" TEXT NOT NULL,
  "userGameId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  CONSTRAINT "library_collection_member_pkey" PRIMARY KEY ("collectionId", "userGameId")
);
CREATE UNIQUE INDEX "library_collection_userId_key_key" ON "library_collection"("userId", "key");
CREATE UNIQUE INDEX "library_collection_id_userId_key" ON "library_collection"("id", "userId");
CREATE INDEX "library_collection_member_userId_userGameId_idx" ON "library_collection_member"("userId", "userGameId");
ALTER TABLE "library_collection" ADD CONSTRAINT "library_collection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "library_collection_member" ADD CONSTRAINT "library_collection_member_collectionId_userId_fkey" FOREIGN KEY ("collectionId", "userId") REFERENCES "library_collection"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "library_collection_member" ADD CONSTRAINT "library_collection_member_userGameId_userId_fkey" FOREIGN KEY ("userGameId", "userId") REFERENCES "user_game"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
