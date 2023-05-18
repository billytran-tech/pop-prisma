import db from "..";

const addGamePlayer = async (
    authority: string,
    name: string,
    gameId: number,
    balloonsCount: number,
    balloonsRemain: number,
    profit: number,
    lost: number,
) => {
    let result = {success: false, data: null, msg: ""};
    try {
        const addGamePlayerRes = await db.gamePlayer.create({
            data: {
                authority: authority,
                name: name,
                gameId: gameId,
                balloonsCount: balloonsCount,
                balloonsRemain: balloonsRemain,
                profit: profit,
                lost: lost
            }
        });
        result = {success: true, data: addGamePlayerRes, msg: "Game player added"}
    } catch(e) {
        result = {success: false, data: null, msg: String(e)}
    } finally {
        // console.log(result);
        return result;
    }
}

const getGamePlayers = async () => {
    let result = {success: false, data: null, msg: ""};
    try {
        const gamePlayers = await db.gamePlayer.findMany({});
        result = {success: true, data: gamePlayers, msg: "Game player added"}
    } catch(e) {
        result = {success: false, data: null, msg: String(e)}
    } finally {
        // console.log(result);
        return result;
    }
}

export default {
    addGamePlayer,
    getGamePlayers
}