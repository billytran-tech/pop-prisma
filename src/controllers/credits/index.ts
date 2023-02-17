import { Request, Response } from "express";
import Credits from "../../popGame/credits";

// Returns the current credits for the user
const get = async (req: any, resp: Response) => {
    const credits = await Credits.getBalance(req.wallet);

    return resp.status(200).json(credits);
};

const deposit = (req: Request, resp: Response) => {};
const withdraw = (req: Request, resp: Response) => {}; // Queues up async withdraw job

export default {
    get,
    deposit,
    withdraw,
};
