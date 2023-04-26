import Arena from "@colyseus/arena";
import { monitor } from "@colyseus/monitor";
import cors from "cors";
import express from "express";
import { logger } from "./logger";
import path from "path";
import serveIndex from "serve-index";

import { PopChatRoom } from "./rooms/PopChatRoom";
import { PopGameRoom } from "./rooms/PopGameRoom";

import { AuthController, CreditsController, LeaderboardController, UsersController, BotController } from "./controllers";
import { authenticateToken } from "./middleware";

(BigInt.prototype as any).toJSON = function () {
    return this.toString();
};

export default Arena({
    getId: () => "Pop!",

    // TODO: Read about this
    // initializeTransport: (options) => new uWebSocketsTransport(options),

    initializeGameServer: gameServer => {
        // PopChatRoom
        gameServer.define("pop-global", PopChatRoom).enableRealtimeListing();

        // Different Pop Game rooms
        // TODO: Make some kind of game config records
        gameServer.define("pop_0_05", PopGameRoom, { balloonPrice: 0.05 }).enableRealtimeListing();
        gameServer.define("pop_0_1a", PopGameRoom, { balloonPrice: 0.1 }).enableRealtimeListing();
        gameServer.define("pop_0_1b", PopGameRoom, { balloonPrice: 0.1 }).enableRealtimeListing();
        gameServer.define("pop_0_25", PopGameRoom, { balloonPrice: 0.25 }).enableRealtimeListing();
        gameServer.define("pop_0_5", PopGameRoom, { balloonPrice: 0.5 }).enableRealtimeListing();
        gameServer.define("pop_1_0", PopGameRoom, { balloonPrice: 1.0 }).enableRealtimeListing();
        gameServer.define("pop_2_0", PopGameRoom, { balloonPrice: 2.0 }).enableRealtimeListing();
        gameServer.define("pop_5_0", PopGameRoom, { balloonPrice: 5.0 }).enableRealtimeListing();
        gameServer.define("pop_10_0", PopGameRoom, { balloonPrice: 10.0 }).enableRealtimeListing();

        gameServer.onShutdown(function () {
            logger.warn(`🧨 Game Server is Going down.`);
        });
    },

    initializeExpress: app => {
        const whitelist = ["http://localhost:3001", "http://localhost:3000", "https://solpop.gg", "http://142.93.60.250"];
        const corsOptions = {
            origin: whitelist,
            credentials: true,
            sameSite: "none",
        };
        app.use(cors(corsOptions));

        /// Signin or Create empty user by wallet address to get authToken
        app.post("/api/doLogin", AuthController.doLogin);
        app.post("/api/signUp", authenticateToken, UsersController.createMyProfile);
        app.get("/api/discord/login", AuthController.loginDiscord);
        app.get("/api/discord/callback", AuthController.handleDiscordAuth);

        /// Get user profile information
        app.get("/api/user", authenticateToken, UsersController.getUser);
        app.get("/api/users", authenticateToken, UsersController.getUsers);
        app.put("/api/myProfile", authenticateToken, UsersController.updateMyProfile);

        /// Affiliate Endpoints
        app.post("/api/inviteTo", authenticateToken, UsersController.createUserInvitation);
        app.delete("/api/inviteTo", authenticateToken, UsersController.removeUserInvitation);
        app.get("/api/invitesFrom", UsersController.getUserInvitesFrom);
        app.get("/api/invitesTo", UsersController.getUserInvitesTo);

        // Credit System
        app.get("/api/credits", CreditsController.get); // Get the credits for signed in user
        app.post("/api/credits", authenticateToken, CreditsController.deposit);
        app.post("/api/credits/withdraw", authenticateToken, CreditsController.withdraw);
        app.get("/api/credits/history", CreditsController.getHistory);

        // Leaderboard
        app.get("/api/leaderboard", LeaderboardController.getLeaderboard);

        //Bot Config
        app.get("/api/bot", BotController.get);
        app.post("/api/bot", BotController.set);

        app.use("/", serveIndex(path.join(__dirname, "static"), { icons: true }));
        app.use("/", express.static(path.join(__dirname, "static"))); // Probably should remove this

        // (optional) attach web monitoring panel
        app.use("/colyseus", monitor());
    },

    beforeListen: () => {
        /**
         * Before before gameServer.listen() is called.
         */
        logger.info(`🎈 Pop Game server is about to start`);
    },
});
