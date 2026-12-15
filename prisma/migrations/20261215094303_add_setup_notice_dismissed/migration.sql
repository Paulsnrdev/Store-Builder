-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "setupNoticeDismissedAt" TIMESTAMP(3);

-- Stores that already finished every setup step (owner email verified, a product, a way to get
-- paid, published) don't need the new checklist, so treat it as cleared for them. Same rules as
-- src/lib/store-setup.ts.
UPDATE "Store" AS s
SET "setupNoticeDismissedAt" = CURRENT_TIMESTAMP
FROM "User" AS u
WHERE s."userId" = u."id"
  AND u."emailVerified" IS NOT NULL
  AND s."isPublished" = true
  AND EXISTS (SELECT 1 FROM "Product" AS p WHERE p."storeId" = s."id")
  AND ((s."bankName" IS NOT NULL AND s."bankAccountNumber" IS NOT NULL) OR s."paystackPublicKey" IS NOT NULL);
