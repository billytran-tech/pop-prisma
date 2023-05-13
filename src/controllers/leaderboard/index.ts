import { Request, Response } from "express";
import { logger } from "../../logger";
import Users from "../../database/users";
import Leaderboard from "../../database/leaderboard";

const getLeaderboard = async (req: Request, res: Response) => {
    const { usersPerPage, pageIndex, board, period } = req.query;

    try {
        let leaderboardResult: any;
        if (board === "1") {
            leaderboardResult = await Leaderboard.getBalloonsBought(Number(usersPerPage), Number(pageIndex), String(period));
        } else if (board === "2") {
            leaderboardResult = await Leaderboard.getGamesWon(Number(usersPerPage), Number(pageIndex), String(period));
        } else if (board === "3") {
            leaderboardResult = await Leaderboard.getSolWagered(Number(usersPerPage), Number(pageIndex), String(period));
        } else {
            leaderboardResult = await Leaderboard.getSolWon(Number(usersPerPage), Number(pageIndex), String(period));
        }

        if (leaderboardResult.err) {
            logger.error(`- @ getLeaderboard: ${leaderboardResult.err}`);
            return res.status(500).json({ err: leaderboardResult.err });
        }

        const users = await Users.getUsers();
        if (users.err) {
            return res.status(500).json({ err: users.err });
        }
        const count = users.users.length;

        return res.status(200).json({ count: count, users: leaderboardResult });
    } catch (e) {
        logger.error(`- @ getLeaderboard: ${e}`);
        return res.status(500).json({ err: e });
    }
};

export default {
    getLeaderboard,
};
