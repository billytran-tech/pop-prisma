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

export default {
    createDebitRecord,
    getSumAmountByGameId,
};
