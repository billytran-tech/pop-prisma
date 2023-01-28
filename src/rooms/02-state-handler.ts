import { Room, Client } from "colyseus";
import { Schema, type, MapSchema } from "@colyseus/schema";
import Matter, { Bodies } from "matter-js";
import { PopGameEngine } from "../popGame/popGameEngine";
import { PopGameState, PopGameStates } from "../popGame/popGameState";
import _ from "lodash";
import DartManager from "../popGame/dartManager";
import db from "../popGame/db";
import auth from "../popGame/auth";
import credits from "../popGame/credits";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { Balance } from "@prisma/client";

export class StateHandlerRoom extends Room<PopGameState> {
    maxClients = 4; // Change this
    engine: PopGameEngine;
    dartManager: DartManager;

    gameStartTime = new Date().getTime();

    buyInTime: number = 10000;

    onCreate(options) {
        this.setState(new PopGameState());
        this.engine = new PopGameEngine(this.state, 1000, 1000);
        this.dartManager = new DartManager(this.engine, 1000, 1000);

        // Register user interactions here
        this.onMessage("buy-balloon", (client, message: {}) => {});
        this.onMessage("ready", (client, message) => {}); // Maybe have everyone mark they're ready instead of waiting the time

        // Testing pretending to credit the account
        // This is the message the client sends to the backend to deposit some sol
        this.onMessage("credit", async (client, message: { jwt: string }) => {
            console.log("Received Credit Message", message);
            const userWallet = auth.getUserForMessage(message);

            if (!userWallet) return { err: "Auth token is invalid" };

            const dummyMessageAmount = 1 * LAMPORTS_PER_SOL;
            const creditResult = await credits.deposit(
                userWallet,
                dummyMessageAmount
            ); // In the future we'll have to pass in the encoded TX
            // return { msg: "Account credited", newBalance: 100 };

            // Probably could have done this with a tern
            if (creditResult.err) {
                client.send("deposit-processed", creditResult);
            } else {
                const message = {
                    updatedBalance: Number(creditResult.updatedBalance.amount),
                };

                client.send("deposit-processed", message);
            }
        });

        this.setSimulationInterval((deltaTime) => this.update(deltaTime));
    }

    update(deltaTime) {
        const timeSinceStart = new Date().getTime() - this.gameStartTime;

        // State Machine and Fire "Darts from here"

        if (this.engine.pauseGame) {
            console.log("Game over");
            return;
        }

        this.dartManager.run(); // Fire darts if its time to
        Matter.Engine.update(this.engine.engine, deltaTime);

        // Matter.Engine.update(this.engine.engine, deltaTime);
    }

    onAuth(client, options, req) {
        return true;
    }

    onJoin(client: Client) {
        client.send("hello", "world");
        // this.engine.addPlayer(client.sessionId);

        _.range(100).map((idx) => {
            this.engine.addPlayer(`balloon_${idx}`);
        });
    }

    onLeave(client) {
        this.engine.removePlayer(client.sessionId);
    }

    onDispose() {
        console.log("Dispose StateHandlerRoom");
    }
}
