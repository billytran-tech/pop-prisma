import { PublicKey } from "@solana/web3.js";
import { Response } from "express";

import AuthService from "../../popGame/auth";
import Users from "../../database/users";

const findMe = async (req: any, res: Response) => {
    if (!req.wallet) {
        return res.status(400).json({ err: "Invalid auth token" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUserProfileByWallet(wallet.toBase58());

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
                chatHandle: user?.user?.userProfile?.name || wallet.toBase58(),
                wallet: user?.user?.wallet,
            },
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

const getMyProfile = async (req: any, res: Response) => {
    if (!req.wallet) {
        return res.status(400).json({ err: "Invalid auth token" });
    }

    try {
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
                chatHandle: user?.user.userProfile?.name || wallet.toBase58(),
                wallet: user?.user?.wallet,
                userProfile: user?.user?.userProfile,
            },
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/// Get Query: ?wallet=<wallet>
const getProfileByWallet = async (req: any, res: Response) => {
    const { wallet } = req.query;
    if (!wallet) {
        return res.status(400).json({ err: "wallet query not provided" });
    }

    try {
        const userProfile = await Users.getUserProfileByWallet(wallet);

        if (userProfile.err) {
            return res.status(404).json(userProfile);
        }

        return res.status(200).json({
            userProfile,
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/// Get Query: ?name=<username>
const getProfileByUserName = async (req: any, res: Response) => {
    const { name } = req.query;
    if (!name) {
        return res.status(400).json({ err: "name query not provided" });
    }

    try {
        const userProfile = await Users.getUserProfileByUserName(name);

        if (userProfile.err) {
            return res.status(404).json({
                err: userProfile.err,
            });
        }

        return res.status(200).json({
            userProfile,
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/** Sample body input
{
    discord?: string
    twitter?: string
    affiliateCode?: string
}
**/
const createMyProfile = async (req: any, res: Response) => {
    if (!req.wallet) {
        return res.status(400).json({ err: "Invalid auth token" });
    }

    let { name, discord, twitter, affiliateCode } = req.body;
    if (!name) {
        return res.status(400).json({ err: "name value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUserByWallet(wallet.toBase58());

        if (!user) {
            return res.status(404).json({ err: "Not found the user profile" });
        }

        if (discord) {
            const discordRes = await AuthService.getDiscordInfoByToken(discord);
            if (!discordRes.err) {
                discord = discordRes.userName;
            }
        }

        const profile = await Users.createUserProfile({
            userId: user?.user?.id,
            name,
            discord,
            twitter,
        });

        if (profile.err) {
            return res.status(500).json(profile);
        }

        if (affiliateCode) {
            const invitingUserProfile = await Users.getUserProfileByUserName(
                affiliateCode
            );

            if (invitingUserProfile.err) {
                return res.status(500).json(invitingUserProfile);
            }

            const link = await Users.createAffiliate(
                user?.user?.id,
                invitingUserProfile.profile.userId
            );

            if (link.err) {
                res.status(500).json(link);
                return;
            }
        }

        return res.status(200).json({
            user: {
                chatHandle: profile?.profile.name || wallet.toBase58(),
                wallet: user?.user?.wallet,
                userProfile: profile?.profile,
                affiliateCode,
            },
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};
/// TODO: currently made only one name updates
/// may need to add other fields too
const updateMyProfile = async (req: any, res: Response) => {
    if (!req.wallet) {
        return res.status(400).json({ err: "Invalid auth token" });
    }

    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ err: "name value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUserProfileByWallet(wallet.toBase58());

        if (!user) {
            return res.status(404).json({ err: "Not found the user profile" });
        }

        const profile = await Users.updateUserProfileById(
            user?.user?.userProfile?.id,
            {
                ...user?.user?.userProfile,
                name,
            }
        );

        return res.status(200).json({
            user: {
                chatHandle: user?.user?.userProfile.name || wallet.toBase58(),
                wallet: user?.user?.wallet,
                userProfile: profile?.profile,
            },
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/** Sample body input
 * {
 *  "inviteTo": <userId>
 * }
 * **/
const createUserInvitation = async (req: any, res: Response) => {
    if (!req.wallet) {
        return res.status(400).json({ err: "Invalid auth token" });
    }

    const inviteUserId = req.body.inviteTo;

    if (!inviteUserId) {
        return res.status(400).json({ err: "inviteTo value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUserProfileByWallet(wallet.toBase58());
        if (user.err) {
            return res.status(404).json(user);
        }

        const inviteUser = await Users.getUserById(inviteUserId);
        if (inviteUser.err) {
            return res.status(404).json(inviteUser);
        }

        const link = await Users.createAffiliate(user?.user?.id, inviteUserId);

        if (link.err) {
            res.status(500).json(link);
            return;
        }

        return res.status(200).json({
            user: {
                chatHandle: user?.user?.userProfile.name || wallet.toBase58(),
                wallet: user?.user?.wallet,
                userProfile: user?.user?.userProfile,
                newAffiliateLink: link.link,
            },
        });
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/** Sample body input
 * {
 *  "inviteTo": <userId>
 * }
 * **/
const removeUserInvitation = async (req: any, res: Response) => {
    if (!req.wallet) {
        return res.status(400).json({ err: "Invalid auth token" });
    }

    const inviteUserId = req.body.inviteTo;

    if (!inviteUserId) {
        return res.status(400).json({ err: "inviteTo value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUserProfileByWallet(wallet.toBase58());
        if (user.err) {
            return res.status(404).json(user);
        }

        const inviteUser = await Users.getUserById(inviteUserId);
        if (inviteUser.err) {
            return res.status(404).json(inviteUser);
        }

        const status = await Users.removeAffiliate(
            user?.user?.id,
            inviteUserId
        );

        if (status.err) {
            res.status(500).json(status);
            return;
        }

        return res.status(200).json(status);
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/** Sample body input
 * {
 *  "wallet": <wallet address>
 * }
 * **/
const getUserInvitesFrom = async (req: any, res: Response) => {
    const { wallet } = req.query;
    if (!wallet) {
        return res.status(400).json({ err: "wallet query not provided" });
    }

    try {
        const wallet = new PublicKey(req.query.wallet);
        const user = await Users.getUserProfileByWallet(wallet.toBase58());
        if (user.err) {
            return res.status(404).json(user);
        }

        const invites = await Users.getAffiliatesFrom(user?.user?.id);

        return res.status(200).json(invites);
    } catch (e) {
        return res.status(500).json({ err: e });
    }
};

/** Sample body input
 * {
 *  "wallet": <wallet address>
 * }
 * **/
const getUserInvitesTo = async (req: any, res: Response) => {
    const { wallet } = req.query;
    if (!wallet) {
        return res.status(400).json({ err: "wallet query not provided" });
    }

    try {
        const wallet = new PublicKey(req.query.wallet);
        const user = await Users.getUserProfileByWallet(wallet.toBase58());
        if (user.err) {
            return res.status(404).json(user);
        }

        const invites = await Users.getAffiliatesTo(user?.user?.id);

        return res.status(200).json(invites);
    } catch (e) {
        return res.status(500).json({ err: e });
    }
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
