import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Response } from "express";
import logger from "loglevel";

import { APIRequest } from "../../types";
import Credits from "../../database/credits";
import CreditsService from "../../popGame/credits";

// Returns the current credits for the user
const get = async (req: APIRequest, resp: Response) => {
    if (!req.wallet)
        return resp
            .status(401)
            .json({ err: "Wallet address not find from authToken" });
    try {
        const credits = await Credits.getUserBalance(req.wallet);
        return resp.status(200).json(credits);
    } catch (e: any) {
        logger.error(e.message ?? JSON.stringify(e));
        return resp.status(500).json({ err: e.message ?? JSON.stringify(e) });
    }
};

const getHistory = async (req: APIRequest, resp: Response) => {
    if (!req.wallet)
        return resp
            .status(401)
            .json({ err: "Wallet address not find from authToken" });
    try {
        const history = await CreditsService.getHistory(req.wallet);

        return resp.status(200).json({ history: history.history });
    } catch (e: any) {
        logger.error(e.message ?? JSON.stringify(e));
        return resp.status(500).json({ err: e.message ?? JSON.stringify(e) });
    }
};

const deposit = async (req: APIRequest, resp: Response) => {
    if (!req.wallet)
        return resp
            .status(401)
            .json({ err: "Wallet address not find from authToken" });

    const { tx, creditDepositAmount } = req.body;

    if (!tx || (creditDepositAmount !== 0 && !creditDepositAmount))
        return resp.status(401).json({ err: "Invalid input body" });

    try {
        const depositAmount =
            Number(req.body.creditDepositAmount) * LAMPORTS_PER_SOL;

        const result = await CreditsService.deposit(
            req.wallet,
            depositAmount,
            req.body.tx
        );

        return resp.status(200).json(result);
    } catch (e: any) {
        logger.error(e.message ?? JSON.stringify(e));

        return resp.status(500).json({ err: e.message ?? JSON.stringify(e) });
    }
};

const withdraw = async (req: APIRequest, resp: Response) => {
    if (!req.wallet)
        return resp
            .status(401)
            .json({ err: "Wallet address not find from authToken" });

    let { withdrawAmount } = req.body;

    if (withdrawAmount !== 0 && !withdrawAmount)
        return resp.status(401).json({ err: "Invalid input body" });

    try {
        withdrawAmount = Number(withdrawAmount);
        const withdrawResult = await CreditsService.withdraw(
            req.wallet,
            withdrawAmount
        );
        return resp.status(200).json(withdrawResult);
    } catch (e: any) {
        logger.error(e.message);

        return resp.status(500).json({ err: e.message ?? JSON.stringify(e) });
    }
};

export default {
    get,
    deposit,
    withdraw,
    getHistory,
};
