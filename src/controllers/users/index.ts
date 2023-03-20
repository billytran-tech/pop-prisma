import { PublicKey } from "@solana/web3.js";
import { Response } from "express";

import Users from "../../popGame/users";
import AuthService from "../../popGame/auth";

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
            chatHandle: user?.user?.name || wallet.toBase58(),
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
            chatHandle: user?.user?.name || wallet.toBase58(),
            wallet: user?.user?.wallet,
            userProfile: user?.user?.userProfile,
        },
    });
};

/// Get Query: ?wallet=<wallet>
const getProfileByWallet = async (req: any, res: Response) => {
    const { wallet } = req.query;
    const userProfile = await Users.getUserProfileByWallet(wallet);

    if (userProfile.err) {
        return res.status(404).json({
            err: userProfile.err,
        });
    }

    return res.status(200).json({
        userProfile,
    });
};

/// Get Query: ?name=<username>
const getProfileByUserName = async (req: any, res: Response) => {
    const { name } = req.query;
    const userProfile = await Users.getUserProfileByUserName(name);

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
    affiliateCode?: string
}
**/
const createMyProfile = async (req: any, res: Response) => {
    let { name, discord, twitter, affiliateCode } = req.body;
    const wallet = new PublicKey(req.wallet);
    console.log('Signup', name, discord, twitter, affiliateCode, wallet.toBase58());
    const user = await Users.getUserProfileByWallet(wallet.toBase58());

    if (!user) {
        return res.status(404).json("Not found the user profile");
    }

    if (discord) {
        const discordRes = await AuthService.getDiscordInfoByToken(discord);
        if (!discordRes.err) {
            discord = discordRes.userName;
        }
    }

    await Users.setNameForUser(wallet.toBase58(), name);

    const profile = await Users.updateUserProfileById(
        user?.user?.userProfile?.id,
        {
            ...user?.user?.userProfile,
            discord,
            twitter,
        }
    );

    if (profile.err) {
        return res.status(500).json(profile.err);
    }

    if (affiliateCode) {
        const invitingUserProfile = await Users.getUserProfileByUserName(
            affiliateCode
        );

        if (invitingUserProfile.err) {
            return res.status(500).json(invitingUserProfile.err);
        }

        const link = await Users.createAffiliate(
            user?.user?.id,
            invitingUserProfile.user.id
        );

        if (link.err) {
            res.status(500).json(link.err);
            return;
        }
    }

    return res.status(200).json({
        user: {
            chatHandle: user?.user?.name || wallet.toBase58(),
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
            chatHandle: user?.user?.name || wallet.toBase58(),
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
            chatHandle: user?.user?.name || wallet.toBase58(),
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
    getProfileByWallet,
    getProfileByUserName,
    getUserInvitesFrom,
    getUserInvitesTo,
    updateMyProfile,
    removeUserInvitation,
};
