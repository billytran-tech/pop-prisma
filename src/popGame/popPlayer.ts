import { Schema, type, MapSchema } from "@colyseus/schema";

const PLAYER_HEIGHT = 100;
const PLAYER_WIDTH = 100;

export class PopBalloon extends Schema {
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

    @type("string")
    label: string;

    constructor(label: string, x: number, y: number) {
        super();

        this.x = x;
        this.y = y;
        this.label = label;
    }
}

export class PopPlayer extends Schema {
    @type({ map: PopBalloon })
    balloons = new MapSchema<PopBalloon>();

    // The number of the balloons the player starts with at the beginning of the round
    @type("number")
    startingBalloons: number = 1;

    // The starting balloons number decremented as they get poppe
    @type("number")
    remainingBalloons: number = 1;

    @type("number")
    credits: number = 50; // Number of credits in lamport?
}
