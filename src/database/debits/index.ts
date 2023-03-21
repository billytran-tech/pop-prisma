import { User } from "@prisma/client";
import db from "..";

const getSumAmountByGameId = async (gameId?: number) => {
    try {
        const result = await db.debit.aggregate({
            _sum: { amount: true },
            where: { gameId: gameId },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const createDebitRecord = async (
    userId: string,
    userBalanceId: string,
    debitAmount: number,
    gameId?: number
) => {
    try {
        const result = await db.debit.create({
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
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getUserDebitsById = async (userId: string, take: number) => {
    try {
        const result = await db.debit.findMany({
            where: { userId: userId },
            orderBy: { createdAt: "desc" },
            take: take,
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getUserDebits = async (user: User, take: number) => {
    try {
        const result = await db.debit.findMany({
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
    createDebitRecord,
    getSumAmountByGameId,
    getUserDebits,
    getUserDebitsById,
};
