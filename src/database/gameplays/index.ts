import db from "../../database";

const getMostBalloonsPurchased = async (take: number = 10) => {
    return await db.gamePlay.groupBy({
        by: ["userId"],
        _sum: { balloonsBought: true },
        orderBy: {
            _sum: { balloonsBought: "desc" },
        },
        take,
    });
};

export default {
    getMostBalloonsPurchased,
};
