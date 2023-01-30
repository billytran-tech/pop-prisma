import Matter, { Bodies } from "matter-js";
import _ from "lodash";
import { Dart, PopGameState, PopGameStates } from "./popGameState";
import DartManager from "./dartManager";
import { PopBalloon, PopPlayer } from "./popPlayer";

const WALL_WIDTH = 10;

// The pop game
// Includes a reference to the matterjs physics engine and the colyseus room state
export class PopGame {
    worldWidth;
    worldHeight;

    // Matter.js engine
    engine = null;
    // Matter.js world
    world = null;

    // Colyseus room state. Need to update whenever there are updates in the world.
    state: PopGameState = null;

    // Some of the objects in the world we want to track/update
    balloons: { [key: string]: Matter.Body } = {};
    darts: Matter.Body[] = [];

    topWall;
    rightWall;
    bottomWall;
    leftWall;

    dartManager: DartManager;
    pauseGame = false;

    constructor(state, worldWidth: number, worldHeight: number) {
        this.state = state;

        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;

        this.engine = Matter.Engine.create({ gravity: { scale: 0 } });
        this.world = this.engine.world;
        this.init(worldWidth, worldHeight);

        // this.dartManager = new DartManager();
    }

    init(worldWidth: number, worldHeight: number) {
        // Add some boundary in our world
        this.topWall = Bodies.rectangle(
            WALL_WIDTH + worldWidth / 2,
            WALL_WIDTH / 2,
            worldWidth,
            WALL_WIDTH,
            {
                isStatic: true,
                label: "wall-top",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );
        this.rightWall = Bodies.rectangle(
            WALL_WIDTH + worldWidth + WALL_WIDTH / 2,
            WALL_WIDTH + worldHeight / 2,
            WALL_WIDTH,
            worldHeight,
            {
                isStatic: true,
                label: "wall-left",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );
        this.bottomWall = Bodies.rectangle(
            WALL_WIDTH + worldWidth / 2,
            WALL_WIDTH + worldHeight + WALL_WIDTH / 2,
            worldWidth,
            WALL_WIDTH,
            {
                isStatic: true,
                label: "wall-bottom",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );

        this.leftWall = Bodies.rectangle(
            WALL_WIDTH / 2,
            WALL_WIDTH + worldHeight / 2,
            WALL_WIDTH,
            worldHeight,
            {
                isStatic: true,
                label: "wall-left",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );

        Matter.Composite.add(this.world, [
            this.topWall,
            this.rightWall,
            this.bottomWall,
            this.leftWall,
        ]);

        this.initUpdateEvents();
        this.initCollisionEvents();
    }

    // Iterate over the updated bodies from the world and update
    // their positions in the schema
    updateBalloonPositions() {
        for (const key in this.balloons) {
            const bodyBalloon = this.balloons[key];
            const stateBalloon = this.state.balloons.get(bodyBalloon.label);

            stateBalloon.x = bodyBalloon.position.x;
            stateBalloon.y = bodyBalloon.position.y;
        }
    }

    // Does the same thing as updateBalloonPositionsInSchema
    updateDartPositions() {
        this.darts.map((dart, index) => {
            const stateDart = this.state.darts.at(index);
            stateDart.x = dart.position.x;
            stateDart.y = dart.position.y;
        });
    }

    initUpdateEvents() {
        // Update events to sync bodies in the world to the state.
        Matter.Events.on(this.engine, "afterUpdate", () => {
            this.updateBalloonPositions();
            this.updateDartPositions();
        });
    }

    initCollisionEvents() {
        // The collision events
        Matter.Events.on(this.engine, "collisionStart", (event) => {
            const pairs = event.pairs;

            pairs.forEach((pair) => {
                const dartCollision =
                    pair.bodyA.label == "dart" || pair.bodyB.label == "dart";

                if (dartCollision) {
                    if (pair.bodyA.label.startsWith("balloon")) {
                        Matter.Composite.remove(this.world, pair.bodyA);

                        const balloon = this.state.balloons.get(
                            pair.bodyA.label
                        );
                        balloon.popped = true;
                    } else {
                        // this.removePlayer(pair.bodyA.label);
                        Matter.Composite.remove(this.world, pair.bodyB);

                        const balloon = this.state.balloons.get(
                            pair.bodyB.label
                        );
                        balloon.popped = true;
                    }

                    // Check for winner
                    // Prbably should keep a counter. Would be faster than looping
                    const remainingBalloons = Array.from(
                        this.state.balloons.keys()
                    ).filter((key) => {
                        const balloon = this.state.balloons[key];

                        return balloon.popped == false;
                    });

                    console.log("Remaining Balloons", remainingBalloons.length);

                    // Set the winner and pause the game?
                    if (remainingBalloons.length == 1) {
                        this.pauseGame = true;

                        const winningPlayer = this.state.balloons.get(
                            remainingBalloons[0]
                        );

                        this.state.winningPlayer = winningPlayer;
                    }
                }
            });
        });
    }

    addPlayer(sessionId) {
        this.state.players.set(sessionId, new PopPlayer());
    }

    // Adds a balloon Body and updates the state schema
    addBalloon(playerSessionId) {
        const player = this.state.players.get(playerSessionId);
        const currentBalloonLength = Array.from(
            this.state.balloons.keys()
        ).length;

        // This should be its own function or something
        const balloonLabel =
            "balloon" + playerSessionId + `_${currentBalloonLength + 1}`;

        const startX =
            this.worldWidth / 2 + parseInt((Math.random() * 5).toFixed()) - 100;
        const startY =
            this.worldHeight / 2 +
            parseInt((Math.random() * 5).toFixed()) -
            100;

        const newBalloon = Matter.Bodies.circle(startX, startY, 50, {
            isStatic: false,
            restitution: 0.7,
            force: { x: 0.0015, y: 0.0015 },
            friction: 0,
            frictionAir: 0,
            frictionStatic: 0,
            label: balloonLabel,
            collisionFilter: {
                category: 0b1,
                group: 0,
            },
        });

        // Add to world
        Matter.Composite.add(this.world, newBalloon);

        // Update the bookkeeping bits
        this.balloons[balloonLabel] = newBalloon;

        this.state.balloons.set(
            balloonLabel,
            new PopBalloon(
                balloonLabel,
                player,
                newBalloon.position.x,
                newBalloon.position.y
            )
        );
    }

    // removePlayer(sessionId) {
    //     // Remove from world
    //     const player = this.players[sessionId];
    //     // if (!player) return;
    //     Matter.Composite.remove(this.world, player);

    //     // Remove from state
    //     this.state.removePlayer(sessionId);
    // }

    fireDarts(darts: { x: number; y: number; angle: number }[]) {
        const dartBodies = darts.map((dart) => {
            console.log("Firing Dart");
            return this.fireDart(dart.x, dart.y, dart.angle);
        });
        Matter.Composite.add(this.world, dartBodies);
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

    fireDart(x: number, y: number, angle: number) {
        // // const adjustedAngle = angle > 90 ?
        // const xComponent = Math.cos(angle) * 1;
        // const yComponent = Math.sin(angle) * 1;
        const vectors = this.getVectorsFromUnitAngle(angle);

        // console.log("Components", vectors);

        const dart = Matter.Bodies.rectangle(x, y, 50, 50, {
            isStatic: false,
            restitution: 0,
            force: { x: vectors.x * 70, y: vectors.y * 70 },
            mass: 10000,
            friction: 0,
            frictionAir: 0,
            frictionStatic: 0,
            label: "dart",
            collisionFilter: {
                category: 0b100,
                mask: 0b1,
                group: 0,
            },
        });

        this.darts.push(dart);
        this.state.darts.push(new Dart(x, y));

        return dart;
    }
}
