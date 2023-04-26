import db from "..";

const getBalloonsBought = async (usersPerPage: number, pageIndex: number, period: string) => {
    let whereCase = "1";
    if (period === "24h") {
        whereCase = "Game.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY";
    } else if (period === "7d") {
        whereCase = "Game.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY";
    }

    const query = `
            SELECT
                User.id AS userId,
                User.wallet AS wallet,
                UserProfile.name AS name,
                IFNULL(bb.balloonsBought, 0) AS amount,
                IFNULL(bb.createdAt, User.createdAt) AS createdAt
            FROM
                (
                    (
                        User
                        LEFT JOIN (
                            SELECT
                                GamePlay.userId AS userId,
                                SUM(GamePlay.balloonsBought) AS balloonsBought,
                                Game.createdAt AS createdAt
                            FROM
                            (
                                GamePlay
                                LEFT JOIN Game ON(GamePlay.gameId = Game.id)
                            )
                            WHERE
                                ${whereCase}
                            GROUP BY
                                GamePlay.userId
                        ) bb ON(bb.userId = User.id)
                    )
                    LEFT JOIN UserProfile ON(User.id = UserProfile.userId)
                )
            ORDER BY amount DESC LIMIT ${Number(usersPerPage)} OFFSET ${Number(usersPerPage) * Number(pageIndex)};`;

    try {
        const users = await db.$queryRawUnsafe(query);
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

const getGamesWon = async (usersPerPage: number, pageIndex: number, period: string) => {
    let whereCase = "";
    if (period === "24h") {
        whereCase = "AND Credit.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY";
    } else if (period === "7d") {
        whereCase = "AND Credit.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY";
    }

    const query = `
            SELECT
                User.id AS userId,
                User.wallet AS wallet,
                UserProfile.name AS name,
                IFNULL(gw.gamesWon, 0) AS amount,
                IFNULL(gw.createdAt, User.createdAt) AS createdAt
            FROM
                (
                    (
                        User
                        LEFT JOIN (
                            SELECT
                                Credit.userId AS userId,
                                COUNT(0) AS gamesWon,
                                Credit.createdAt AS createdAt
                            FROM
                                Credit
                            WHERE
                                Credit.type = 'winning'
                                ${whereCase}
                            GROUP BY
                                Credit.userId
                        ) gw ON(gw.userId = User.id)
                    )
                    LEFT JOIN UserProfile ON(User.id = UserProfile.userId)
                )
            ORDER BY amount DESC LIMIT ${Number(usersPerPage)} OFFSET ${Number(usersPerPage) * Number(pageIndex)};`;

    try {
        const users = await db.$queryRawUnsafe(query);
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

const getSolWagered = async (usersPerPage: number, pageIndex: number, period: string) => {
    let whereCase = "1";
    if (period === "24h") {
        whereCase = "Debit.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY";
    } else if (period === "7d") {
        whereCase = "Debit.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY";
    }

    const query = `
            SELECT
                User.id AS userId,
                User.wallet AS wallet,
                UserProfile.name AS name,
                IFNULL(sw.totalSolWagered, 0) AS amount,
                IFNULL(sw.createdAt, User.createdAt) AS createdAt
            FROM
                (
                    (
                        User
                        LEFT JOIN (
                            SELECT
                                Debit.userId AS userId,
                                sum(Debit.amount) AS totalSolWagered,
                                Debit.createdAt AS createdAt
                            FROM
                                Debit
                            WHERE
                                ${whereCase}
                            GROUP BY
                                Debit.userId
                        ) sw ON(sw.userId = User.id)
                    )
                    LEFT JOIN UserProfile ON(User.id = UserProfile.userId)
                )
            ORDER BY amount DESC LIMIT ${Number(usersPerPage)} OFFSET ${Number(usersPerPage) * Number(pageIndex)};`;

    try {
        const users = await db.$queryRawUnsafe(query);
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

const getSolWon = async (usersPerPage: number, pageIndex: number, period: string) => {
    let whereCase = "";
    if (period === "24h") {
        whereCase = "AND Credit.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 1 DAY";
    } else if (period === "7d") {
        whereCase = "AND Credit.createdAt >= CURRENT_TIMESTAMP() - INTERVAL 7 DAY";
    }

    const query = `
            SELECT
                User.id AS userId,
                User.wallet AS wallet,
                UserProfile.name AS name,
                IFNULL(sw.totalSolWon, 0) AS amount,
                IFNULL(sw.createdAt, User.createdAt) AS createdAt
            FROM
                (
                    (
                        User
                        LEFT JOIN (
                            SELECT
                                Credit.userId AS userId,
                                sum(Credit.amount) AS totalSolWon,
                                Credit.createdAt AS createdAt
                            FROM
                                Credit
                            WHERE
                                Credit.type = 'winning'
                                ${whereCase}
                            GROUP BY
                                Credit.userId
                        ) sw ON(sw.userId = User.id)
                    )
                    LEFT JOIN UserProfile ON(User.id = UserProfile.userId)
                )
            ORDER BY amount DESC LIMIT ${Number(usersPerPage)} OFFSET ${Number(usersPerPage) * Number(pageIndex)};`;

    try {
        const users = await db.$queryRawUnsafe(query);
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

export default {
    getBalloonsBought,
    getGamesWon,
    getSolWagered,
    getSolWon,
};
