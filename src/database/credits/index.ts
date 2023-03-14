import db from "..";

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

export default {
    createCreditRecord,
    setPendingAsConfirmed,
};
