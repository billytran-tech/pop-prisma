import { PublicKey } from "@solana/web3.js";
import { Response } from "express";

import Users from "../../popGame/users";

const findMe = async (req: any, res: Response) => {
    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserByWallet(wallet.toBase58());

    // Hopefully fix user bit
    if (!user) {
        return res.status(200).json({
            user: {
                chatHandle: wallet?.toBase58(),
                wallet: wallet,
            },
        });
    }

    return res.status(200).json({
        user: {
            chatHandle: user?.user?.handle || wallet.toBase58(),
            wallet: user?.user?.wallet,
        },
    });
};

const getMyProfile = async (req: any, res: Response) => {
    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());

    if (!user) {
        return res.status(200).json({
            user: {
                chatHandle: wallet?.toBase58(),
                wallet: wallet,
                userProfile: {},
            },
        });
    }

    return res.status(200).json({
        user: {
            chatHandle: user?.user?.handle || wallet.toBase58(),
            wallet: user?.user?.wallet,
            userProfile: user?.user?.userProfile,
        },
    });
};

/// Get Query: ?userId=<id>
const getProfileById = async (req: any, res: Response) => {
    const { userId } = req.query;
    const userProfile = await Users.getUserProfileById(userId);

    if (userProfile.err) {
        return res.status(404).json({
            err: userProfile.err,
        });
    }

    return res.status(200).json({
        userProfile,
    });
};

/// Get Query: ?personalCode=<code>
const getProfileByPersonalCode = async (req: any, res: Response) => {
    const { personalCode } = req.query;
    const userProfile = await Users.getUserProfileByPersonalCode(personalCode);

    if (userProfile.err) {
        return res.status(404).json({
            err: userProfile.err,
        });
    }

    return res.status(200).json({
        userProfile,
    });
};

/** Sample body input
{
    discord?: string
    twitter?: string
    personalCode?: string
    affiliateCode?: string
}
**/
const createMyProfile = async (req: any, res: Response) => {
    const { discord, twitter, personalCode, affiliateCode } = req.body;
    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());

    if (!user) {
        return res.status(404).json("Not found the user profile");
    }

    const profile = await Users.updateUserProfileById(
        user?.user?.userProfile?.id,
        {
            ...user?.user?.userProfile,
            discord,
            twitter,
            personalCode,
        }
    );

    if (profile.err) {
        return res.status(500).json(profile.err);
    }

    if (affiliateCode) {
        const invitingUserProfile = await Users.getUserProfileByPersonalCode(
            affiliateCode
        );

        if (invitingUserProfile.err) {
            return res.status(500).json(invitingUserProfile.err);
        }

        const link = await Users.createAffiliate(
            user?.user?.id,
            invitingUserProfile.userProfile.userId
        );

        if (link.err) {
            res.status(500).json(link.err);
            return;
        }
    }

    return res.status(200).json({
        user: {
            chatHandle: user?.user?.handle || wallet.toBase58(),
            wallet: user?.user?.wallet,
            userProfile: profile?.profile,
            affiliateCode,
        },
    });
};
/// TODO: currently made only one endpoints which can update all fields
/// may need to divide into separatly
/** Sample body input
{
    "experience": 100,
    "balloonsBought": 2,
    "rakePaid": "200000000",  //--> the sol values should be bigint
    "totalSolWagered": "200000000",  //--> the sol values should be bigint
    "gamesWon": 1,
    "totalSolWon": "130000000"  //--> the sol values should be bigint
}
**/
const updateMyProfile = async (req: any, res: Response) => {
    const newProfile = req.body;
    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());

    if (!user) {
        return res.status(404).json("Not found the user profile");
    }

    const profile = await Users.updateUserProfileById(
        user?.user?.userProfile?.id,
        {
            ...newProfile,
            rakePaid: BigInt(newProfile.rakePaid),
            totalSolWagered: BigInt(newProfile.totalSolWagered),
            totalSolWon: BigInt(newProfile.totalSolWon),
        }
    );

    return res.status(200).json({
        user: {
            chatHandle: user?.user?.handle || wallet.toBase58(),
            wallet: user?.user?.wallet,
            userProfile: profile?.profile,
        },
    });
};

/** Sample body input
 * {
 *  "inviteTo": <userId>
 * }
 * **/
const createUserInvitation = async (req: any, res: Response) => {
    const inviteUserId = req.body.inviteTo;

    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());
    if (!user) {
        return res.status(404).json("Not found the user wallet");
    }

    const inviteUser = await Users.getUserById(inviteUserId);
    if (!inviteUser) {
        return res.status(404).json("Not found the inviting user id");
    }

    const link = await Users.createAffiliate(user?.user?.id, inviteUserId);

    if (!link?.link) {
        res.status(500).json(link.err);
        return;
    }

    return res.status(200).json({
        user: {
            chatHandle: user?.user?.handle || wallet.toBase58(),
            wallet: user?.user?.wallet,
            userProfile: user?.user?.userProfile,
            newAffiliateLink: link.link,
        },
    });
};

/** Sample body input
 * {
 *  "inviteTo": <userId>
 * }
 * **/
const removeUserInvitation = async (req: any, res: Response) => {
    const inviteUserId = req.body.inviteTo;

    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());
    if (!user) {
        return res.status(404).json("Not found the user wallet");
    }

    const inviteUser = await Users.getUserById(inviteUserId);
    if (!inviteUser) {
        return res.status(404).json("Not found the inviting user id");
    }

    const status = await Users.removeAffiliate(user?.user?.id, inviteUserId);

    if (!status?.status) {
        res.status(500).json(status.err);
        return;
    }

    return res.status(200).json(status);
};

/** Sample body input
 * {
 *  "wallet": <wallet address>
 * }
 * **/
const getUserInvitesFrom = async (req: any, res: Response) => {
    const wallet = new PublicKey(req.body.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());
    if (!user) {
        return res.status(404).json("Not found the user wallet");
    }

    const invites = await Users.getAffiliatesFrom(user?.user?.id);

    return res.status(200).json(invites);
};

/** Sample body input
 * {
 *  "wallet": <wallet address>
 * }
 * **/
const getUserInvitesTo = async (req: any, res: Response) => {
    const wallet = new PublicKey(req.body.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());
    if (!user) {
        return res.status(404).json("Not found the user wallet");
    }

    const invites = await Users.getAffiliatesTo(user?.user?.id);

    return res.status(200).json(invites);
};

export default {
    createUserInvitation,
    createMyProfile,
    findMe,
    getMyProfile,
    getProfileById,
    getProfileByPersonalCode,
    getUserInvitesFrom,
    getUserInvitesTo,
    updateMyProfile,
    removeUserInvitation,
};
