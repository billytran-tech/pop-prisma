import { Room, Client } from "colyseus";
import { Schema, type, MapSchema } from "@colyseus/schema";
import Matter, { Bodies } from "matter-js";
import { PopGameEngine } from "../pop/popGameEngine";
import { PopGameState, PopGameStates } from "../pop/popGameState";
import _ from "lodash";

export class StateHandlerRoom extends Room<PopGameState> {
    maxClients = 4;
    engine: PopGameEngine;

    gameStartTime = new Date().getTime();
    dartsFired = false;

    // // Check the current state
    // if (timeSinceStart < 5000) {
    //     this.state.currentGameState = PopGameStates.starting;
    // } else if (timeSinceStart >= 5000 && timeSinceStart < 10000) {
    //     this.state.currentGameState = PopGameStates.betting;
    // } else if (timeSinceStart >= 10000) {
    //     this.state.currentGameState = PopGameStates.running;
    // }

    onCreate(options) {
        this.setState(new PopGameState());
        this.engine = new PopGameEngine(this.state, 1000, 1000);

        this.setSimulationInterval((deltaTime) => this.update(deltaTime));
    }

    update(deltaTime) {
        const timeSinceStart = new Date().getTime() - this.gameStartTime;

        // State Machine and Fire "Darts from here"

        // Check the current state
        if (timeSinceStart < 5000) {
            this.engine.state.currentGameState = PopGameStates.starting;
            Matter.Engine.update(this.engine.engine, deltaTime);
        } else if (timeSinceStart >= 5000 && timeSinceStart < 10000) {
            if (!this.dartsFired) {
                this.engine.fireDarts([
                    {
                        x: this.engine.worldWidth + 100,
                        y: this.engine.worldHeight / 2,
                        angle: 315,
                    },
                    // {
                    //     x: this.engine.worldWidth - 100,
                    //     y: this.engine.worldHeight / 2,
                    //     angle: 180,
                    // },
                ]);
                this.dartsFired = true;
            }

            this.engine.state.currentGameState = PopGameStates.betting;
            Matter.Engine.update(this.engine.engine, deltaTime);
        } else if (timeSinceStart >= 10000) {
            this.engine.state.currentGameState = PopGameStates.running;
            Matter.Engine.update(this.engine.engine, deltaTime);
        }

        // Matter.Engine.update(this.engine.engine, deltaTime);
    }

    onAuth(client, options, req) {
        return true;
    }

    onJoin(client: Client) {
        client.send("hello", "world");
        // this.engine.addPlayer(client.sessionId);

        _.range(15).map((idx) => {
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
