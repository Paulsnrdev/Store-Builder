-- Google confirms email ownership before sign-in, but Auth.js creates OAuth
-- users with "emailVerified" unset. Mark existing Google users as verified so
-- the new publish gate doesn't hold them back. New ones are handled in
-- src/auth.ts (events.linkAccount).
UPDATE "User"
SET "emailVerified" = "createdAt"
WHERE "emailVerified" IS NULL
  AND "id" IN (SELECT "userId" FROM "Account" WHERE "provider" = 'google');
