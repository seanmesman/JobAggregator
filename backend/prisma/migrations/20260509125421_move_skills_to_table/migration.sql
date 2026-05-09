/*
  Warnings:

  - You are about to drop the column `skills` on the `offers` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "offers" DROP COLUMN "skills";

-- CreateTable
CREATE TABLE "offer_skills" (
    "offer_id" INTEGER NOT NULL,
    "skill_id" INTEGER NOT NULL,

    CONSTRAINT "offer_skills_pkey" PRIMARY KEY ("offer_id","skill_id")
);

-- AddForeignKey
ALTER TABLE "offer_skills" ADD CONSTRAINT "offer_skills_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offer_skills" ADD CONSTRAINT "offer_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;
