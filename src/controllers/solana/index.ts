import { PublicKey } from "@solana/web3.js";
import { Response } from "express";

import { APIRequest } from "../../types";
import solana from "../../solana";

const getWalletBalance = async (req: APIRequest, res: Response) => {
    const wallet = new PublicKey(req.wallet);
    const walletBalance = await solana.getBalance(wallet);

    return res.status(200).json({ solanaBalance: { walletBalance } });
};

const getRecentBlockhash = async (_req: APIRequest, res: Response) => {
    const recentBlockash = await solana.getLatestBlockhash();

    return res.status(200).json(recentBlockash);
};

export default {
    getWalletBalance,
    getRecentBlockhash,
};
