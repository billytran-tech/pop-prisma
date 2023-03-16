import logger from "loglevel";

import db from ".";
import Balances from "./balances";
import Credits from "./credits";
import Debits from "./debits";
import Users from "./users";
import Withdraws from "./withdraws";

const insufficientAmountError =
    "Could not debit account because of insuffient funds";

export const updatesForDepositTransction = async (
    userWallet: string,
    amount: number,
    pendingCreditId: string
) => {
    return await db.$transaction(async (tx) => {
        try {
            const user = await tx.user.findFirst({
                where: { wallet: userWallet },
                include: { balance: true },
            });
            let userBalance = user.balance;

            if (!user) {
                return { err: "Could not find user by wallet Address" };
            }

            if (!userBalance) {
                logger.info(
                    `Balance does not exist for user ${userWallet}. Creating`
                );

                userBalance = await tx.balance.create({
                    data: {
                        amount: 0,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                        type: "solana",
                        user: {
                            connect: {
                                id: user.id,
                            },
                        },
                    },
                });
            }

            const newBalance = Number(userBalance.amount) + amount;

            const updatedBalance = await tx.balance.update({
                where: { id: userBalance.id },
                data: { amount: newBalance, updatedAt: new Date() },
            });

            const { err } = await Credits.setPendingAsConfirmed(
                pendingCreditId
            );
            if (err) throw err;

            return { err: null, updatedBalance };
        } catch (e: any) {
            return { err: e.message ?? JSON.stringify(e) };
        }
    });
};

export const updatesForCreditTransaction = async (
    userWallet: string,
    amount: number,
    type: string,
    gameId?: number
) => {
    return await db.$transaction(async (tx) => {
        try {
            const user = await tx.user.findFirst({
                where: { wallet: userWallet },
                include: { balance: true },
            });
            let userBalance = user.balance;

            if (!user) return { err: "Could not find user by wallet Address" };

            if (!userBalance) {
                logger.info(`Balance does not exist for user ${userWallet}`);
                userBalance = await tx.balance.create({
                    data: {
                        amount: 0,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                        type: "solana",
                        user: {
                            connect: {
                                id: user.id,
                            },
                        },
                    },
                });

                const { err } = await Credits.createCreditRecord(
                    user.id,
                    userBalance.id,
                    amount,
                    type,
                    undefined,
                    gameId
                );
                if (err) throw err;
            }

            const newBalance = Number(userBalance.amount) + amount;

            const updatedBalance = await tx.balance.update({
                where: { id: userBalance.id },
                data: { amount: newBalance, updatedAt: new Date() },
            });

            return { err: null, updatedBalance };
        } catch (e: any) {
            return { err: e.message ?? JSON.stringify(e) };
        }
    });
};

export const updatesForDebitTransaction = async (
    userWallet: string,
    debitAmount: number,
    gameId?: number
) => {
    return await db.$transaction(async (tx) => {
        try {
            const res = await Users.findUserRecord(userWallet);
            if (res.err) throw res.err;
            const user = res.result;

            // Do some checks
            if (!user) return { err: "Could not find user" };
            if (!user.balance)
                return {
                    err: insufficientAmountError,
                };
            if (user.balance.amount < debitAmount)
                return { err: insufficientAmountError };

            // Update the balance amount and create a debit record
            const remainingBalance = Number(user.balance.amount) - debitAmount;

            const { err } = await Debits.createDebitRecord(
                user.id,
                user.balance.id,
                debitAmount,
                gameId
            );
            if (err) throw err;

            let updatedBalance = await Balances.updateBalanceById(
                user.balance.id,
                remainingBalance
            );
            if (updatedBalance.err) throw updatedBalance.err;

            return { err: null, balance: updatedBalance.result.amount };
        } catch (e: any) {
            return { err: e.message ?? JSON.stringify(e) };
        }
    });
};

export const updatesForWithdrawTransaction = async (
    userId: string,
    balanceId: string,
    userWallet: string,
    savedBalance: BigInt,
    withdrawCreditAmount: number
) => {
    return await db.$transaction(async (tx) => {
        try {
            // Check Balance
            let userBalance = await Credits.getUserBalance(userWallet);
            if (userBalance.err) throw userBalance.err;

            if (userBalance.balance < withdrawCreditAmount) {
                console.log(
                    insufficientAmountError,
                    userBalance,
                    withdrawCreditAmount
                );
                return {
                    err: insufficientAmountError,
                    withdrawCreditAmount: null,
                };
            }

            // Update the balance amount and create a debit record
            const remainingBalance =
                Number(savedBalance) - withdrawCreditAmount;

            const userHasEnough = remainingBalance > 0;

            // User does not have enough to withdraw
            if (!userHasEnough) {
                logger.warn(
                    `User does not have enough credits to withdraw`,
                    userWallet,
                    withdrawCreditAmount
                );
                return { err: "User does not have enough credits to withdraw" };
            }

            // Create the withdraw Record
            const withdrawRecord = await Withdraws.createWithdrawRecord(
                userId,
                balanceId,
                withdrawCreditAmount
            );
            if (withdrawRecord.err) throw withdrawRecord.err;

            // Update the Balance
            const { err } = await Balances.updateBalanceById(
                balanceId,
                remainingBalance
            );
            if (err) throw err;

            return {
                err: null,
                withdrawCreditAmount,
                record: withdrawRecord,
                remainingBalance,
            };
        } catch (e: any) {
            return { err: e.message ?? JSON.stringify(e) };
        }
    });
};
