-- Advice pasted back from Claude, one per person per month.
CREATE TABLE "Advice" (
    "userId" UUID NOT NULL,
    "month" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Advice_pkey" PRIMARY KEY ("userId", "month")
);

ALTER TABLE "Advice" ADD CONSTRAINT "Advice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
