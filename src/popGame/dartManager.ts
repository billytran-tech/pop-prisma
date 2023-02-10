import { range } from "lodash";
import Matter, { Engine } from "matter-js";
import { PopGame } from "./popGame";
import { Dart } from "./popGameState";

const timeBetweenFires = 3000; // Time between when darts are fired

// Probably should go in their own file
// const rightWallOneDart = [180];
// const rightWallTwoDarts = [225, 315];
// const rightWallThreeDarts =
const topRightDartAngles = [225, 205, 245];

// const topWallOneDart = [90];
// const topWallTwoDarts = [135, 225];
// const topWallThreeDarts = [80, 135, 225];
const topLeftDartAngles = [135, 115, 155];

// const bottomWallOneDart = [0];
// const bottomWallTwoDarts = [315, 45];
// const bottomWallThreeDarts = [0, 315, 45];
const bottomLeftDartAngles = [45, 25, 65];

// const leftWallOneDart = [90];
// const leftWallTwoDarts = [135, 45];
// const leftWallThreeDarts = [90, 45, 135];
const bottomRightDartAngles = [315, 295, 335];

class DartManager {
    worldHeight: number;
    worldWidth: number;

    // Some addional offsets to add to the postion of whatever is shooting the darts
    xOffset: number;
    yOffset: number;

    popGame: PopGame;

    completed = false;
    playingStartedAt: number;
    lastFiredAt: number;

    // This is not very elegant. But works for now
    singlesRound: number;
    doublesRound: number;
    tripplesRound: number;

    spikes = false;

    dartNumber: number = 0;

    constructor(
        popGame: PopGame,
        worldHeight: number,
        worldWidth: number,
        xOffset = 0,
        yOffset = 0
    ) {
        this.popGame = popGame;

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
                // this.fireDart(300, 300, 0, true);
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
    getTopLeftCorner() {
        return {
            label: "topLeftCorner",
            x: 0,
            y: 0,
            angles: topLeftDartAngles,
        };
    }

    getTopRightCorner() {
        return {
            label: "topRightCorner",
            x: this.worldWidth + 30,
            y: 0,
            angles: topRightDartAngles,
        };
    }

    getBottomRightCorner() {
        return {
            label: "bottomRightCorner",
            x: this.worldWidth,
            y: this.worldHeight,
            angles: bottomRightDartAngles,
        };
    }

    getBottomLeftCorner() {
        return {
            label: "bottomLeftCorner",
            x: 0,
            y: this.worldHeight + 30,
            angles: bottomLeftDartAngles,
        };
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
                originLabel: wall.label,
            };
        });

        this.fireDarts(darts);
    }

    fireDarts(
        darts: { x: number; y: number; angle: number; originLabel: string }[]
    ) {
        const dartBodies = darts.map((dart) => {
            console.log("Firing Dart");
            return this.fireDart(
                dart.x,
                dart.y,
                dart.angle,
                false,
                dart.originLabel
            );
        });
        Matter.Composite.add(this.popGame.world, dartBodies);
    }

    getVectorsFromUnitAngle(angle: number) {
        let xCorrection = 1;
        let yCorrection = -1;

        // Second Quadrant
        if (angle > 90 && angle < 180) {
            // adjustedAngle = angle - 45;
        } else if (angle >= 180 && angle < 270) {
            // Third Quad
            // adjustedAngle = angle - 180;
            yCorrection = -1;
        } else if (angle > 270) {
            // adjustedAngle = angle - 270;
        } else {
            // adjustedAngle = angle;
        }
        return {
            x: Math.sin(angle * (Math.PI / 180)) * xCorrection,
            y: Math.cos(angle * (Math.PI / 180)) * yCorrection,
        };
    }

    // TODO: Refactor for less parameters
    fireDart(
        x: number,
        y: number,
        angle: number,
        single = false,
        origin = null
    ) {
        const vectors = this.getVectorsFromUnitAngle(angle);

        console.log("Components", vectors);

        const dartLabel = `dart_${this.dartNumber}_${origin}`;
        const dart = Matter.Bodies.rectangle(x, y, 5, 50, {
            isStatic: false,
            restitution: 0,
            force: { x: vectors.x * 10, y: vectors.y * 10 },
            mass: 1000,
            friction: 0,
            frictionAir: 0,
            frictionStatic: 0,
            label: dartLabel,
            collisionFilter: {
                category: 0b100,
                mask: 0b1,
                group: 0,
            },
        });
        console.log("Dart XY", dart.position.x, dart.position.y);

        // TODO: Combine classes that have a matterjs body
        // and also have a schema
        this.popGame.darts.push(dart); // These are the Matter JS bodies.
        this.popGame.state.darts.push(
            new Dart(dartLabel, x, y, dart.velocity.x, dart.velocity.y, angle)
        );
        this.dartNumber++;

        Matter.Body.rotate(dart, angle);
        if (single) Matter.Composite.add(this.popGame.world, dart);

        return dart;
    }

    // Returns one of the four predefined wall positions
    getRandomWallPosition() {
        const roll = Math.floor(Math.random() * 4);
        console.log("Random Wall", roll);

        switch (roll) {
            case 0: {
                return this.getTopLeftCorner();
            }
            case 1: {
                return this.getTopRightCorner();
            }
            case 2: {
                return this.getBottomRightCorner();
            }
            case 3: {
                return this.getBottomLeftCorner();
            }
        }
    }
}
export default DartManager;
