import Matter, { Bodies } from "matter-js";
import _ from "lodash";
import {
    Dart,
    PopGameState,
    PopGameStates,
    WorldDimensions,
} from "./popGameState";
import DartManager from "./dartManager";
import { PopBalloon, PopPlayer } from "./popPlayer";

const WALL_WIDTH = 10;

// The pop game
// Includes a reference to the matterjs physics engine and the colyseus room state
export class PopGame {
    // TODO: Organize these class variables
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

    // TODO: Switch to basing things off of the rooms delta time
    // We should probably base things off of the rooms deltaTime. Not
    // RL time
    gameStartTime = new Date().getTime();

    balloonsCreated = false;

    constructor(state, worldWidth: number, worldHeight: number) {
        this.state = state;
        this.state.worldDimensions = new WorldDimensions(
            worldWidth,
            worldHeight
        );

        console.log(
            "CREATED WORLD DIM",
            this.state.worldDimensions.x,
            this.state.worldDimensions.y
        );

        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;

        this.engine = Matter.Engine.create({ gravity: { scale: 0 } });
        this.world = this.engine.world;
        this.init(worldWidth, worldHeight);

        console.log(this.state.worldDimensions);
        this.dartManager = new DartManager(
            this,
            this.state.worldDimensions.height,
            this.state.worldDimensions.width
        );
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

    // Kind of the main Loop?
    onRoomUpdate(deltaTime) {
        const timeSinceStart = new Date().getTime() - this.gameStartTime;

        // Whack time based state machine
        // This should go somewhere else
        if (timeSinceStart < 5000) {
            this.state.currentGameState = PopGameStates.betting;
            // console.log("Buy in period");
        } else if (timeSinceStart >= 5000) {
            this.state.currentGameState = PopGameStates.running;

            // Created the player's baloons if we haven't yet
            if (!this.balloonsCreated) {
                // If the balloons havent been created yet
                this.balloonsCreated = true;

                Array.from(this.state.players.keys()).map((sessionId) => {
                    const player = this.state.players.get(sessionId);
                    _.range(player.startingBalloons).map((idx) => {
                        this.addBalloon(sessionId);
                    });
                });
            }

            // this.dartManager.run(); // Fire darts if its time to. Probably should have this down a level

            Matter.Engine.update(this.engine, deltaTime); // This triggers the afterUpdate in the PopGame Class
        }
    }

    // Iterate over the updated bodies from the world and update
    // their positions in the schema
    updateBalloonPositions() {
        for (const key in this.balloons) {
            const bodyBalloon = this.balloons[key];
            const stateBalloon = this.state.balloons[bodyBalloon.label];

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
                        ).label;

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
            restitution: 0.95,
            force: { x: 0.1155, y: 0.1155 },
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
}
