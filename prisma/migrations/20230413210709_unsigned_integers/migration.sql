/*
  Warnings:

  - You are about to alter the column `amount` on the `Balance` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `amount` on the `Credit` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `amount` on the `Debit` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `numberOfBalloonsInGame` on the `Game` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `balloonsBought` on the `GamePlay` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `balloonsRemaining` on the `GamePlay` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `experience` on the `UserProfile` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `balloonsBought` on the `UserProfile` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `rakePaid` on the `UserProfile` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `totalSolWagered` on the `UserProfile` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `gamesWon` on the `UserProfile` table. The data in that column could be lost. The data in that column will be cast from `Int` to `UnsignedInt`.
  - You are about to alter the column `totalSolWon` on the `UserProfile` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.
  - You are about to alter the column `amount` on the `Withdraw` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `UnsignedBigInt`.

*/
-- AlterTable
ALTER TABLE `Balance` MODIFY `amount` BIGINT UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `Credit` MODIFY `amount` BIGINT UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `Debit` MODIFY `amount` BIGINT UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `Game` MODIFY `numberOfBalloonsInGame` INTEGER UNSIGNED NULL;

-- AlterTable
ALTER TABLE `GamePlay` MODIFY `balloonsBought` INTEGER UNSIGNED NOT NULL,
    MODIFY `balloonsRemaining` INTEGER UNSIGNED NOT NULL;

-- AlterTable
ALTER TABLE `UserProfile` MODIFY `experience` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `balloonsBought` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `rakePaid` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `totalSolWagered` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `gamesWon` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    MODIFY `totalSolWon` BIGINT UNSIGNED NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `Withdraw` MODIFY `amount` BIGINT UNSIGNED NOT NULL;
