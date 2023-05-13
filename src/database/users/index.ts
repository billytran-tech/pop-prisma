import { UserProfile } from "@prisma/client";
import db from "..";
import { logger } from "../../logger";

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
        logger.error(e);
        return { err: "Could not change handle for user", details: e.message };
    }
};

const updatePurchasedStatus = async (wallet: string, purchasedBalloonsCount: number, balloonPrice: number) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
            include: { userProfile: true },
        });

        if (!user?.userProfile) return { err: "Could not find user profile by wallet" };

        const updatedUser = await db.userProfile.update({
            where: { userId: user.id },
            data: {
                balloonsBought: user.userProfile.balloonsBought + purchasedBalloonsCount,
                experience: Math.floor((user.userProfile.balloonsBought + purchasedBalloonsCount) / 100),
                totalSolWagered: user.userProfile.totalSolWagered + BigInt(purchasedBalloonsCount) * BigInt(balloonPrice),
            },
        });

        return {
            userWallet: wallet,
            experience: updatedUser.experience,
            balloonsBought: updatedUser.balloonsBought,
            totalSolWagered: updatedUser.totalSolWagered,
            userId: updatedUser.userId,
        };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not update balloon purchased status for player", details: e.message };
    }
};

const updateWinnerStatus = async (wallet: string, wonSolAmount: number) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
            include: { userProfile: true },
        });

        if (!user?.userProfile) return { err: "Could not find user profile by wallet" };

        const updatedUser = await db.userProfile.update({
            where: { userId: user.id },
            data: {
                totalSolWon: (user.userProfile.totalSolWon ?? BigInt(0)) + BigInt(wonSolAmount),
                gamesWon: user.userProfile.gamesWon + 1,
            },
        });

        return {
            userWallet: wallet,
            totalSolWon: updatedUser.totalSolWon,
            gamesWon: updatedUser.gamesWon,
            userId: updatedUser.userId,
        };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not update total SOL won amount for winner", details: e.message };
    }
};

const updateAffiliateWinnerStatus = async (wallet: string, affiliateSolAmount: number) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
            include: { userProfile: true },
        });

        if (!user?.userProfile) return { err: "Could not find user profile by wallet" };

        const updatedUser = await db.userProfile.update({
            where: { userId: user.id },
            data: {
                rakePaid: (user.userProfile.rakePaid ?? BigInt(0)) + BigInt(affiliateSolAmount),
            },
        });

        return {
            userWallet: wallet,
            rakePaid: updatedUser.rakePaid,
            userId: updatedUser.userId,
        };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not update rake paid amount for affiliate winner", details: e.message };
    }
};

const getUser = async (wallet: string | undefined = undefined, name: string | undefined = undefined, userId: string | undefined = undefined) => {
    try {
        if (wallet) {
            const user = await db.user.findUnique({
                where: { wallet: wallet },
                include: { userProfile: true },
            });
            return user ? { user } : { err: "Could not find user!" };
        } else if (name) {
            const profile = await db.userProfile.findUnique({
                where: { name: name },
            });
            return profile ? { profile } : { err: "Could not find user!" };
        } else if (userId) {
            const user = await db.user.findUnique({
                where: { id: userId },
                include: { userProfile: true },
            });
            return user ? { user } : { err: "Could not find user!" };
        }
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not find user!", details: e.message };
    }
};

const getUsers = async (usersPerPage: number | undefined = undefined, pageIndex: number | undefined = undefined, board: number | undefined = undefined) => {
    try {
        let users: any[];
        if (usersPerPage !== undefined && pageIndex !== undefined && board !== undefined) {
            const fields = ["totalSolWon", "balloonsBought", "gamesWon", "totalSolWagered"];
            if (board >= fields.length) board = 0;
            users = await db.user.findMany({
                include: { userProfile: true, balance: true },
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    userProfile: {
                        [fields[board]]: "desc",
                    },
                },
            });
        } else {
            users = await db.user.findMany({
                include: { balance: true, userProfile: true },
            });
        }
        return { users };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not find users!", details: e.message };
    }
};

const createUser = async (wallet: string) => {
    try {
        await db.user.create({
            data: {
                wallet: wallet,
                balance: {
                    create: {
                        amount: 0,
                        type: "solana",
                        updatedAt: new Date(),
                    },
                },
            },
        });
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not create user!", details: e.message };
    }
};

const createUserProfile = async (newData: { userId: string; name: string; discord?: string; twitter?: string }) => {
    try {
        const profile = await db.userProfile.create({
            data: {
                userId: newData.userId,
                name: newData.name,
                discord: newData.discord,
                twitter: newData.twitter,
            },
        });
        return profile ? { profile } : { err: "Could not create user profile" };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not create a profile!", details: e.message };
    }
};

const updateUserProfileById = async (profileId: string, newData: UserProfile) => {
    try {
        const profile = await db.userProfile.update({
            where: { id: profileId },
            data: newData,
        });
        return profile ? { profile } : { err: "Could not find user profile by id" };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not update profile", details: e.message };
    }
};

const createAffiliate = async (userId: string, invitedUserId: string) => {
    try {
        if (userId === invitedUserId)
            return {
                err: "Could not create self inviting",
            };

        const affiliateLink = await db.affiliateLink.create({
            data: { userId, invitedUserId },
        });

        return affiliateLink ? { link: affiliateLink } : { err: "Could not create inviting link" };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not create an affiliate link", details: e.message };
    }
};

const removeAffiliate = async (userId: string, invitingUserId: string) => {
    try {
        if (userId === invitingUserId)
            return {
                err: "Could not exist self inviting",
            };

        const { count } = await db.affiliateLink.deleteMany({
            where: { userId, invitedUserId: invitingUserId },
        });

        return count ? { status: "ok" } : { err: "Not found the affiliate link" };
    } catch (e: any) {
        logger.error(e);
        return { err: "Could not remove the affiliate", details: e.message };
    }
};

const getAffiliatesFrom = async (userId: string) => {
    try {
        const inviteRecords = await db.affiliateLink.findMany({
            where: { userId },
        });

        return { inviteRecords: inviteRecords ?? [] };
    } catch (e: any) {
        logger.error(e);
        return { err: `Could not get affiliates from ${userId}`, details: e.message };
    }
};

const getAffiliatesTo = async (userId: string) => {
    try {
        const inviteRecords = await db.affiliateLink.findMany({
            where: { invitedUserId: userId },
        });

        return { inviteRecords: inviteRecords ?? [] };
    } catch (e: any) {
        logger.error(e);
        return { err: `Could not get affiliates to ${userId}`, details: e.message };
    }
};

const getAffiliateUserByWallet = async (wallet: string) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
            include: { userProfile: true, Affiliating: true },
        });
        if (!user) return { err: "Could not find user profile by wallet" };

        if (!user.Affiliating.length) return { err: "No affiliated user" };

        const affiliatedUser = await db.user.findUnique({
            where: { id: user.Affiliating[0].invitedUserId },
        });

        return affiliatedUser ? { affiliatedUser } : { err: "Not found affiliate user from id" };
    } catch (e: any) {
        logger.error(e);
        return { err: `Could not find user who invited ${wallet}`, details: e.message };
    }
};

const getAffiliatedUsersByWallet = async (wallet: string) => {
    try {
        const user = await db.user.findUnique({
            where: { wallet: wallet },
            include: { userProfile: true, Affiliating: true },
        });
        if (!user) return { err: "Could not find user profile by wallet" };

        if (!user.Affiliating.length) return { err: "No affiliated user" };

        const affiliatedUsers = await db.user.findMany({
            where: { id: { in: user.Affiliating.map(affiliatedUser => affiliatedUser.invitedUserId) } },
        });

        return affiliatedUsers ? { affiliatedUsers } : { err: "Not found affiliate user from id" };
    } catch (e: any) {
        logger.error(e);
        return { err: `Could not find users invited by ${wallet}`, details: e.message };
    }
};

export default {
    createAffiliate,
    getAffiliatesFrom,
    getAffiliatesTo,
    getAffiliateUserByWallet,
    getAffiliatedUsersByWallet,
    getUser,
    getUsers,
    createUser,
    createUserProfile,
    updateAffiliateWinnerStatus,
    updatePurchasedStatus,
    updateUserName,
    updateUserProfileById,
    updateWinnerStatus,
    removeAffiliate,
};
