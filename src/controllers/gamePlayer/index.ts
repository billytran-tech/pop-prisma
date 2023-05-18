import { APIRequest } from "../../middleware";
import { Response } from "express";
import { logger } from "../../logger";
import GamePlayer from "../../database/gamePlayer";

const getGamePlayers = async (req: APIRequest, resp: Response) => { 
    const wallet = req.wallet;

    if (!wallet) {
        return resp.status(500).json({success: false, data: null, msg: 'Invalid Auth token'});
    }

    try {
        const res = await GamePlayer.getGamePlayers();
        if (res.success) {
            return resp.status(200).json(res);
        } else {
            return resp.status(500).json(res);
        }
    } catch (e) {
        logger.error(` - @ getCredits: ${e}`);
        return resp.status(500).json({success: false, data: null, msg: String(e)});
    }
}

export default {
    getGamePlayers
}