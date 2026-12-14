-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "lastSetupReminderAt" TIMESTAMP(3),
ADD COLUMN     "setupRemindersOff" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "setupRemindersSent" INTEGER NOT NULL DEFAULT 0;

-- Stores that have sat unfinished for over two weeks skip the schedule
-- entirely (3 = every reminder already "sent"), so the first run doesn't
-- email long-dormant accounts out of the blue.
UPDATE "Store" SET "setupRemindersSent" = 3 WHERE "createdAt" < NOW() - INTERVAL '14 days';
