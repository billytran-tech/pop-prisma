import db from "..";

const addGame = async (
    id: number,
    roomName: string,
    winner: string,
    winnerProfit: number,
    winnerBalloonsRemain: number,
    txHash: string,
) => {
    let result = {success: false, data: null, msg: ""};
    try {
        const addGameRes = await db.game.create({
            data: {
                id: id,
                roomName: roomName,
                winner: winner,
                winnerProfit: winnerProfit,
                winnerBalloonsRemain: winnerBalloonsRemain,
                txHash: txHash
            }
        });
        result = {success: true, data: addGameRes, msg: "Game added"}
    } catch(e) {
        result = {success: false, data: null, msg: String(e)}
    } finally {
        return result;
    }
}

export default {
    addGame
}