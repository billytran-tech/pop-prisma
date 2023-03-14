import { UserProfile } from "@prisma/client";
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
    const user = await db.user.findUnique({
        where: { wallet: wallet },
    });
    return user ? { user } : { err: "Could not find user by wallet" };
};

const getUserProfileByWallet = async (wallet: string) => {
    const user = await db.user.findUnique({
        where: { wallet: wallet },
        include: { userProfile: true },
    });
    return user ? { user } : { err: "Could not find user by wallet" };
};

const updateUserProfileById = async (
    profileId: string,
    newData: UserProfile
) => {
    const profile = await db.userProfile.update({
        where: { id: profileId },
        data: newData,
    });
    return profile ? { profile } : { err: "Could not find user profile by id" };
};

export default {
    getUserByWallet,
    getUserProfileByWallet,
    setHandleForUser,
    updateUserProfileById,
};
