import { PublicKey } from "@solana/web3.js";
import { Request, Response } from "express";

import { APIRequest } from "../../types";
import Users from "../../database/users";

const findMe = async (req: APIRequest, res: Response) => {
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

const getMyProfile = async (req: APIRequest, res: Response) => {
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
const updateMyProfile = async (req: APIRequest, res: Response) => {
    const newProfile = req.body;
    const wallet = new PublicKey(req.wallet);
    const user = await Users.getUserProfileByWallet(wallet.toBase58());

    // Hopefully fix user bit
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
const createUserInvitation = async (req: APIRequest, res: Response) => {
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
const removeUserInvitation = async (req: APIRequest, res: Response) => {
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
const getUserInvitesFrom = async (req: Request, res: Response) => {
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
const getUserInvitesTo = async (req: Request, res: Response) => {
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
    findMe,
    getMyProfile,
    getUserInvitesFrom,
    getUserInvitesTo,
    updateMyProfile,
    removeUserInvitation,
};
