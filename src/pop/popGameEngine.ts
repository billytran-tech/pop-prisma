import Matter, { Bodies } from "matter-js";
import _ from "lodash";
import { Dart, PopGameState, PopGameStates } from "./popGameState";
import DartManager from "./dartManager";

const WALL_WIDTH = 10;

export class PopGameEngine {
    // Matter.js engine
    engine = null;
    // Matter.js world
    world = null;
    // Colyseus room state. Need to update whenever there are updates in the world.
    state: PopGameState = null;

    // Some of the objects in the world we want to track/update
    players = {};

    dartManager: DartManager;
    darts: Matter.Body[] = [];

    topWall;
    rightWall;
    bottomWall;
    leftWall;

    worldWidth;
    worldHeight;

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

    initUpdateEvents() {
        // Update events to sync bodies in the world to the state.
        Matter.Events.on(this.engine, "afterUpdate", () => {
            // Update player positions
            for (const key in this.players) {
                // Make sure we still have the player in the world or state.
                if (!this.state.players.get(key) || !this.players[key]) {
                    continue;
                }

                this.state.players.get(key).x = this.players[key].position.x;
                this.state.players.get(key).y = this.players[key].position.y;
                this.state.players.get(key).angle = this.players[key].angle;
            }

            this.darts.map((dart, index) => {
                const stateDart = this.state.darts.at(index);
                stateDart.x = dart.position.x;
                stateDart.y = dart.position.y;
            });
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
                    if (pair.bodyA.label.charAt(0) == "b") {
                        // this.removePlayer(pair.bodyA.label);
                        Matter.Composite.remove(this.world, pair.bodyA);
                        const player = this.state.players.get(pair.bodyA.label);
                        player.popped = true;
                    }

                    if (pair.bodyB.label.charAt(0) == "b") {
                        // this.removePlayer(pair.bodyA.label);
                        Matter.Composite.remove(this.world, pair.bodyB);

                        const player = this.state.players.get(pair.bodyB.label);
                        player.popped = true;
                    }

                    // Check for winner
                    const remainingBalloons = Array.from(
                        this.state.players.keys()
                    ).filter((key) => {
                        const player = this.state.players[key];

                        // console.log("filter");
                        // console.log("Player", player);

                        return player.popped == false;
                    });

                    console.log("Remaining Baloons", remainingBalloons.length);
                    // Set the winner
                    if (remainingBalloons.length == 1) {
                        this.pauseGame = true;
                        this.state.winningPlayer = remainingBalloons[0];
                    }
                }
            });
        });
    }

    addPlayer(sessionId) {
        const startX =
            this.worldWidth / 2 + parseInt((Math.random() * 5).toFixed()) - 100;
        const startY =
            this.worldHeight / 2 +
            parseInt((Math.random() * 5).toFixed()) -
            100;

        // const startX = this.worldWidth - 10;
        // const startY = this.worldHeight / 2;

        const newPlayer = Matter.Bodies.circle(startX, startY, 50, {
            isStatic: false,
            restitution: 0.7,
            force: { x: 0.0015, y: 0.0015 },
            friction: 0,
            frictionAir: 0,
            frictionStatic: 0,
            label: sessionId,
            collisionFilter: {
                category: 0b1,
                group: 0,
            },
        });

        this.players[sessionId] = newPlayer;

        // Add to world
        Matter.Composite.add(this.world, newPlayer);

        // Add to state
        this.state.createPlayer(sessionId);
    }

    removePlayer(sessionId) {
        // Remove from world
        const player = this.players[sessionId];
        // if (!player) return;
        Matter.Composite.remove(this.world, player);

        // Remove from state
        this.state.removePlayer(sessionId);
    }

    // processPlayerAction(sessionId, data) {
    //     const worldPlayer = this.players[sessionId];
    //     if (!worldPlayer) {
    //         return;
    //     }

    //     const currentVelocity = worldPlayer.velocity;
    //     let newVx = currentVelocity.x;
    //     let newVy = currentVelocity.y;

    //     // Modify velocity based on data received from clients.
    //     if (data.vx) {
    //         if (Math.abs(data.vx + newVx) < 100) {
    //             newVx += data.vx;
    //         }
    //     }

    //     if (data.vy) {
    //         if (Math.abs(data.vy + newVy) < 100) {
    //             newVy += data.vy;
    //         }
    //     }

    //     // Update in the world
    //     Matter.Body.setVelocity(worldPlayer, { x: newVx, y: newVy });

    //     // Update in the state
    //     this.state.players.get(sessionId).vx = newVx;
    //     this.state.players.get(sessionId).vy = newVy;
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

        console.log("Components", vectors);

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
