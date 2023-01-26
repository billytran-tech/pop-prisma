import { Room, Client } from "colyseus";
import { Schema, type, MapSchema } from "@colyseus/schema";
import Matter, { Bodies } from "matter-js";
import { PopGameEngine } from "../pop/popGameEngine";
import { PopGameState, PopGameStates } from "../pop/popGameState";
import _ from "lodash";
import DartManager from "../pop/dartManager";

export class StateHandlerRoom extends Room<PopGameState> {
    maxClients = 4;
    engine: PopGameEngine;
    dartManager: DartManager;

    gameStartTime = new Date().getTime();

    onCreate(options) {
        this.setState(new PopGameState());
        this.engine = new PopGameEngine(this.state, 1000, 1000);
        this.dartManager = new DartManager(this.engine, 1000, 1000);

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

        _.range(20).map((idx) => {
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
