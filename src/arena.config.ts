import Arena from "@colyseus/arena";
import { monitor } from "@colyseus/monitor";
import path from "path";
import serveIndex from "serve-index";
import express, { Request, Response } from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import solana from "./solana";

// Import demo room handlers
import { PopGameRoom } from "./rooms/PopGameRoom";
import { PopChatRoom } from "./rooms/PopChatRoom";

import CreditsController from "./controllers/credits";
import AuthController from "./controllers/auth";
import { PublicKey } from "@solana/web3.js";
import Users from "../src/popGame/users";

import * as logger from "loglevel";

logger.setLevel(logger.levels.INFO);

(BigInt.prototype as any).toJSON = function () {
    return this.toString();
};

// Express middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token || token == "null") return res.sendStatus(401);

    jwt.verify(
        token,
        process.env.SECRET as string,
        (err: any, payload: any) => {
            if (!payload) return res.sendStatus(403);
            req.wallet = payload.publicKey;

            if (err) return res.sendStatus(403);

            next();
        }
    );
}

export default Arena({
    getId: () => "Pop!",

    // TODO: Read about this
    // initializeTransport: (options) => new uWebSocketsTransport(options),

    initializeGameServer: (gameServer) => {
        // PopChatRoom
        gameServer.define("pop-global", PopChatRoom).enableRealtimeListing();

        // Different Pop Game rooms
        // TODO: Make some kind of game config records
        gameServer
            .define("pop_0_1a", PopGameRoom, { balloonPrice: 0.1 })
            .enableRealtimeListing();
        gameServer
            .define("pop_0_1b", PopGameRoom, { balloonPrice: 0.1 })
            .enableRealtimeListing();
        gameServer
            .define("pop_0_25a", PopGameRoom, { balloonPrice: 0.25 })
            .enableRealtimeListing();
        gameServer
            .define("pop_0_25b", PopGameRoom, { balloonPrice: 0.25 })
            .enableRealtimeListing();
        gameServer
            .define("pop_0_5", PopGameRoom, { balloonPrice: 0.5 })
            .enableRealtimeListing();
        gameServer
            .define("pop_1_0", PopGameRoom, { balloonPrice: 1.0 })
            .enableRealtimeListing();
        gameServer
            .define("pop_2_0", PopGameRoom, { balloonPrice: 2.0 })
            .enableRealtimeListing();
        gameServer
            .define("pop_5_0", PopGameRoom, { balloonPrice: 5.0 })
            .enableRealtimeListing();
        gameServer
            .define("pop_10_0", PopGameRoom, { balloonPrice: 10.0 })
            .enableRealtimeListing();

        gameServer.onShutdown(function () {
            logger.warn(`Game Server is Going down.`);
        });
    },

    initializeExpress: (app) => {
        app.use(cors({ origin: "*" }));

        app.post("/api/doLogin", AuthController.doLogin);

        // Other Stuff
        // Returns the owners wallet balance in lamports
        app.get(
            "/api/solanaBalance",
            authenticateToken,
            async (req: any, res: Response) => {
                const wallet = new PublicKey(req.wallet);
                const walletBalance = await solana.getBalance(wallet);

                return res
                    .status(200)
                    .json({ solanaBalance: { walletBalance } });
            }
        );
        app.get(
            "/api/recentBlockhash",
            authenticateToken,
            async (req: any, res: Response) => {
                const recentBlockash = await solana.getLatestBlockhash();

                return res.status(200).json(recentBlockash);
            }
        );

        app.get(
            "/api/me",
            authenticateToken,
            async (req: any, res: Response) => {
                const wallet = new PublicKey(req.wallet);
                const user = await Users.getUserByWallet(wallet.toBase58());

                // Hopefully fix user bit
                if (!user) {
                    return res.status(200).json({
                        user: {
                            chatHandle: wallet?.toBase58(),
                            wallet: wallet,
                        },
                    });
                }

                return res.status(200).json({
                    user: {
                        chatHandle: user?.user?.handle || wallet.toBase58(),
                        wallet: user?.user?.wallet,
                    },
                });
            }
        );
        // Credit System
        app.get("/api/credits", authenticateToken, CreditsController.get); // Get the credits for signed in user
        app.post("/api/credits", authenticateToken, CreditsController.deposit);
        app.post(
            "/api/credits/withdraw",
            authenticateToken,
            CreditsController.withdraw
        );
        app.get(
            "/api/credits/history",
            authenticateToken,
            CreditsController.getHistory
        );

        app.use(
            "/",
            serveIndex(path.join(__dirname, "static"), { icons: true })
        );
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
