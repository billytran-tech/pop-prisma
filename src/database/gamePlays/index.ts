import db from "..";
import { logger } from "../../logger";

const create = async (gameId: number, userWallet: string, balloonsBought: number) => {
    try {
        const userRecord = await db.user.findFirst({
            where: { wallet: userWallet },
        });
        if (!userRecord) {
            return { err: "Could not the user" };
        }

        const newGamePlay = await db.gamePlay.create({
            data: {
                user: { connect: { id: userRecord.id } },
                game: { connect: { id: gameId } },
                balloonsBought: balloonsBought,
                balloonsRemaining: balloonsBought,
            },
        });

        return { id: newGamePlay.id };
    } catch (e) {
        logger.error(e);
        return { err: "Failed while creating gamePlay" };
    }
};

const update = async (gameId: number, userWallet: string, remainingBalloons: number) => {
    try {
        const userRecord = await db.user.findFirst({
            where: { wallet: userWallet },
        });
        if (!userRecord) {
            return { err: "Could not the user" };
        }

        await db.gamePlay.updateMany({
            where: { gameId: gameId, userId: userRecord.id },
            data: {
                balloonsRemaining: remainingBalloons,
            },
        });

        return { err: null };
    } catch (e) {
        logger.error(e);
        return { err: "Failed while creating gamePlay" };
    }
};

export default {
    create,
    update,
};
