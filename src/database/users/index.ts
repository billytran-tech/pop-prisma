import { UserProfile } from "@prisma/client";
import db from "..";

const createUserReacord = async (wallet: string) => {
    return await db.user.create({
        data: {
            wallet: wallet,
            balance: {
                create: {
                    amount: 0,
                    type: "solana",
                    updatedAt: new Date(),
                },
            },
            userProfile: {
                create: {
                    createdAt: new Date(),
                },
            },
        },
    });
};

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

const findUserRecord = async (userWallet: string) => {
    return await db.user.findFirst({
        where: { wallet: userWallet },
        include: { balance: true },
    });
};

const findUserRecordWithoutBalance = async (userWallet: string) => {
    return await db.user.findFirst({
        where: { wallet: userWallet },
    });
};

const getUserById = async (userId: string) => {
    const user = await db.user.findFirst({
        where: { id: userId },
    });
    return user ? { user } : { err: "Could not find user by id" };
};

const getUserProfileByWallet = async (wallet: string) => {
    const user = await db.user.findUnique({
        where: { wallet: wallet },
        include: { userProfile: true },
    });
    return user ? { user } : { err: "Could not find user profile by wallet" };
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

const createAffiliate = async (userId: string, invitingUserId: string) => {
    if (userId === invitingUserId)
        return {
            err: "Could not create self inviting",
        };

    const affiliateLink = await db.affiliateLink.create({
        data: { userId, invitedUserId: invitingUserId },
    });

    return affiliateLink
        ? { link: affiliateLink }
        : { err: "Could not create inviting link" };
};

const removeAffiliate = async (userId: string, invitingUserId: string) => {
    if (userId === invitingUserId)
        return {
            err: "Could not exist self inviting",
        };

    const { count } = await db.affiliateLink.deleteMany({
        where: { userId, invitedUserId: invitingUserId },
    });

    return count ? { status: "ok" } : { err: "Not found the affiliate link" };
};

const getAffiliatesFrom = async (userId: string) => {
    const inviteRecords = await db.affiliateLink.findMany({
        where: { userId },
    });

    return inviteRecords ?? [];
};

const getAffiliatesTo = async (userId: string) => {
    const inviteRecords = await db.affiliateLink.findMany({
        where: { invitedUserId: userId },
    });

    return inviteRecords ?? [];
};

export default {
    createAffiliate,
    createUserReacord,
    findUserRecord,
    findUserRecordWithoutBalance,
    getAffiliatesFrom,
    getAffiliatesTo,
    getUserByWallet,
    getUserById,
    getUserProfileByWallet,
    setHandleForUser,
    updateUserProfileById,
    removeAffiliate,
};
