import { Request, Response } from "express";
import Credits from "../../popGame/credits";

// Returns the current credits for the user
const get = async (req: any, resp: Response) => {
    const userWalletAddress = "7JGfmef4qqjyyDDNT3nFQ1rjveRQpmH3r7puK39AbcPo";

    const credits = await Credits.getBalance(userWalletAddress);
    return resp.status(200).json(credits);
};

const deposit = (req: Request, resp: Response) => {};
const withdraw = (req: Request, resp: Response) => {}; // Queues up async withdraw job

export default {
    get,
    deposit,
    withdraw,
};
