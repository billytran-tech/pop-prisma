import { Room, Client } from "colyseus";
import { Schema, type, MapSchema } from "@colyseus/schema";
import Matter, { Bodies } from "matter-js";
import { PopGameEngine } from "../pop/popGameEngine";
import { PopGameState } from "../pop/popGameState";
import _ from "lodash";

export class StateHandlerRoom extends Room<PopGameState> {
    maxClients = 4;
    engine: PopGameEngine;

    onCreate(options) {
        console.log("StateHandlerRoom created!", options);

        this.setState(new PopGameState());
        this.engine = new PopGameEngine(this.state, 1000, 1000);

        this.onMessage("move", (client, data) => {
            console.log(
                "StateHandlerRoom received message from",
                client.sessionId,
                ":",
                data
            );
            this.engine.processPlayerAction(client.sessionId, data);
        });
        this.setSimulationInterval((deltaTime) => this.update(deltaTime));
    }

    update(deltaTime) {
        Matter.Engine.update(this.engine.engine, deltaTime);
    }

    onAuth(client, options, req) {
        return true;
    }

    onJoin(client: Client) {
        client.send("hello", "world");
        this.engine.addPlayer(client.sessionId);

        _.range(5).map((idx) => {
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
