import { User } from "@prisma/client";
import db from "..";

const updateBalanceById = async (balanceId: string, amount: number) => {
    try {
        const result = await db.balance.update({
            where: { id: balanceId },
            data: {
                amount: BigInt(Math.floor(amount)),
                updatedAt: new Date(),
            },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getBalanceByUserRecord = async (userRecord: User) => {
    try {
        const result = await db.balance.findFirst({
            where: { user: userRecord, type: "solana" },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

export default {
    getBalanceByUserRecord,
    updateBalanceById,
};
