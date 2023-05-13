import { PublicKey } from "@solana/web3.js";
import { Response } from "express";
import { logger } from "../../logger";
import AuthService from "../../popGame/auth";
import Users from "../../database/users";

const getUser = async (req: any, res: Response) => {
    const { wallet, name, userId } = req.query;
    if (!wallet && !name && !userId) {
        return res.status(400).json({ err: "Invalid params" });
    }
    try {
        const user = await Users.getUser(wallet, name, userId);
        if (name) {
            if (user.err) {
                return res.status(404).json({
                    err: user.err,
                });
            } else {
                return res.status(200).json(user);
            }
        } else {
            return res.status(200).json(user);
        }
    } catch (e) {
        logger.error(`- @ getUser: ${e}`);
        return res.status(500).json({ err: e });
    }
};

const getUsers = async (req: any, res: Response) => {
    const { usersPerPage, pageIndex, board } = req.query;
    try {
        const users = await Users.getUsers(usersPerPage, pageIndex, board);
        if (users.err) {
            return res.status(500).json({ err: users.err });
        }

        const userlist = users.users.map(user => {
            return {
                name: user.userProfile?.name,
                balance: user.balance?.amount,
                wallet: user.wallet,
                solWon: user.userProfile?.totalSolWon,
                balloonPurchased: user.userProfile?.balloonsBought,
                gameWon: user.userProfile?.gamesWon,
                totalSolWagered: user.userProfile?.totalSolWagered,
            };
        });

        let count = userlist.length;
        if (usersPerPage !== undefined && pageIndex !== undefined && board !== undefined) {
            const users = await Users.getUsers();
            if (users.err) {
                return res.status(500).json({ err: users.err });
            }
            count = users.users.length;
        }

        return res.status(200).json({ count: count, users: userlist });
    } catch (e) {
        logger.error(`- @ getUsers: ${e}`);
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
        logger.error(`- @ createMyProfile: Invalid auth token`);
        return res.status(400).json({ err: "Invalid auth token" });
    }

    let { name, discord, twitter, affiliateCode } = req.body;
    if (!name) {
        logger.error(`- @ createMyProfile: name value not provided`);
        return res.status(400).json({ err: "name value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUser(wallet.toBase58());

        if (user.err || !user?.user) {
            logger.error(`- @ createMyProfile: Not found the user profile`);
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
            logger.error(`- @ createMyProfile: ${profile}`);
            return res.status(500).json({ err: profile.err });
        }

        if (affiliateCode) {
            const inviterProfile = await Users.getUser(undefined, affiliateCode);

            if (!inviterProfile.err) {
                const link = await Users.createAffiliate(inviterProfile.profile.userId, user?.user?.id);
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
        logger.error(`- @ createMyProfile: ${e}`);
        return res.status(500).json({ err: e });
    }
};

/// TODO: currently made only one name updates
/// may need to add other fields too
const updateMyProfile = async (req: any, res: Response) => {
    if (!req.wallet) {
        logger.error(`- @ updateMyProfile: Invalid auth token`);
        return res.status(400).json({ err: "Invalid auth token" });
    }

    const { name } = req.body;
    if (!name) {
        logger.error(`- @ updateMyProfile: name value not provided`);
        return res.status(400).json({ err: "name value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUser(wallet.toBase58());
        if (user.err) {
            logger.error(`- @ updateMyProfile: ${user}`);
            return res.status(404).json({ err: user.err });
        }

        const profile = await Users.updateUserProfileById(user?.user?.userProfile?.id, {
            ...user?.user?.userProfile,
            name,
        });
        if (profile.err) {
            logger.error(`- @ updateMyProfile: ${profile}`);
            return res.status(404).json({ err: profile.err });
        }

        return res.status(200).json({
            user: {
                chatHandle: user?.user?.userProfile.name || wallet.toBase58(),
                wallet: user?.user?.wallet,
                userProfile: profile?.profile,
            },
        });
    } catch (e) {
        logger.error(`- @ updateMyProfile: ${e}`);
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
        logger.error(`- @ createUserInvitation: Invalid auth token`);
        return res.status(400).json({ err: "Invalid auth token" });
    }

    const inviteUserId = req.body.inviteTo;

    if (!inviteUserId) {
        logger.error(`- @ createUserInvitation: inviteTo value not provided`);
        return res.status(400).json({ err: "inviteTo value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUser(wallet.toBase58());
        if (user.err) {
            logger.error(`- @ createUserInvitation: ${user}`);
            return res.status(404).json({ err: user.err });
        }

        const inviteUser = await Users.getUser(undefined, undefined, inviteUserId);
        if (inviteUser.err) {
            logger.error(`- @ createUserInvitation: ${inviteUser}`);
            return res.status(404).json({ err: inviteUser.err });
        }

        const link = await Users.createAffiliate(user?.user?.id, inviteUserId);
        if (link.err) {
            logger.error(`- @ createUserInvitation: ${link}`);
            res.status(500).json({ err: link.err });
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
        logger.error(`- @ createUserInvitation: ${e}`);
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
        logger.error(`- @ removeUserInvitation: Invalid auth token`);
        return res.status(400).json({ err: "Invalid auth token" });
    }

    const inviteUserId = req.body.inviteTo;

    if (!inviteUserId) {
        logger.error(`- @ removeUserInvitation: inviteTo value not provided`);
        return res.status(400).json({ err: "inviteTo value not provided" });
    }

    try {
        const wallet = new PublicKey(req.wallet);
        const user = await Users.getUser(wallet.toBase58());
        if (user.err) {
            logger.error(`- @ removeUserInvitation: ${user}`);
            return res.status(404).json({ err: user.err });
        }

        const inviteUser = await Users.getUser(undefined, undefined, inviteUserId);
        if (inviteUser.err) {
            logger.error(`- @ removeUserInvitation: ${inviteUser}`);
            return res.status(404).json({ err: inviteUser.err });
        }

        const status = await Users.removeAffiliate(user?.user?.id, inviteUserId);
        if (status.err) {
            logger.error(`- @ removeUserInvitation: ${status}`);
            res.status(500).json({ err: status.err });
            return;
        }

        return res.status(200).json(status);
    } catch (e) {
        logger.error(`- @ removeUserInvitation: ${e}`);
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
        logger.error(`- @ getUserInvitesFrom: wallet query not provided`);
        return res.status(400).json({ err: "wallet query not provided" });
    }

    try {
        const wallet = new PublicKey(req.query.wallet);
        const user = await Users.getUser(wallet.toBase58());
        if (user.err) {
            logger.error(`- @ getUserInvitationFrom: ${user}`);
            return res.status(404).json(user);
        }

        const invites = await Users.getAffiliatesFrom(user?.user?.id);
        if (invites.err) {
            return res.status(404).json({ err: invites.err });
        }

        return res.status(200).json(invites.inviteRecords);
    } catch (e) {
        logger.error(`- @ getUserInvitationFrom: ${e}`);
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
        logger.error(`- @ getUsernInvitesTo: wallet query not provided`);
        return res.status(400).json({ err: "wallet query not provided" });
    }

    try {
        const wallet = new PublicKey(req.query.wallet);
        const user = await Users.getUser(wallet.toBase58());
        if (user.err) {
            logger.error(`- @ getUsernInvitesTo: ${user}`);
            return res.status(404).json(user);
        }

        const invites = await Users.getAffiliatesTo(user?.user?.id);
        if (invites.err) {
            return res.status(404).json({ err: invites.err });
        }

        return res.status(200).json(invites.inviteRecords);
    } catch (e) {
        logger.error(`- @ getUsernInvitesTo: ${e}`);
        return res.status(500).json({ err: e });
    }
};

export default {
    createUserInvitation,
    createMyProfile,
    getUser,
    getUsers,
    getUserInvitesFrom,
    getUserInvitesTo,
    updateMyProfile,
    removeUserInvitation,
};
