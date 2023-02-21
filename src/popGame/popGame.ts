import Matter, { Bodies } from "matter-js";
import _ from "lodash";
import {
    BalloonState,
    PopGameState,
    PopGameStates,
    WorldDimensions,
    Dart,
} from "./popGameState";
import DartManager from "./dartManager";
import { PopBalloon, PopPlayer, StartingBalloonColors } from "./popPlayer";
import { MapSchema } from "@colyseus/schema";
import Credits from "../popGame/credits";
import {
    Keypair,
    Transaction,
    SystemProgram,
    PublicKey,
    LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import db from "../popGame/db";

// TODO: Put all of these into some gameconfig record/object
const GAME_TIME_LENGTH = 30000; // Game time in ms\
const DART_SPEED = 10; // unitless unit per second?
const BALLOON_SPEED = 3;
const MAX_PLAYER_BALLOON_COUNT = 20;
const HOUSE_CUT = 0.05;
const STARTING_BET_TIME = 15000; // 15 Seconds

// TODO: Refactor this bit to have multiple balloon Costs per room
const COST_PER_BALLOON = 0.1; // In Credits
const CREDIT_PER_SOL = 100;

const popKeypair = Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(process.env.TEST_WALLET!))
);

// TODO: Refactor this mess
// The pop game
// Includes a reference to the matterjs physics engine and the colyseus room state
export class PopGame {
    // TODO: Organize these class variables. Some of these should probably just go on the "State" object
    // Matter.js engine
    engine = null;
    // Matter.js world
    world = null;
    // Colyseus room state. Need to update whenever there are updates in the world.
    state: PopGameState = null;
    worldDimensions: WorldDimensions;
    wallWidth: number;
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
    darts: { [key: string]: Matter.Body } = {};
    pauseGame = false;

    // TODO: Switch to basing things off of the rooms delta time
    // We should probably base things off of the rooms deltaTime. Not
    // RL time
    gameStartTime = new Date().getTime();

    balloonsCreated = false;
    hasBeenCleared = false;
    gameOverAt;
    availableBalloonColors = [...StartingBalloonColors];
    gameRecordId: number; // The id column in the database so we can tie debits back to this game
    creatingGameRecord = false;
    playersReady = false;

    constructor(
        state,
        worldWidth: number,
        worldHeight: number,
        wallWidth: number
    ) {
        this.state = state;

        this.worldDimensions = new WorldDimensions(worldWidth, worldHeight);
        this.state.worldDimensions = this.worldDimensions;

        this.engine = Matter.Engine.create({ gravity: { scale: 0 } });
        this.world = this.engine.world;
        this.wallWidth = wallWidth;
        this.init(this.worldDimensions.width, this.worldDimensions.height);

        this.dartManager = new DartManager(
            this,
            this.worldDimensions.height,
            this.worldDimensions.width,
            this.wallWidth
        );

        this.state.bettingEndsAt = this.gameStartTime + 15000;
    }

    init(worldWidth: number, worldHeight: number) {
        // Add some boundary in our world
        this.topWall = Bodies.rectangle(
            this.wallWidth + worldWidth / 2,
            this.wallWidth / 2,
            worldWidth,
            this.wallWidth,
            {
                isStatic: true,
                label: "wall-top",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.rightWall = Bodies.rectangle(
            this.wallWidth + worldWidth + this.wallWidth / 2,
            this.wallWidth + worldHeight / 2,
            this.wallWidth,
            worldHeight,
            {
                isStatic: true,
                label: "wall-left",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.bottomWall = Bodies.rectangle(
            this.wallWidth + worldWidth / 2,
            this.wallWidth + worldHeight + this.wallWidth / 2,
            worldWidth,
            this.wallWidth,
            {
                isStatic: true,
                label: "wall-bottom",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.leftWall = Bodies.rectangle(
            this.wallWidth / 2,
            this.wallWidth + worldHeight / 2,
            this.wallWidth,
            worldHeight,
            {
                isStatic: true,
                label: "wall-left",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.topRightBallista = Bodies.circle(
            this.wallWidth + worldWidth + this.wallWidth / 2,
            this.wallWidth / 2,
            34,
            {
                isStatic: true,
                label: "top-right-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.topLeftBallista = Bodies.circle(
            this.wallWidth / 2,
            this.wallWidth / 2,
            34,
            {
                isStatic: true,
                label: "top-left-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.bottomLeftBallista = Bodies.circle(
            this.wallWidth / 2,
            this.wallWidth / 2 + worldHeight + this.wallWidth / 2,
            34,
            {
                isStatic: true,
                label: "bottom-left-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        this.bottomRightBallista = Bodies.circle(
            this.wallWidth + worldWidth + this.wallWidth / 2,
            this.wallWidth + worldHeight + this.wallWidth / 2,
            34,
            {
                isStatic: true,
                label: "bottom-right-ballista",
                collisionFilter: {
                    category: 0b10,
                    group: 0,
                },
                restitution: 0.9,
            }
        );

        console.log("THIS TOP WALL", this.topWall);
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
    // TODO: Refactor this into a statemachine at somepoint. Simple enough right now
    // Grosss
    onRoomUpdate(deltaTime) {
        const now = new Date().getTime();
        const timeSinceStart = now - this.gameStartTime;
        let playersWithStartingBalloons = 0;

        // If we're in the betting phase, count up all the players with at least one balloon bought
        if (this.state.currentGameState == PopGameStates.betting) {
            Array.from(this.state.players.keys()).map((sessionId) => {
                const player = this.state.players.get(sessionId);
                if (player.startingBalloons > 0)
                    playersWithStartingBalloons =
                        playersWithStartingBalloons + 1;
            });
        }

        if (playersWithStartingBalloons > 1) {
            this.playersReady = true;
        }

        // Whack time based state machine
        // This should go somewhere else
        if (timeSinceStart < 15000) {
            if (this.hasBeenCleared) this.hasBeenCleared = false;

            // Create the record for this new game
            if (!this.creatingGameRecord && !this.gameRecordId) {
                console.log("Creating Game Record");
                this.creatingGameRecord = true;

                db.game.create({ data: {} }).then((gameRecord) => {
                    this.gameRecordId = gameRecord.id;
                    this.creatingGameRecord = false;
                    console.log("Game Record", this.gameRecordId, "Created");
                });
            }
            this.state.currentGameState = PopGameStates.betting;
        } else if (
            // Waiting for players
            !this.state.winningPlayer && // TODO: Add some logic here to we have to wait a bit before it moves on
            this.playersReady &&
            now > this.state.bettingEndsAt
        ) {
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

            // console.log("Running");
            Matter.Engine.update(this.engine, deltaTime); // This triggers the afterUpdate in the PopGame Class
        } else if (this.state.winningPlayer) {
            if (!this.gameOverAt) this.gameOverAt = new Date().getTime();

            const timeSinceGameOver = new Date().getTime() - this.gameOverAt;
            if (timeSinceGameOver < 5000) {
                // No OP
                // console.log("Do nothing");
            } else if (!this.hasBeenCleared) {
                console.log("Clearing");
                this.state.currentGameState = PopGameStates.gameOver;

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
                // this.darts.map((dart) => {
                //     Matter.Composite.remove(this.world, dart);
                // });
                Object.values(this.darts).map((dart) =>
                    Matter.Composite.remove(this.world, dart)
                );

                // Reset Objects
                this.darts = {};
                this.state.darts = new MapSchema<Dart>();
                // Reset Player Balloon Count
                Array.from(this.state.players.keys()).map((key) => {
                    const player = this.state.players[key];

                    this.state.players[key] = new PopPlayer(
                        player.sessionId,
                        player.balloonColor,
                        0,
                        0
                    );

                    console.log("STate", this.state);
                });

                this.gameStartTime = new Date().getTime();
                this.state.bettingEndsAt = this.gameStartTime + 15000;
                this.hasBeenCleared = true;
                this.gameOverAt = null;

                // Do the player Payout
                this.payPlayer(this.gameRecordId, this.state.winningPlayer);
                this.state.winningPlayer = null;
                this.gameRecordId = null;
                this.playersReady = false;
            }
        }
    }

    payPlayer(gameRecordId: number, winningPlayer: string) {
        console.log("Paying Player");
        db.debit
            .aggregate({
                _sum: { amount: true },
                where: { gameId: this.gameRecordId },
            })
            .then((aggregate) => {
                // We have to use thens because we cant block the thread
                console.log("Aggregate", gameRecordId, winningPlayer);
                console.log(aggregate);

                const winningPubkey = new PublicKey(winningPlayer);

                // TODO: Research the dangers of casting these number
                const houseCut = Math.floor(
                    Number(aggregate._sum.amount) * HOUSE_CUT
                );
                const winnerCut = Number(aggregate._sum.amount) - houseCut;
                Credits.credit(
                    winningPlayer,
                    winnerCut,
                    "winnings",
                    gameRecordId
                ).then((result) => {
                    console.log("Credit result", result);
                });
            });
    }

    // // TODO: Get Rules
    // // TODO: Move this to asynchronous job
    // async doPayout(winningPlayer: string) {
    //     // Do Payout
    //     console.log("Doing Payout");
    //     const winningPubkey = new PublicKey(winningPlayer);
    //     const gameJackpotAmount = await db.debit.aggregate({
    //         _sum: { amount: true },
    //         where: { gameId: this.gameRecordId },
    //     });
    //     // TODO: Research the dangers of casting these number
    //     const houseCut = Math.floor(
    //         Number(gameJackpotAmount._sum.amount) * HOUSE_CUT
    //     );

    //     const winnerCut = Number(gameJackpotAmount._sum.amount) - houseCut;
    //     console.log("Paying winner", winnerCut);
    // }

    getVelocityMagnitude(velocity: { x: number; y: number }) {
        return Math.pow(velocity.x, 2) + Math.pow(velocity.y, 2);
    }

    // Iterate over the updated bodies from the world and update
    // their positions in the schema
    updateBalloonPositions() {
        for (const key in this.balloons) {
            // console.log("UPDATING BALLOON POSITIONS", new Date());
            const bodyBalloon = this.balloons[key];
            const stateBalloon = this.state.balloons[bodyBalloon.label];

            // if (stateBalloon.balloonState == BalloonState.popped) return; // Skip this if its popped

            // Check if the balloon is out of bounds for some reason?
            const xLimit =
                this.wallWidth + this.worldDimensions.height + this.wallWidth;
            const yLimit =
                this.wallWidth + this.worldDimensions.height + this.wallWidth;
            if (bodyBalloon.position.x >= xLimit) {
                bodyBalloon.position.x = xLimit - this.wallWidth * 2;
            } else if (bodyBalloon.position.x < 0) {
                bodyBalloon.position.x = xLimit + this.wallWidth * 2;
            }

            if (bodyBalloon.position.y >= yLimit) {
                bodyBalloon.position.y = yLimit - this.wallWidth * 2;
            } else if (bodyBalloon.position.y < 0) {
                bodyBalloon.position.y = yLimit + this.wallWidth * 2;
            }

            let velocityAngle;
            if (bodyBalloon.velocity.x > 0) {
                velocityAngle = Math.atan(
                    bodyBalloon.velocity.y / bodyBalloon.velocity.x
                );

                const newY = Math.sin(velocityAngle) * BALLOON_SPEED;
                const newX = Math.cos(velocityAngle) * BALLOON_SPEED;

                Matter.Body.setVelocity(bodyBalloon, { x: newX, y: newY });
            } else if (bodyBalloon.velocity.x < 0) {
                velocityAngle = Math.atan(
                    bodyBalloon.velocity.y / bodyBalloon.velocity.x
                );

                const newY = Math.sin(velocityAngle + Math.PI) * BALLOON_SPEED;
                const newX = Math.cos(velocityAngle + Math.PI) * BALLOON_SPEED;

                Matter.Body.setVelocity(bodyBalloon, { x: newX, y: newY });
            }

            stateBalloon.x = bodyBalloon.position.x;
            stateBalloon.y = bodyBalloon.position.y;
        }
    }

    // Does the same thing as updateBalloonPositionsInSchema
    updateDartPositions() {
        // this.darts.map((dart, index) => {
        Object.keys(this.darts).map((label) => {
            const stateDart = this.state.darts[label];
            const matterDart = this.darts[label];

            let velocityAngle;
            if (matterDart.velocity.x > 0) {
                velocityAngle = Math.atan(
                    matterDart.velocity.y / matterDart.velocity.x
                );

                const newY = Math.sin(velocityAngle) * BALLOON_SPEED;
                const newX = Math.cos(velocityAngle) * BALLOON_SPEED;

                Matter.Body.setVelocity(matterDart, { x: newX, y: newY });
            } else if (matterDart.velocity.x < 0) {
                velocityAngle = Math.atan(
                    matterDart.velocity.y / matterDart.velocity.x
                );

                const newY = Math.sin(velocityAngle + Math.PI) * BALLOON_SPEED;
                const newX = Math.cos(velocityAngle + Math.PI) * BALLOON_SPEED;

                Matter.Body.setVelocity(matterDart, { x: newX, y: newY });
            }
            stateDart.x = matterDart.position.x;
            stateDart.y = matterDart.position.y;

            stateDart.velocity.x = matterDart.velocity.x;
            stateDart.velocity.y = matterDart.velocity.y;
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
        console.log("INITI COLLISION IEVENTS ");
        Matter.Events.on(this.engine, "collisionStart", (event) => {
            const pairs = event.pairs;

            console.log("Collisiion", pairs);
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

                        balloon.balloonState = BalloonState.popped;
                        balloon.owner.remainingBalloons =
                            balloon.owner.remainingBalloons - 1;
                    } else {
                        // this.removePlayer(pair.bodyA.label);
                        Matter.Composite.remove(this.world, pair.bodyB);

                        const balloon = this.state.balloons.get(
                            pair.bodyB.label
                        );
                        balloon.balloonState = BalloonState.popped;
                        balloon.owner.remainingBalloons =
                            balloon.owner.remainingBalloons - 1;
                    }

                    // Check for winner
                    // Prbably should keep a counter. Would be faster than looping
                    const winnerLookup = {};
                    Array.from(this.state.balloons.keys()).map((key) => {
                        const balloon: PopBalloon = this.state.balloons[key];
                        const owner: PopPlayer = balloon.owner;

                        winnerLookup[owner.sessionId] = owner.remainingBalloons;
                    });

                    const playersStillInTheGame = Object.entries(
                        winnerLookup
                    ).filter((keyValue) => {
                        console.log("Key Value", keyValue);
                        const playerSessionID = keyValue[0];
                        const playerBalloonCount = keyValue[1];

                        return playerBalloonCount > 0;
                    });

                    if (playersStillInTheGame.length == 1) {
                        // this.pauseGame = true;
                        const winner = playersStillInTheGame[0];
                        const player = this.state.players.get(winner[0]);

                        this.state.winningPlayer = player.wallet;
                        console.log("WINNING PLAYER", player.wallet);
                    }
                }
            });
        });
    }

    addPlayer(sessionId) {
        // const currentPlayerCount = this.state.players.entries.length;
        // console.log(this.state.players);

        const colorAssignment = this.availableBalloonColors.shift() || "purple";

        this.state.players.set(
            sessionId,
            new PopPlayer(sessionId, colorAssignment, 0, 0)
        );
    }

    removePlayer(sessionId) {
        const removingPlayer = this.state.players.get(sessionId);
        this.availableBalloonColors.push(removingPlayer.balloonColor);
        console.log("Available Colors", this.availableBalloonColors);

        this.state.players.delete(sessionId);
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

        const startX = parseInt((Math.random() * 720).toFixed()) + 50;
        const startY = parseInt((Math.random() * 720).toFixed()) + 50;

        const newBalloon = Matter.Bodies.circle(startX, startY, 17, {
            isStatic: false,
            restitution: 0.95,
            force: { x: -0.005, y: -0.005 },
            // velocity: { x: -1, y: -1 },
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

    // Attempts to buy balloons for the user
    async buyBalloons(userWallet, sessionId, numberOfBalloons, gameId) {
        const player = this.state.players[sessionId];
        const playerBalance = await Credits.getBalance(userWallet);

        if (
            player.startingBalloons + numberOfBalloons >
            MAX_PLAYER_BALLOON_COUNT
        ) {
            return {
                err: "Too Many balloons for Player",
            };
        }

        const balloonCost =
            COST_PER_BALLOON * numberOfBalloons * LAMPORTS_PER_SOL;
        console.log(
            "Player trying to buy",
            numberOfBalloons,
            "for ",
            balloonCost,
            "Credits"
        );
        if (balloonCost > playerBalance.balance) {
            return {
                err: "Not Enough Credits",
            };
        }

        const debitResult = await Credits.debit(
            userWallet,
            balloonCost,
            gameId
        );
        // console.log("New Balance", debitResult);

        // console.log("Updating player state", player);

        player.startingBalloons = numberOfBalloons + player.startingBalloons;
        player.remainingBalloons = numberOfBalloons + player.remainingBalloons;
        // console.log("Updating player", player);

        return {
            err: null,
            msg: `Bought ${numberOfBalloons}`,
            balance: debitResult.balance,
        };
    }
}
