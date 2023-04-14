/*
  Warnings:

  - You are about to alter the column `amount` on the `balance` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `amount` on the `credit` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `amount` on the `debit` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `numberOfBalloonsInGame` on the `game` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `balloonsBought` on the `gameplay` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `balloonsRemaining` on the `gameplay` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `experience` on the `userprofile` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `balloonsBought` on the `userprofile` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `rakePaid` on the `userprofile` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `totalSolWagered` on the `userprofile` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `gamesWon` on the `userprofile` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `totalSolWon` on the `userprofile` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `amount` on the `withdraw` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.

*/
-- AlterTable
ALTER TABLE `balance` MODIFY `amount` BIGINT UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `credit` MODIFY `amount` BIGINT UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `debit` MODIFY `amount` BIGINT UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `game` MODIFY `numberOfBalloonsInGame` INTEGER UNSIGNED NULL;

-- AlterTable
ALTER TABLE `gameplay` MODIFY `balloonsBought` INTEGER UNSIGNED NOT NULL,
    MODIFY `balloonsRemaining` INTEGER UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `userprofile` MODIFY `experience` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `balloonsBought` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `rakePaid` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `totalSolWagered` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `gamesWon` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `totalSolWon` BIGINT UNSIGNED NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `withdraw` MODIFY `amount` BIGINT UNSIGNED NOT NULL;
