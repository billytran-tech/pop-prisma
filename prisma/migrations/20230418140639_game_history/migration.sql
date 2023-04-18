/*
  Warnings:

  - You are about to drop the column `processed` on the `Game` table. All the data in the column will be lost.
  - Made the column `housePayout` on table `Game` required. This step will fail if there are existing NULL values in that column.
  - Made the column `winnerPayout` on table `Game` required. This step will fail if there are existing NULL values in that column.
  - Made the column `numberOfBalloonsInGame` on table `Game` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE `Game` DROP COLUMN `processed`,
    ADD COLUMN `balloonPrice` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    ADD COLUMN `winnerId` VARCHAR(191) NULL,
    MODIFY `housePayout` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `winnerPayout` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `numberOfBalloonsInGame` INTEGER UNSIGNED NOT NULL DEFAULT 0;

-- AddForeignKey
ALTER TABLE `Game` ADD CONSTRAINT `Game_winnerId_fkey` FOREIGN KEY (`winnerId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
