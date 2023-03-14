import db from "..";

const createWithdrawRecord = async (
    userId: string,
    balanceId: string,
    withdrawCreditAmount: number
) => {
    return await db.withdraw.create({
        data: {
            amount: BigInt(Math.floor(withdrawCreditAmount)),
            // amount: { set: withdrawCreditAmount },
            user: { connect: { id: userId } },
            balance: { connect: { id: balanceId } },
        },
    });
};

const updateWithdrawById = async (
    withdrawId: string,
    txSig: string,
    confirmed?: boolean
) => {
    return await db.withdraw.update({
        where: { id: withdrawId },
        data: { txSignature: txSig, updatedAt: new Date(), confirmed },
    });
};

export default {
    createWithdrawRecord,
    updateWithdrawById,
};
