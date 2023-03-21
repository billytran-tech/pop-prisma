import db from "..";

const createEmptyGame = async () => {
    try {
        const result = await db.game.create({ data: {} });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

export default { createEmptyGame };
