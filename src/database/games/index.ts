import db from "..";

const createEmptyGame = async () => {
    return await db.game.create({ data: {} });
};

export default { createEmptyGame };
