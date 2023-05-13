import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Response } from "express";
import { logger } from "../../logger";
import Credits from "../../database/credits";
import { APIRequest } from "../../middleware";

let withdrawList = [];

// Returns the current credits for the user
const get = async (req: APIRequest, resp: Response) => {
    const { wallet } = req.query;
    if (!wallet) {
        return resp.status(400).json({ err: "Invalid auth token" });
    }

    try {
        const credits = await Credits.getBalance(wallet as string);
        if (credits.err) {
            return resp.status(500).json({ err: credits.err });
        }

        return resp.status(200).json(credits);
    } catch (e) {
        logger.error(` - @ getCredits: ${e}`);
        return resp.status(500).json({ err: e });
    }
};

const getHistory = async (req: APIRequest, resp: Response) => {
    const { wallet } = req.query;
    if (!wallet) {
        return resp.status(400).json({ err: "Invalid auth token" });
    }

    try {
        const history = await Credits.getHistory(wallet as string);
        if (history.err) {
            return resp.status(500).json({ err: history.err });
        }

        return resp.status(200).json({ history: history.history });
    } catch (e) {
        logger.error(` - @ getHistory: ${e}`);
        return resp.status(500).json({ err: e });
    }
};

const deposit = async (req: APIRequest, resp: Response) => {
    if (!req.wallet) {
        return resp.status(400).json({ err: "Invalid auth token" });
    }

    const { creditDepositAmount, tx } = req.body;
    if (!tx || !creditDepositAmount || isNaN(Number(creditDepositAmount)) || Number(creditDepositAmount) < 0) {
        return resp.status(400).json({ err: "Invalid amount or tx" });
    }

    const depositAmount = Number(creditDepositAmount) * LAMPORTS_PER_SOL;

    try {
        const result = await Credits.deposit(req.wallet, depositAmount, req.body.tx);
        if (result.err) {
            return resp.status(500).json(result);
        }

        return resp.status(200).json(result);
    } catch (e: any) {
        logger.error(e.message);

        return resp.status(500).json(e);
    }
};

const withdraw = async (req: APIRequest, resp: Response) => {
    if (!req.wallet) {
        return resp.status(400).json({ err: "Invalid auth token" });
    }

    const userWallet = req.wallet;
    const { withdrawAmount } = req.body;

    if (!withdrawAmount || isNaN(Number(withdrawAmount)) || Number(withdrawAmount) < 0) {
        return resp.status(400).json({ err: "Invalid amount" });
    }

    if (withdrawList.includes(req.wallet)) {
        return resp.status(400).json({ err: "Wrong withdraw request" });
    }

    withdrawList.push(req.wallet);

    let response: any;
    try {
        const withdrawResult = await Credits.withdraw(userWallet, Number(withdrawAmount));
        if (withdrawResult.err) {
            response = resp.status(500).json(withdrawResult);
        } else {
            response = resp.status(200).json(withdrawResult);
        }
    } catch (e: any) {
        logger.error(e.message);
        response = resp.status(500).json(e);
    } finally {
        withdrawList.splice(withdrawList.indexOf(req.wallet), 1);
    }
    return response;
};

export default {
    get,
    deposit,
    withdraw,
    getHistory,
};
