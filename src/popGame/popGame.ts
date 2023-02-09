import Matter, { Bodies } from "matter-js";
import _ from "lodash";
import {
    BalloonState,
    PopGameState,
    PopGameStates,
    WorldDimensions,
} from "./popGameState";
import DartManager from "./dartManager";
import { PopBalloon, PopPlayer } from "./popPlayer";
import { MapSchema, ArraySchema } from "@colyseus/schema";
import { Dart } from "./popGameState";

const WALL_WIDTH = 10;

// The pop game
// Includes a reference to the matterjs physics engine and the colyseus room state
export class PopGame {
    // TODO: Organize these class variables

    displayIdCounter: number;

    // Matter.js engine
    engine = null;
    // Matter.js world
    world = null;

    // Colyseus room state. Need to update whenever there are updates in the world.
    state: PopGameState = null;

    worldDimensions: WorldDimensions;
    topWall;
    rightWall;
    bottomWall;
    leftWall;
    topRightBallista;
    topLeftBallista;
    bottomRightBallista;
    bottomLeftBallista;

    balloons: { [key: string]: Matter.Body } = {};

    dartManager: DartManager;
    darts: Matter.Body[] = [];

    pauseGame = false;

    // TODO: Switch to basing things off of the rooms delta time
    // We should probably base things off of the rooms deltaTime. Not
    // RL time
    gameStartTime = new Date().getTime();

    balloonsCreated = false;

    constructor(state, worldWidth: number, worldHeight: number) {
        this.state = state;

        this.worldDimensions = new WorldDimensions(worldWidth, worldHeight);
        this.state.worldDimensions = this.worldDimensions;

        console.log(JSON.stringify(this.worldDimensions));

        this.engine = Matter.Engine.create({ gravity: { scale: 0 } });
        this.world = this.engine.world;
        this.init(this.worldDimensions.width, this.worldDimensions.height);

        this.dartManager = new DartManager(
            this,
            this.worldDimensions.height,
            this.worldDimensions.width
        );

        this.displayIdCounter = 0;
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

        this.topRightBallista = Bodies.circle(
            WALL_WIDTH + worldWidth + WALL_WIDTH / 2,
            WALL_WIDTH / 2,
            34,
            {
                isStatic: true,
                label: "top-right-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );

        this.topLeftBallista = Bodies.circle(
            WALL_WIDTH / 2,
            WALL_WIDTH / 2,
            34,
            {
                isStatic: true,
                label: "top-left-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );

        this.bottomLeftBallista = Bodies.circle(
            WALL_WIDTH / 2,
            WALL_WIDTH / 2 + worldHeight + WALL_WIDTH / 2,
            34,
            {
                isStatic: true,
                label: "bottom-left-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
            }
        );

        this.bottomRightBallista = Bodies.circle(
            WALL_WIDTH + worldWidth + WALL_WIDTH / 2,
            WALL_WIDTH + worldHeight + WALL_WIDTH / 2,
            34,
            {
                isStatic: true,
                label: "bottom-right-ballista",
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
            this.topRightBallista,
            this.topLeftBallista,
            this.bottomLeftBallista,
            this.bottomRightBallista,
        ]);

        this.initUpdateEvents();
        this.initCollisionEvents();
    }

    // Kind of the main Loop?
    onRoomUpdate(deltaTime) {
        const timeSinceStart = new Date().getTime() - this.gameStartTime;
        // console.log(timeSinceStart);

        // Whack time based state machine
        // This should go somewhere else
        if (timeSinceStart < 7500) {
            this.state.currentGameState = PopGameStates.betting;
            // console.log("Buy in period");
        } else if (timeSinceStart >= 7500 && timeSinceStart < 30000) {
            // console.log("Running");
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

            this.dartManager.run(); // Fire darts if its time to. Probably should have this down a level

            Matter.Engine.update(this.engine, deltaTime); // This triggers the afterUpdate in the PopGame Class
        } else if (timeSinceStart >= 30000) {
            console.log("resetting");
            // Clear all of the stuff

            // Reset the clock
            this.balloonsCreated = false;

            // Clear the board
            // Balloons
            Object.entries(this.balloons).map((keyValue) => {
                Matter.Composite.remove(this.world, keyValue[1]);
            });
            this.balloons = {};
            this.state.balloons = new MapSchema<PopBalloon>();

            // Darts
            this.darts.map((dart) => {
                Matter.Composite.remove(this.world, dart);
            });
            this.darts = [];
            this.state.darts = new ArraySchema<Dart>();

            this.gameStartTime = new Date().getTime();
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

            stateDart.velocity.x = dart.velocity.x;
            stateDart.velocity.y = dart.velocity.y;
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
                    pair.bodyA.label.startsWith("dart") ||
                    pair.bodyB.label.startsWith("dart");

                if (dartCollision) {
                    if (pair.bodyA.label.startsWith("balloon")) {
                        Matter.Composite.remove(this.world, pair.bodyA);

                        const balloon = this.state.balloons.get(
                            pair.bodyA.label
                        );
                        console.log("Setting balloon", BalloonState.popped);
                        balloon.balloonState = BalloonState.popped;
                    } else {
                        // this.removePlayer(pair.bodyA.label);
                        Matter.Composite.remove(this.world, pair.bodyB);

                        const balloon = this.state.balloons.get(
                            pair.bodyB.label
                        );
                        console.log("Setting balloon", BalloonState.popped);
                        balloon.balloonState = BalloonState.popped;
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
                    if (remainingBalloons.length == 0) {
                        this.pauseGame = true;

                        // const winningPlayer = this.state.balloons.get(
                        //     remainingBalloons[0]
                        // ).label;

                        this.state.winningPlayer = "test";
                    }
                }
            });
        });
    }

    addPlayer(sessionId) {
        // const currentPlayerCount = this.state.players.entries.length;
        // console.log(this.state.players);

        this.state.players.set(
            sessionId,
            new PopPlayer(sessionId, this.displayIdCounter)
        );
        this.displayIdCounter++;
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

        const startX = parseInt((Math.random() * 500).toFixed()) + 10;
        const startY = parseInt((Math.random() * 500).toFixed()) + 10;

        const newBalloon = Matter.Bodies.circle(startX, startY, 17, {
            isStatic: false,
            restitution: 0.85,
            force: { x: -0.005, y: -0.005 },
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
}
