import { Schema, type, MapSchema } from "@colyseus/schema";

const PLAYER_HEIGHT = 100;
const PLAYER_WIDTH = 100;

export class PopPlayer extends Schema {
    @type("number")
    x;

    @type("number")
    y;

    @type("number")
    height;

    @type("number")
    width;

    @type("number")
    angle;

    @type("boolean")
    popped: boolean = false;
}
