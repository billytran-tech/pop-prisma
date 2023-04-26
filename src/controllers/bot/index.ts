import { APIRequest } from "../../middleware";
import { Response } from "express";
import { logger } from "../../logger";

let BotState = "Off";

const get = async (req: APIRequest, resp: Response) => {
    try {
        const config = BotState;
        return resp.status(200).json(config);
    } catch (e) {
        logger.error(` - @ BotConfig: ${e}`);
        return resp.status(500).json({ err: e });
    }
};

const set = async (req: APIRequest, resp: Response) => {
    const { val } = req.query;
    try {
        BotState = val as string;
        console.log("Bot ", BotState)
        return resp.status(200).json(BotState);
    } catch (e) {
        logger.error(` - @ BotConfig: ${e}`);
        return resp.status(500).json({ err: e });
    }
};

export default {
    get,
    set
}