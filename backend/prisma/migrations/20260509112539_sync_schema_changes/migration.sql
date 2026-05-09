/*
  Warnings:

  - You are about to drop the column `last_seen_at` on the `offers` table. All the data in the column will be lost.
  - You are about to drop the column `contracts` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `salary_max` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `salary_min` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `work_modes` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "offers" DROP COLUMN "last_seen_at",
ADD COLUMN     "skills" TEXT;

-- AlterTable
ALTER TABLE "users" DROP COLUMN "contracts",
DROP COLUMN "salary_max",
DROP COLUMN "salary_min",
DROP COLUMN "work_modes",
ALTER COLUMN "languages" DROP DEFAULT,
ALTER COLUMN "languages" SET DATA TYPE TEXT;
