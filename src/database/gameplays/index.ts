import db from "../../database";

const getMostBalloonsPurchased = async (take: number = 10) => {
    try {
        const result = await db.gamePlay.groupBy({
            by: ["userId"],
            _sum: { balloonsBought: true },
            orderBy: {
                _sum: { balloonsBought: "desc" },
            },
            take,
        });
        return { result };
    } catch (e: any) {
        return { err: e.message ?? JSON.stringify(e) };
    }
};

export default {
    getMostBalloonsPurchased,
};
