import { User } from "@prisma/client";
import logger from "loglevel";

import db from "..";
import Balances from "../balances";
import Users from "../users";

const createCreditRecord = async (
    userId: string,
    balanceId: string,
    amount: number,
    type: string,
    txSig?: string,
    gameId?: number
) => {
    try {
        const result = await db.credit.create({
            data: {
                amount,
                user: { connect: { id: userId } },
                balance: { connect: { id: balanceId } },
                type,
                txSignature: txSig,
                game: { connect: { id: gameId } },
            },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};
const setPendingAsConfirmed = async (creditId: string) => {
    try {
        const result = await db.credit.update({
            where: { id: creditId },
            data: { confirmed: true, updatedAt: new Date() },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

// Get the credit balance for a user
// Right now since we're only dealing with solan, the type will always be sol
const getUserBalance = async (userWallet: string) => {
    logger.info(`Fetching credit balance for ${userWallet}`);

    try {
        const userRecord = await Users.findUserRecordWithoutBalance(userWallet);

        if (userRecord.err)
            throw `Could not find user Record for ${userWallet}`;

        const creditBalance = await Balances.getBalanceByUserRecord(
            userRecord.result
        );
        if (creditBalance.err)
            throw `Could not get credit balance for ${userWallet}`;

        if (!creditBalance.result) {
            logger.warn("No Balance exists for", userWallet);
            return { balance: 0 }; // Record hasn't been created yet?
        }

        return { balance: creditBalance.result.amount };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getUserCreditsById = async (
    userId: string,
    type: string,
    take: number
) => {
    try {
        const result = await db.credit.findMany({
            where: { userId: userId, type },
            orderBy: { createdAt: "desc" },
            take: take,
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify };
    }
};

const getUserCredits = async (user: User, take: number) => {
    try {
        const result = await db.credit.findMany({
            where: { user },
            orderBy: { createdAt: "desc" },
            take: take,
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

export default {
    createCreditRecord,
    getUserBalance,
    getUserCredits,
    getUserCreditsById,
    setPendingAsConfirmed,
};
