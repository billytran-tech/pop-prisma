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

    constructor(x: number, y: number) {
        super();

        this.x = x;
        this.y = y;
    }
}

export class PopPlayer extends Schema {
    @type({ map: PopBalloon })
    balloons = new MapSchema<PopBalloon>();

    @type("number")
    startingBalloons: number = 1;

    @type("number")
    credits: number; // Number of credits in lamport?
}
