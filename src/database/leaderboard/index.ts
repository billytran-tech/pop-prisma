import db from "..";

const getBalloonsBought = async (usersPerPage: number, pageIndex: number, period: string) => {
    try {
        let users = [];
        if (period === "24h") {
            users = await db.balloonsBought1d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else if (period === "7d") {
            users = await db.balloonsBought7d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else {
            users = await db.balloonsBought.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        }
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

const getGamesWon = async (usersPerPage: number, pageIndex: number, period: string) => {
    try {
        let users = [];
        if (period === "24h") {
            users = await db.gamesWon1d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else if (period === "7d") {
            users = await db.gamesWon7d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else {
            users = await db.gamesWon.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        }
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

const getSolWagered = async (usersPerPage: number, pageIndex: number, period: string) => {
    try {
        let users = [];
        if (period === "24h") {
            users = await db.solWagered1d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else if (period === "7d") {
            users = await db.solWagered7d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else {
            users = await db.solWagered.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        }
        return users;
    } catch (e: any) {
        return { err: "Could not find leaderboard", details: e.message };
    }
};

const getSolWon = async (usersPerPage: number, pageIndex: number, period: string) => {
    try {
        let users = [];
        if (period === "24h") {
            users = await db.solWon1d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else if (period === "7d") {
            users = await db.solWon7d.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        } else {
            users = await db.solWon.findMany({
                skip: Number(pageIndex) * Number(usersPerPage),
                take: Number(usersPerPage),
                orderBy: {
                    amount: "desc",
                },
            });
        }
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
