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
    console.log(user);
    // Hopefully fix user bit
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
/** Sample input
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

export default {
    findMe,
    getMyProfile,
    updateMyProfile,
};
