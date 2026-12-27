-- Adds users, phones and cards, and keeps anything saved by the first version.
-- Old rows go to a placeholder user, which the first person to register takes over.

ALTER TYPE "Source" ADD VALUE 'WALLET';
ALTER TYPE "Source" ADD VALUE 'MANUAL';

CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Phone" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    CONSTRAINT "Phone_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Phone_tokenHash_key" ON "Phone"("tokenHash");
CREATE INDEX "Phone_userId_idx" ON "Phone"("userId");

CREATE TABLE "Card" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Card_userId_idx" ON "Card"("userId");

CREATE TABLE "CardAlias" (
    "userId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "cardId" UUID NOT NULL,
    CONSTRAINT "CardAlias_pkey" PRIMARY KEY ("userId", "key")
);

ALTER TABLE "Transaction"
    ADD COLUMN "userId" UUID,
    ADD COLUMN "cardId" UUID,
    ADD COLUMN "occurredAt" TIMESTAMP(3),
    ADD COLUMN "reportedTwice" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "category" TEXT,
    ADD COLUMN "note" TEXT;
ALTER TABLE "MerchantCategory" ADD COLUMN "userId" UUID;
ALTER TABLE "Notice" ADD COLUMN "userId" UUID;

INSERT INTO "User" ("id", "email", "passwordHash")
SELECT gen_random_uuid(), 'legacy@local', 'cannot-sign-in'
WHERE EXISTS (SELECT 1 FROM "Transaction") OR EXISTS (SELECT 1 FROM "MerchantCategory") OR EXISTS (SELECT 1 FROM "Notice");

INSERT INTO "Card" ("id", "userId", "name")
SELECT gen_random_uuid(), u."id", CASE a."account" WHEN 'TD' THEN 'TD' ELSE 'Neo' END
FROM "User" u CROSS JOIN (SELECT DISTINCT "account"::text AS "account" FROM "Transaction") a;
INSERT INTO "CardAlias" ("userId", "key", "cardId") SELECT "userId", lower("name"), "id" FROM "Card";

UPDATE "Transaction" t SET "userId" = c."userId", "cardId" = c."id" FROM "Card" c WHERE upper(c."name") = t."account"::text;
UPDATE "MerchantCategory" SET "userId" = (SELECT "id" FROM "User" LIMIT 1);
UPDATE "Notice" SET "userId" = (SELECT "id" FROM "User" LIMIT 1);

DROP INDEX "Transaction_date_idx";
DROP INDEX "Transaction_account_amountCents_idx";
DROP INDEX "Notice_hash_key";
ALTER TABLE "Transaction" DROP COLUMN "account", ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "MerchantCategory" ALTER COLUMN "userId" SET NOT NULL, DROP CONSTRAINT "MerchantCategory_pkey", ADD CONSTRAINT "MerchantCategory_pkey" PRIMARY KEY ("userId", "merchantKey");
ALTER TABLE "Notice" ALTER COLUMN "userId" SET NOT NULL;
DROP TYPE "Account";

CREATE INDEX "Transaction_userId_date_idx" ON "Transaction"("userId", "date");
CREATE INDEX "Transaction_cardId_amountCents_idx" ON "Transaction"("cardId", "amountCents");
CREATE UNIQUE INDEX "Notice_userId_hash_key" ON "Notice"("userId", "hash");

ALTER TABLE "Phone" ADD CONSTRAINT "Phone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Card" ADD CONSTRAINT "Card_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CardAlias" ADD CONSTRAINT "CardAlias_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CardAlias" ADD CONSTRAINT "CardAlias_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MerchantCategory" ADD CONSTRAINT "MerchantCategory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
