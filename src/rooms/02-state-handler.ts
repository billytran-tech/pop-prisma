import { Room, Client } from "colyseus";
import { PopGame } from "../popGame/popGame";
import { PopGameState, PopGameStates } from "../popGame/popGameState";

export class StateHandlerRoom extends Room<PopGameState> {
    maxClients = 4; // Change this

    popGame: PopGame;
    // dartManager: DartManager;

    buyInTime: number = 10000;

    onCreate(options) {
        this.setState(new PopGameState());
        this.popGame = new PopGame(this.state, 592, 592);

        // Register user interactions here
        this.onMessage(
            "buy-balloons",
            (client, message: { balloonCount: number }) => {
                console.log("Got Message to buy balloons");
                console.log(message);

                this.popGame.buyBalloons(
                    client.sessionId,
                    message.balloonCount
                );
            }
        );

        this.setSimulationInterval((deltaTime) => this.update(deltaTime));
    }

    update(deltaTime) {
        this.popGame.onRoomUpdate(deltaTime);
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
