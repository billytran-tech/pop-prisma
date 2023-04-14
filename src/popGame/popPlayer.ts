import { Schema, type } from "@colyseus/schema";

import { BalloonState } from "./popGameState";

export class PopPlayer extends Schema {
    // The number of the balloons the player starts with at the beginning of the round
    @type("number")
    startingBalloons: number = 0;

    // The starting balloons number decremented as they get poppe
    @type("number")
    remainingBalloons: number = 0;

    @type("number")
    credits: number;

    @type("string")
    sessionId: string;

    @type("string")
    balloonColor: string;

    @type("string")
    wallet: string;

    @type("string")
    chatHandle: string;

    @type("number")
    inactiveRounds: number = 0;

    constructor(
        sessionId: string,
        balloonColor: string,
        startingBalloons: number,
        remainingBallons: number,
        chatHandle: string,
        inactiveRounds: number,
        wallet: string
    ) {
        super();

        this.sessionId = sessionId;
        this.balloonColor = balloonColor;
        this.startingBalloons = startingBalloons;
        this.remainingBalloons = remainingBallons;
        this.chatHandle = chatHandle;
        this.inactiveRounds = inactiveRounds;
        this.wallet = wallet;
    }
}

export class PopSpectator extends Schema {
    @type("string")
    sessionId: string;

    @type("string")
    wallet: string;

    constructor(sessionId: string, wallet: string) {
        super();

        this.sessionId = sessionId;
        this.wallet = wallet;
    }
}

export class PopBalloon extends Schema {
    @type("number")
    x: number;

    @type("number")
    y: number;

    @type("number")
    height: number;

    @type("number")
    width: number;

    @type("number")
    angle: number;

    @type("number")
    balloonState: number;

    @type("string")
    label: string;

    @type(PopPlayer)
    owner: PopPlayer;

    constructor(label: string, owner: PopPlayer, x: number, y: number) {
        super();

        this.x = x;
        this.y = y;
        this.label = label;
        this.balloonState = BalloonState.unpopped;
        this.owner = owner;
    }
}
