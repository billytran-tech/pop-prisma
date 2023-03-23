import db from "..";

const getSumAmountByGameId = async (gameId: number) =>
    db.debit.aggregate({
        _sum: { amount: true },
        where: { gameId },
    });

export default {
    getSumAmountByGameId,
};
