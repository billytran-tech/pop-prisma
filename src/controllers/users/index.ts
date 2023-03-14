import { PublicKey } from "@solana/web3.js";
import { Response } from "express";

import Users from "../../database/users";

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

export default {
    findMe,
};
