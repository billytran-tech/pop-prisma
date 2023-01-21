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

        // this.onMessage("move", (client, data) => {
        //     console.log(
        //         "StateHandlerRoom received message from",
        //         client.sessionId,
        //         ":",
        //         data
        //     );
        //     this.engine.processPlayerAction(client.sessionId, data);
        // });
        this.setSimulationInterval((deltaTime) => this.update(deltaTime));
    }

    update(deltaTime) {
        const timeSinceStart = new Date().getTime() - this.gameStartTime;

        // Check the current state
        if (timeSinceStart < 5000) {
            this.engine.state.currentGameState = PopGameStates.starting;
        } else if (timeSinceStart >= 5000 && timeSinceStart < 10000) {
            this.engine.fireDart();
            this.engine.state.currentGameState = PopGameStates.betting;
        } else if (timeSinceStart >= 10000) {
            this.engine.state.currentGameState = PopGameStates.running;
        }

        if (this.engine.state.betting == PopGameStates.betting) return;
        Matter.Engine.update(this.engine.engine, deltaTime);
    }

    onAuth(client, options, req) {
        return true;
    }

    onJoin(client: Client) {
        client.send("hello", "world");
        this.engine.addPlayer(client.sessionId);

        _.range(30).map((idx) => {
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
