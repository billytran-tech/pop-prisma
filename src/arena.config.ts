import Arena from "@colyseus/arena";
import { monitor } from "@colyseus/monitor";
import cors from "cors";
import express from "express";
import { logger } from "./logger";
import path from "path";
import serveIndex from "serve-index";

import { PopChatRoom } from "./rooms/PopChatRoom";
import { PopGameRoom } from "./rooms/PopGameRoom";

import { AuthController, FundController, GamePlayerController, BotController } from "./controllers";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import Room from "./database/room"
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
        Room.getRooms().then((rooms) => {
            if (rooms.success && rooms.data) {
                rooms.data.map((r) => {
                    gameServer.define(r.roomName, PopGameRoom, { balloonPrice: Number(r.balloonPrice) / LAMPORTS_PER_SOL }).enableRealtimeListing();
                })
            }
        })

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
        app.get("/api/discord/login", AuthController.loginDiscord);
        app.get("/api/discord/callback", AuthController.handleDiscordAuth);

        // Fund
        app.post("/api/fund", authenticateToken, FundController.addfund);
        app.get("/api/fund", authenticateToken, FundController.getFunds);

        // Game Player
        app.get("/api/gamePlayer", authenticateToken, GamePlayerController.getGamePlayers);

        // Bot
        app.get("/api/bot", authenticateToken, BotController.get);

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
