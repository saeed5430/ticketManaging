-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "category" "TicketCategory",
ADD COLUMN     "source" "TicketSource" NOT NULL DEFAULT 'manual',
ADD COLUMN     "requesterEmail" TEXT,
ADD COLUMN     "emailMessageId" TEXT;

-- DropEnum
DROP TYPE IF EXISTS "TicketPriority";

-- CreateEnum
CREATE TYPE "TicketCategory" AS ENUM ('general', 'technical', 'refund');

-- CreateEnum
CREATE TYPE "TicketSource" AS ENUM ('manual', 'email');

-- AlterEnum (retrofit existing text column to enum)
ALTER TABLE "tickets" ALTER COLUMN "category" TYPE "TicketCategory" USING "category"::"TicketCategory";
ALTER TABLE "tickets" ALTER COLUMN "source" TYPE "TicketSource" USING "source"::"TicketSource";
ALTER TABLE "tickets" ALTER COLUMN "source" SET DEFAULT 'manual'::"TicketSource";

-- DropIndex
DROP INDEX IF EXISTS "tickets_priority_idx";

-- CreateIndex
CREATE UNIQUE INDEX "tickets_emailMessageId_key" ON "tickets"("emailMessageId");
