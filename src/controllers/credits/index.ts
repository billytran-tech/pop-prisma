import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Response } from "express";
import logger from "loglevel";

import { APIRequest } from "../../types";
import Credits from "../../database/credits";
import CreditsService from "../../popGame/credits";

// Returns the current credits for the user
const get = async (req: APIRequest, resp: Response) => {
    const credits = await Credits.getUserBalance(req.wallet);

    return resp.status(200).json(credits);
};

const getHistory = async (req: APIRequest, resp: Response) => {
    const history = await CreditsService.getHistory(req.wallet);

    resp.status(200).json({ history: history.history });
};

const deposit = async (req: APIRequest, resp: Response) => {
    const depositAmount =
        Number(req.body.creditDepositAmount) * LAMPORTS_PER_SOL;

    try {
        const result = await CreditsService.deposit(
            req.wallet,
            depositAmount,
            req.body.tx
        );

        return resp.status(200).json(result);
    } catch (e: any) {
        logger.error(e.message);

        return resp.status(500).json(e);
    }
};

const withdraw = async (req: APIRequest, resp: Response) => {
    const userWallet = req.wallet;
    const withdrawAmount = Number(req.body.withdrawAmount);

    try {
        const withdrawResult = await CreditsService.withdraw(
            userWallet,
            withdrawAmount
        );
        return resp.status(200).json(withdrawResult);
    } catch (e: any) {
        logger.error(e.message);

        return resp.status(500).json(e);
    }
};

export default {
    get,
    deposit,
    withdraw,
    getHistory,
};
