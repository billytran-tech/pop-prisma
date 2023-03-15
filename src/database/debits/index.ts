import { User } from "@prisma/client";
import db from "..";

const getSumAmountByGameId = async (gameId?: number) => {
    return await db.debit.aggregate({
        _sum: { amount: true },
        where: { gameId: gameId },
    });
};

const createDebitRecord = async (
    userId: string,
    userBalanceId: string,
    debitAmount: number,
    gameId?: number
) => {
    return await db.debit.create({
        data: {
            amount: BigInt(Math.floor(debitAmount)),
            user: {
                connect: { id: userId },
            },
            balance: {
                connect: { id: userBalanceId },
            },
            ...((gameId == 0 || gameId) && {
                game: {
                    connect: { id: gameId },
                },
            }),
        },
    });
};

const getUserDebitsById = async (userId: string, take: number) => {
    return await db.debit.findMany({
        where: { userId: userId },
        orderBy: { createdAt: "desc" },
        take: take,
    });
};

const getUserDebits = async (user: User, take: number) => {
    return await db.debit.findMany({
        where: { user },
        orderBy: { createdAt: "desc" },
        take: take,
    });
};

export default {
    createDebitRecord,
    getSumAmountByGameId,
    getUserDebits,
    getUserDebitsById,
};
