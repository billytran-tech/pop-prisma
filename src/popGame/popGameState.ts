import { Schema, type, MapSchema, ArraySchema } from "@colyseus/schema";
import { PopPlayer } from "./popPlayer";

export const PopGameStates = {
    initializing: "initializing",
    starting: "starting",
    betting: "betting",
    running: "running", // The round is running
    intermission: "intermission", // The summary time after a round has run
    gameOver: "game-over",
};

export class Dart extends Schema {
    @type("number")
    x: number = 0;
    @type("number")
    y: number = 0;

    constructor(x: number, y: number) {
        super();

        this.x = x;
        this.y = y;
    }
}

// This class is a colyseus thing and automagically sends info to the client
export class PopGameState extends Schema {
    @type("string")
    currentGameState: string = PopGameStates.initializing;

    @type({ map: PopPlayer })
    players = new MapSchema<PopPlayer>();

    @type("boolean")
    pauseGame: boolean = false;

    @type([Dart]) darts = new ArraySchema<Dart>();

    @type("string")
    winningPlayer;

    createPlayer(sessionId: string) {
        this.players.set(sessionId, new PopPlayer());
    }

    removePlayer(sessionId: string) {
        this.players.delete(sessionId);
    }

    movePlayer(sessionId: string, movement: any) {
        if (movement.x) {
            this.players.get(sessionId).x += movement.x * 10;
        } else if (movement.y) {
            this.players.get(sessionId).y += movement.y * 10;
        }
    }
}
