import { APIRequest } from "../../middleware";
import { Response } from "express";
import { logger } from "../../logger";
import Bot from "../../database/bot";

const get = async (req: APIRequest, resp: Response) => {
    try {
        const config = await Bot.getBotConfig();

        return resp.status(200).json(config);
    } catch (e) {
        logger.error(` - @ getCredits: ${e}`);
        return resp.status(500).json({ err: e });
    }
};

export default {
    get,
}