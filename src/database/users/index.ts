import { UserProfile } from "@prisma/client";
import db from "..";

const createUserReacord = async (wallet: string) => {
    try {
        const result = await db.user.create({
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
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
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
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
        });
        return user ? { user } : { err: "Could not find user by wallet" };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const findUserRecord = async (userWallet: string) => {
    try {
        const result = await db.user.findFirst({
            where: { wallet: userWallet },
            include: { balance: true },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const findUserRecordWithoutBalance = async (userWallet: string) => {
    try {
        const result = await db.user.findFirst({
            where: { wallet: userWallet },
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getUserById = async (userId: string) => {
    try {
        const user = await db.user.findFirst({
            where: { id: userId },
        });
        return user ? { user } : { err: "Could not find user by id" };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getUserProfileByWallet = async (wallet: string) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
            include: { userProfile: true },
        });
        return user
            ? { user }
            : { err: "Could not find user profile by wallet" };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const updateUserProfileById = async (
    profileId: string,
    newData: UserProfile
) => {
    try {
        const profile = await db.userProfile.update({
            where: { id: profileId },
            data: newData,
        });
        return profile
            ? { profile }
            : { err: "Could not find user profile by id" };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const createAffiliate = async (userId: string, invitingUserId: string) => {
    if (userId === invitingUserId)
        return {
            err: "Could not create self inviting",
        };
    try {
        const affiliateLink = await db.affiliateLink.create({
            data: { userId, invitedUserId: invitingUserId },
        });

        return affiliateLink
            ? { link: affiliateLink }
            : { err: "Could not create inviting link" };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const removeAffiliate = async (userId: string, invitingUserId: string) => {
    if (userId === invitingUserId)
        return {
            err: "Could not exist self inviting",
        };

    try {
        const { count } = await db.affiliateLink.deleteMany({
            where: { userId, invitedUserId: invitingUserId },
        });

        return count
            ? { status: "ok" }
            : { err: "Not found the affiliate link" };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

const getAffiliatesFrom = async (userId: string) => {
    try {
        const inviteRecords = await db.affiliateLink.findMany({
            where: { userId },
        });

        return { result: inviteRecords ?? [] };
    } catch (e: any) {
        return {
            err: e.message ?? JSON.stringify(e),
        };
    }
};

const getAffiliatesTo = async (userId: string) => {
    try {
        const inviteRecords = await db.affiliateLink.findMany({
            where: { invitedUserId: userId },
        });

        return { result: inviteRecords ?? [] };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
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
