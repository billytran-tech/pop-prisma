import db from "..";

const createWithdrawRecord = async (
    userId: string,
    balanceId: string,
    withdrawCreditAmount: number
) => {
    try {
        const result = await db.withdraw.create({
            data: {
                amount: BigInt(Math.floor(withdrawCreditAmount)),
                // amount: { set: withdrawCreditAmount },
                user: { connect: { id: userId } },
                balance: { connect: { id: balanceId } },
            },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const updateWithdrawById = async (
    withdrawId: string,
    txSig: string,
    confirmed?: boolean
) => {
    try {
        const result = await db.withdraw.update({
            where: { id: withdrawId },
            data: { txSignature: txSig, updatedAt: new Date(), confirmed },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

export default {
    createWithdrawRecord,
    updateWithdrawById,
};
