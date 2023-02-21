import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Request, Response } from "express";
import Credits from "../../popGame/credits";

// Returns the current credits for the user
const get = async (req: any, resp: Response) => {
    const credits = await Credits.getBalance(req.wallet);
    console.log("GOT CREDITS", credits);

    return resp.status(200).json(credits);
};

const getHistory = async (req: any, resp: Response) => {
    const history = await Credits.getHistory(req.wallet);

    resp.status(200).json({ history });
};

const deposit = async (req: any, resp: Response) => {
    const depositAmount =
        Number(req.body.creditDepositAmount) * LAMPORTS_PER_SOL;

    const result = await Credits.deposit(
        req.wallet,
        depositAmount,
        req.body.tx
    );

    return resp.status(200).json(result);
};

const withdraw = async (req: any, resp: Response) => {
    const userWallet = req.wallet;
    const withdrawAmount = Number(req.body.withdrawAmount);

    const withdrawResult = await Credits.withdraw(userWallet, withdrawAmount);

    return resp.status(200).json(withdrawResult);
};

export default {
    get,
    deposit,
    withdraw,
    getHistory,
};
