import db from "../db";

const setHandleForUser = async (wallet: string, handle: string) => {
    try {
        const updatedUser = await db.user.update({
            where: { wallet: wallet },
            data: { handle },
        });

        return { userWallet: wallet, handle: updatedUser.handle };
    } catch (e: any) {
        return { err: "Could not change handle for user", details: e.message };
    }
};

const getUserByWallet = async (wallet: string) => {
    const user = await db.user.findUnique({ where: { wallet: wallet } });

    return user ? { user } : { err: "Could not find user by wallet" };
};

export default {
    setHandleForUser,
    getUserByWallet,
};
