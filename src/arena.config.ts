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
            console.log("MiddleWare", payload);

            req.wallet = payload.publicKey;

            console.log(err);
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
        gameServer.define("lobby", LobbyRoom);

        // Define "relay" room
        gameServer
            .define("relay", RelayRoom, { maxClients: 4 })
            .enableRealtimeListing();

        // // Define "chat" room
        // gameServer.define("chat", ChatRoom).enableRealtimeListing();

        // // Register ChatRoom with initial options, as "chat_with_options"
        // // onInit(options) will receive client join options + options registered here.
        // gameServer.define("chat_with_options", ChatRoom, {
        //     custom_options: "you can use me on Room#onCreate",
        // });

        // Define "state_handler" room
        gameServer
            .define("state_handler", StateHandlerRoom)
            .enableRealtimeListing();

        // // Define "auth" room
        // gameServer.define("auth", AuthRoom).enableRealtimeListing();

        // // Define "reconnection" room
        // gameServer
        //     .define("reconnection", ReconnectionRoom)
        //     .enableRealtimeListing();

        // // Define "custom_lobby" room
        // gameServer.define("custom_lobby", CustomLobbyRoom);

        gameServer.onShutdown(function () {
            console.log(`game server is going down.`);
        });
    },

    initializeExpress: (app) => {
        app.use(cors({origin: "*"}));

        app.post("/doLogin", AuthController.doLogin);
        app.post("/test", (req, resp) => {
            console.log("Testing post");
            resp.status(200).json({ ok: 1 });
        });

        // Other Stuff
        // Returns the owners wallet balance in lamports
        app.get(
            "/solanaBalance",
            authenticateToken,
            async (req: any, res: Response) => {
                const wallet = new PublicKey(req.wallet);
                const walletBalance = await solana.getBalance(wallet);

                console.log("wallet balance ", walletBalance);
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
