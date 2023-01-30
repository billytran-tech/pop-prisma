import { range } from "lodash";
import { Engine } from "matter-js";
import { PopGame } from "./popGame";

const timeBetweenFires = 3000; // Time between when darts are fired

// Probably should go in their own file
// const rightWallOneDart = [180];
// const rightWallTwoDarts = [225, 315];
// const rightWallThreeDarts =
const rightWallDartAngles = [270, 225, 315];

// const topWallOneDart = [90];
// const topWallTwoDarts = [135, 225];
// const topWallThreeDarts = [80, 135, 225];
const topWallDartAngles = [180, 135, 225];

// const bottomWallOneDart = [0];
// const bottomWallTwoDarts = [315, 45];
// const bottomWallThreeDarts = [0, 315, 45];
const bottomWallDartAngles = [0, 315, 45];

// const leftWallOneDart = [90];
// const leftWallTwoDarts = [135, 45];
// const leftWallThreeDarts = [90, 45, 135];
const leftWallDartAngles = [90, 45, 135];

class DartManager {
    worldHeight: number;
    worldWidth: number;

    // Some addional offsets to add to the postion of whatever is shooting the darts
    xOffset: number;
    yOffset: number;

    engine: PopGame;

    completed = false;
    playingStartedAt: number;
    lastFiredAt: number;

    // This is not very elegant. But works for now
    singlesRound: number;
    doublesRound: number;
    tripplesRound: number;

    spikes = false;

    constructor(
        engine: PopGame,
        worldHeight: number,
        worldWidth: number,
        xOffset = 0,
        yOffset = 0
    ) {
        this.engine = engine;

        this.singlesRound = 4; // Fire four times
        this.doublesRound = 4;
        this.tripplesRound = 4;

        this.worldHeight = worldHeight;
        this.worldWidth = worldWidth;
        this.yOffset = yOffset;
        this.xOffset = xOffset;
    }

    // // Marks the current time so that we can do stuff accordingly
    // setPlayingStarted(playStarted: boolean) {
    //     // this.playingStartedAt = new Date().getTime();
    //     // console.log("Playing has started at", this.playingStartedAt);
    // }

    // Update state of the dart manager. Do anything you have to
    private update() {}

    run() {
        const now = new Date().getTime();
        const timeSinceLastFiring = this.lastFiredAt
            ? now - this.lastFiredAt
            : timeBetweenFires;

        // Time to fire
        if (timeSinceLastFiring >= timeBetweenFires) {
            // Fire singles
            if (this.singlesRound > 0) {
                console.log("Firing single");
                this.singlesRound--;
                this.fireRandomWall(1);
            }

            if (this.doublesRound > 0 && this.singlesRound == 0) {
                console.log("Firing Doubles");
                this.doublesRound--;
                this.fireRandomWall(2);
            }

            if (
                this.tripplesRound > 0 && // Not elegant lol
                this.singlesRound == 0 &&
                this.doublesRound == 0
            ) {
                console.log("Firing Tripples");
                this.tripplesRound--;
                this.fireRandomWall(3);
            }

            this.lastFiredAt = now;
        }
    }

    isCompleted() {
        return this.completed;
    }

    getSetFiringPositions() {}

    // Hard coded stuff for walls
    topWallPosition() {
        return {
            label: "topWall",
            x: this.worldWidth / 2,
            y: this.yOffset,
            angles: topWallDartAngles,
        };
    }

    rightWallPosition() {
        return {
            label: "rightWall",
            x: this.worldWidth,
            y: this.worldHeight / 2,
            angles: rightWallDartAngles,
        };
    }

    bottomWallPosition() {
        return {
            label: "bottomWall",
            x: this.worldWidth / 2,
            y: this.worldHeight + this.yOffset,
            angles: bottomWallDartAngles,
        };
    }

    getLeftWallPosition() {
        return {
            label: "leftWall",
            x: this.xOffset,
            y: this.worldHeight / 2,
            angles: leftWallDartAngles,
        };
    }

    fireLeftWall(numberOfDarts: number) {
        const leftWallPosition = this.getLeftWallPosition();
        const darts = [];
    }

    fireRandomWall(numberOfDarts: number) {
        const wall = this.getRandomWallPosition();
        console.log(wall);

        const angles =
            numberOfDarts == 2 ? [...wall.angles.slice(1)] : [...wall.angles];
        console.log(angles);
        const darts = range(numberOfDarts).map((idx) => {
            return {
                x: wall.x,
                y: wall.y,
                angle: angles.shift(),
            };
        });

        this.engine.fireDarts(darts);
    }

    // Returns one of the four predefined wall positions
    getRandomWallPosition() {
        const roll = Math.floor(Math.random() * 4);
        console.log("Random Wall", roll);

        switch (roll) {
            case 0: {
                return this.topWallPosition();
            }
            case 1: {
                return this.rightWallPosition();
            }
            case 2: {
                return this.bottomWallPosition();
            }
            case 3: {
                return this.getLeftWallPosition();
            }
        }
    }
}
export default DartManager;
