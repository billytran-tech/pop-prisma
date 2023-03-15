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
    return await db.credit.create({
        data: {
            amount,
            user: { connect: { id: userId } },
            balance: { connect: { id: balanceId } },
            type,
            txSignature: txSig,
            game: { connect: { id: gameId } },
        },
    });
};
const setPendingAsConfirmed = async (creditId: string) => {
    return await db.credit.update({
        where: { id: creditId },
        data: { confirmed: true, updatedAt: new Date() },
    });
};

// Get the credit balance for a user
// Right now since we're only dealing with solan, the type will always be sol
const getUserBalance = async (userWallet: string) => {
    logger.info(`Fetching credit balance for ${userWallet}`);

    const userRecord = await Users.findUserRecordWithoutBalance(userWallet);

    if (!userRecord)
        return { err: `Could not find user Record for ${userWallet}` };

    const creditBalance = await Balances.getBalanceByUserRecord(userRecord);

    if (!creditBalance) {
        logger.warn("No Balance exists for", userWallet);
        return { balance: 0 }; // Record hasn't been created yet?
    }

    return { balance: creditBalance.amount };
};

const getUserCreditsById = async (
    userId: string,
    type: string,
    take: number
) => {
    return await db.credit.findMany({
        where: { userId: userId, type },
        orderBy: { createdAt: "desc" },
        take: take,
    });
};

const getUserCredits = async (user: User, take: number) => {
    return await db.credit.findMany({
        where: { user },
        orderBy: { createdAt: "desc" },
        take: take,
    });
};

export default {
    createCreditRecord,
    getUserBalance,
    getUserCredits,
    getUserCreditsById,
    setPendingAsConfirmed,
};
