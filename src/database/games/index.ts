import db from "..";
import { logger } from "../../logger";

const createEmptyGame = async (balloonPrice: number) => db.game.create({ data: { balloonPrice: balloonPrice } });

const registerBalloonsInGame = async (gameId: number, numOfBalloons: number) => {
    try {
        await db.game.update({
            where: { id: gameId },
            data: {
                numberOfBalloonsInGame: numOfBalloons,
                updatedAt: new Date(),
            },
        });
        return { err: null };
    } catch (e) {
        logger.error(e);
        return { err: `Failed while registering number of balloons for game ${gameId}` };
    }
};

const registerGameResult = async (gameId: number, housePayout: number, winnerPayout: number, winnerWallet: string) => {
    try {
        const winnerRecord = await db.user.findFirst({ where: { wallet: winnerWallet } });
        if (!winnerRecord) {
            return { err: `Failed while getting the winner of game ${gameId}` };
        }

        await db.game.update({
            where: { id: gameId },
            data: {
                housePayout: housePayout,
                winnerPayout: winnerPayout,
                winner: { connect: { id: winnerRecord.id } },
                updatedAt: new Date(),
            },
        });
        return { err: null };
    } catch (e) {
        logger.error(e);
        return { err: `Failed while registering the result of game ${gameId}` };
    }
};

export default {
    createEmptyGame,
    registerBalloonsInGame,
    registerGameResult,
};
