ALTER TABLE "ScreeningReminder"
  ADD COLUMN "emailRequested" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "emailSentAt" TIMESTAMP(3),
  ADD COLUMN "emailClaimedAt" TIMESTAMP(3),
  ADD COLUMN "emailAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "region" VARCHAR(2);
CREATE INDEX "ScreeningReminder_emailRequested_emailSentAt_emailClaimedAt_idx" ON "ScreeningReminder"("emailRequested", "emailSentAt", "emailClaimedAt");
