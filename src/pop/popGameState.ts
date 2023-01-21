import { Schema, type, MapSchema } from "@colyseus/schema";
import { PopPlayer } from "./popPlayer";

// This class is a colyseus thing and automagically sends info to the client
export class PopGameState extends Schema {
    @type({ map: PopPlayer })
    players = new MapSchema<PopPlayer>();

    arenaBoundaries = new MapSchema<{ x: number }>();

    something = "This attribute won't be sent to the client-side";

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
