-- AlterTable
ALTER TABLE "users" ADD COLUMN     "city" VARCHAR(255),
ADD COLUMN     "contracts" JSONB DEFAULT '[]',
ADD COLUMN     "languages" JSONB DEFAULT '[]',
ADD COLUMN     "salary_max" INTEGER,
ADD COLUMN     "salary_min" INTEGER,
ADD COLUMN     "work_modes" JSONB DEFAULT '[]';
