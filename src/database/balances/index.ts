import { User } from "@prisma/client";
import db from "..";

const updateBalanceById = async (balanceId: string, amount: number) => {
    return await db.balance.update({
        where: { id: balanceId },
        data: {
            amount: BigInt(Math.floor(amount)),
            updatedAt: new Date(),
        },
    });
};

const getBalanceByUserRecord = async (userRecord: User) => {
    return await db.balance.findFirst({
        where: { user: userRecord, type: "solana" },
    });
};

export default {
    getBalanceByUserRecord,
    updateBalanceById,
};
