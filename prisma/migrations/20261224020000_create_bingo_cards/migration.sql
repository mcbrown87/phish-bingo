CREATE TABLE "bingo_cards" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bingo_cards_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bingo_cards_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "bingo_cards_userId_createdAt_idx" ON "bingo_cards"("userId", "createdAt");

CREATE TABLE "bingo_squares" (
    "cardId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "songId" TEXT NOT NULL,
    "songTitle" TEXT NOT NULL,

    CONSTRAINT "bingo_squares_pkey" PRIMARY KEY ("cardId", "position"),
    CONSTRAINT "bingo_squares_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "bingo_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "bingo_squares_position_check" CHECK ("position" BETWEEN 0 AND 24 AND "position" <> 12)
);

CREATE UNIQUE INDEX "bingo_squares_cardId_songId_key" ON "bingo_squares"("cardId", "songId");
