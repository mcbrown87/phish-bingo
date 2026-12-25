ALTER TABLE "bingo_cards"
ADD COLUMN "showId" TEXT,
ADD COLUMN "showDate" DATE,
ADD COLUMN "showVenue" TEXT,
ADD CONSTRAINT "bingo_cards_show_check" CHECK (
    ("showId" IS NULL AND "showDate" IS NULL AND "showVenue" IS NULL)
    OR ("showId" IS NOT NULL AND "showDate" IS NOT NULL)
);

CREATE INDEX "bingo_cards_userId_showId_idx" ON "bingo_cards"("userId", "showId");
