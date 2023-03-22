import { PublicKey } from "@solana/web3.js";
import { Response } from "express";

import solana from "../../solana";

const getWalletBalance = async (req: any, res: Response) => {
    const wallet = new PublicKey(req.wallet);
    const walletBalance = await solana.getBalance(wallet);

    return res.status(200).json({ solanaBalance: { walletBalance } });
};

const getRecentBlockhash = async (req: any, res: Response) => {
    const recentBlockash = await solana.getLatestBlockhash();

    return res.status(200).json(recentBlockash);
};

export default {
    getWalletBalance,
    getRecentBlockhash,
};
