import Arena from "@colyseus/arena";
import { monitor } from "@colyseus/monitor";
import path from "path";
import serveIndex from "serve-index";
import express, { Request, Response } from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import solana from "./solana";

// Import demo room handlers
import { LobbyRoom, RelayRoom } from "colyseus";
import { StateHandlerRoom } from "./rooms/02-state-handler";
import { PopChatRoom } from "./rooms/PopChatRoom";

import CreditsController from "./controllers/credits";
import AuthController from "./controllers/auth";
import { PublicKey } from "@solana/web3.js";

(BigInt.prototype as any).toJSON = function () {
    return this.toString();
};

// Express middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (token == null) return res.sendStatus(401);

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

    // initializeTransport: (options) => new uWebSocketsTransport(options),

    initializeGameServer: (gameServer) => {
        // Define "lobby" room
        // gameServer.define("lobby", LobbyRoom);

        // PopChatRoom
        gameServer.define("pop-global", PopChatRoom).enableRealtimeListing();

        // Define "state_handler" room
        gameServer
            .define("state_handler", StateHandlerRoom)
            .enableRealtimeListing();

        gameServer.onShutdown(function () {
            console.log(`game server is going down.`);
        });
    },

    initializeExpress: (app) => {
        app.use(cors({ origin: "*" }));

        app.post("/doLogin", AuthController.doLogin);

        // Other Stuff
        // Returns the owners wallet balance in lamports
        app.get(
            "/solanaBalance",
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
            "/recentBlockhash",
            authenticateToken,
            async (req: any, res: Response) => {
                const recentBlockash = await solana.getLatestBlockhash();

                return res.status(200).json(recentBlockash);
            }
        );

        // Credit System
        app.get("/credits", authenticateToken, CreditsController.get); // Get the credits for signed in user
        app.post("/credits", authenticateToken, CreditsController.deposit);
        app.post(
            "/credits/withdraw",
            authenticateToken,
            CreditsController.withdraw
        );
        app.get(
            "/credits/history",
            authenticateToken,
            CreditsController.getHistory
        );

        app.use(
            "/",
            serveIndex(path.join(__dirname, "static"), { icons: true })
        );
        app.use("/", express.static(path.join(__dirname, "static")));

        // app.use(serveIndex(path.join(__dirname, "static"), {'icons': true}))
        // app.use(express.static(path.join(__dirname, "static")));

        // (optional) attach web monitoring panel
        app.use("/colyseus", monitor());
    },

    beforeListen: () => {
        /**
         * Before before gameServer.listen() is called.
         */
    },
});
