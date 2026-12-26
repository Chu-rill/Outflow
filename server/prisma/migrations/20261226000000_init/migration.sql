CREATE TYPE "Account" AS ENUM ('TD', 'NEO');
CREATE TYPE "Source" AS ENUM ('CSV', 'NOTIFICATION');
CREATE TYPE "NoticeStatus" AS ENUM ('ADDED', 'REVIEW', 'IGNORED');

CREATE TABLE "Transaction" (
    "id" UUID NOT NULL,
    "account" "Account" NOT NULL,
    "date" DATE NOT NULL,
    "merchant" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "source" "Source" NOT NULL,
    "pending" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MerchantCategory" (
    "merchantKey" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    CONSTRAINT "MerchantCategory_pkey" PRIMARY KEY ("merchantKey")
);

CREATE TABLE "Notice" (
    "id" UUID NOT NULL,
    "hash" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "status" "NoticeStatus" NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Notice_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Transaction_date_idx" ON "Transaction"("date");
CREATE INDEX "Transaction_account_amountCents_idx" ON "Transaction"("account", "amountCents");
CREATE UNIQUE INDEX "Notice_hash_key" ON "Notice"("hash");
