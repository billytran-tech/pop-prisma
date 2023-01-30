import { Room, Client } from "colyseus";
import Matter from "matter-js";
import { PopGame } from "../popGame/popGame";
import { PopGameState, PopGameStates } from "../popGame/popGameState";
import _, { range } from "lodash";
import DartManager from "../popGame/dartManager";

export class StateHandlerRoom extends Room<PopGameState> {
    maxClients = 4; // Change this

    popGame: PopGame;
    dartManager: DartManager;
    gameStartTime = new Date().getTime();

    buyInTime: number = 10000;

    balloonsCreated = false;

    onCreate(options) {
        this.setState(new PopGameState());
        this.popGame = new PopGame(this.state, 1000, 1000);
        this.dartManager = new DartManager(this.popGame, 1000, 1000);

        // Register user interactions here
        this.onMessage(
            "buy-balloons",
            (client, message: { balloonCount: number }) => {
                // By balloons
                // this.popGame.addBalloons
            }
        );

        // // Testing pretending to credit the account
        // // This is the message the client sends to the backend to deposit some sol
        // this.onMessage("credit", async (client, message: { jwt: string }) => {
        //     console.log("Received Credit Message", message);
        //     const userWallet = auth.getUserForMessage(message);

        //     if (!userWallet) return { err: "Auth token is invalid" };

        //     const dummyMessageAmount = 1 * LAMPORTS_PER_SOL;
        //     const creditResult = await credits.deposit(
        //         userWallet,
        //         dummyMessageAmount
        //     ); // In the future we'll have to pass in the encoded TX
        //     // return { msg: "Account credited", newBalance: 100 };

        //     // Probably could have done this with a tern
        //     if (creditResult.err) {
        //         client.send("deposit-processed", creditResult);
        //     } else {
        //         const message = {
        //             updatedBalance: Number(creditResult.updatedBalance.amount),
        //         };

        //         client.send("deposit-processed", message);
        //     }
        // });

        this.setSimulationInterval((deltaTime) => this.update(deltaTime));
    }

    update(deltaTime) {
        const timeSinceStart = new Date().getTime() - this.gameStartTime;

        // Whack time based state machine
        // This should go somewhere else
        if (timeSinceStart < 5000) {
            this.state.currentGameState = PopGameStates.betting;
            // console.log("Buy in period");
        } else if (timeSinceStart >= 5000) {
            this.state.currentGameState = PopGameStates.running;

            // Created the player's baloons if we haven't yet
            if (!this.balloonsCreated) {
                // If the balloons havent been created yet
                this.balloonsCreated = true;

                Array.from(this.state.players.keys()).map((sessionId) => {
                    const player = this.state.players.get(sessionId);
                    range(player.startingBalloons).map((idx) => {
                        this.popGame.addBalloon(sessionId);
                    });
                });
            }

            this.dartManager.run(); // Fire darts if its time to. Probably should have this down a level

            Matter.Engine.update(this.popGame.engine, deltaTime); // This triggers the afterUpdate in the PopGame Class
        }
    }

    onAuth(client, options, req) {
        return true;
    }

    // When an individual joins the room
    onJoin(client: Client) {
        console.log("Client Joined Session!");
        // console.log(client);

        this.popGame.addPlayer(client.sessionId);
    }

    onLeave(client) {
        this.popGame.removePlayer(client.sessionId);
    }

    onDispose() {
        console.log("Dispose StateHandlerRoom");
    }
}
