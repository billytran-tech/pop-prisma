import { UserProfile } from "@prisma/client";

import db from "..";

const updateUserName = async (wallet: string, name: string) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
        });
        const updatedUser = await db.userProfile.update({
            where: { userId: user.id },
            data: {
                name,
            },
        });

        return {
            userWallet: wallet,
            handle: updatedUser.name,
            userId: updatedUser.userId,
        };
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

const getUserById = async (userId: string) => {
    const user = await db.user.findFirst({
        where: { id: userId },
    });
    return user ? { user } : { err: "Could not find user by id" };
};

const getUserProfileByUserName = async (name: string) => {
    const profile = await db.userProfile.findUnique({
        where: { name },
    });
    return profile
        ? { profile }
        : { err: "Could not find user profile by name" };
};

const getUserProfileByWallet = async (wallet: string) => {
    const user = await db.user.findUnique({
        where: { wallet: wallet },
        include: { userProfile: true },
    });
    return user ? { user } : { err: "Could not find user profile by wallet" };
};

const getUserProfileById = async (userId: string) => {
    const userProfile = await db.userProfile.findUnique({
        where: { userId },
    });
    return userProfile
        ? { userProfile }
        : { err: "Could not find user profile by user id" };
};

const getAllUsers = async () => {
    const users = await db.user.findMany({
        include: { balance: true, userProfile: true },
    });

    return users;
};

const createUserProfile = async (newData: {
    userId: string;
    name: string;
    discord?: string;
    twitter?: string;
}) => {
    const profile = await db.userProfile.create({
        data: {
            userId: newData.userId,
            name: newData.name,
            discord: newData.discord,
            twitter: newData.twitter,
        },
    });
    return profile ? { profile } : { err: "Could not create user profile" };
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

const getAffiliateUserByWallet = async (wallet: string) => {
    const user = await db.user.findUnique({
        where: { wallet: wallet },
        include: { userProfile: true, Affiliating: true },
    });
    if (!user) return { err: "Could not find user profile by wallet" };

    if (!user.Affiliating.length) return { err: "No affiliated user" };

    const affiliatedUser = await db.user.findUnique({
        where: { id: user.Affiliating[0].invitedUserId },
    });

    return affiliatedUser
        ? { affiliatedUser }
        : { err: "Not found affiliate user from id" };
};

const getAffiliatesTo = async (userId: string) => {
    const inviteRecords = await db.affiliateLink.findMany({
        where: { invitedUserId: userId },
    });

    return inviteRecords ?? [];
};

export default {
    createAffiliate,
    getAffiliatesFrom,
    getAffiliatesTo,
    getAffiliateUserByWallet,
    getUserByWallet,
    getUserById,
    getUserProfileByUserName,
    getUserProfileById,
    getUserProfileByWallet,
    getAllUsers,
    createUserProfile,
    updateUserName,
    updateUserProfileById,
    removeAffiliate,
};
