import Matter, { Bodies } from "matter-js";
import _ from "lodash";

const WALL_WIDTH = 10;

export class PopGameEngine {
    // Matter.js engine
    engine = null;
    // Matter.js world
    world = null;
    // Colyseus room state. Need to update whenever there are updates in the world.
    state = null;

    // Some of the objects in the world we want to track/update
    players = {};

    topWall;
    rightWall;
    bottomWall;
    leftWall;

    constructor(state, worldWidth: number, worldHeight: number) {
        this.state = state;

        this.engine = Matter.Engine.create({ gravity: { scale: 0 } });
        this.world = this.engine.world;
        this.init(worldWidth, worldHeight);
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
            }
        );

        Matter.Composite.add(this.world, [
            this.topWall,
            this.rightWall,
            this.bottomWall,
            this.leftWall,
        ]);

        console.log("TOp Wall", this.topWall);

        this.initUpdateEvents();
        this.initCollisionEvents();
    }

    initUpdateEvents() {
        // Update events to sync bodies in the world to the state.
        Matter.Events.on(this.engine, "afterUpdate", () => {
            for (const key in this.players) {
                // Make sure we still have the player in the world or state.
                if (!this.state.players.get(key) || !this.players[key]) {
                    continue;
                }

                this.state.players.get(key).x = this.players[key].position.x;
                this.state.players.get(key).y = this.players[key].position.y;
                this.state.players.get(key).angle = this.players[key].angle;
            }
        });
    }

    initCollisionEvents() {
        // The collision events
        Matter.Events.on(this.engine, "collisionStart", (event) => {
            const pairs = event.pairs;
            // console.log(pairs.at(0).collision);
            // console.log(pairs.collision.penetration);
        });
    }

    addPlayer(sessionId) {
        const startX = WALL_WIDTH + parseInt((Math.random() * 300).toFixed());
        const startY = WALL_WIDTH + parseInt((Math.random() * 300).toFixed());

        console.log(startX);
        console.log(startY);

        const newPlayer = Matter.Bodies.circle(startX, startY, 50, {
            isStatic: false,
            restitution: 1,
            force: { x: 0.05, y: 0.05 },
            friction: 0,
            frictionAir: 0,
            frictionStatic: 0,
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
        Matter.Composite.remove(this.world, player);

        // Remove from state
        this.state.removePlayer(sessionId);
    }

    processPlayerAction(sessionId, data) {
        const worldPlayer = this.players[sessionId];
        if (!worldPlayer) {
            return;
        }

        const currentVelocity = worldPlayer.velocity;
        let newVx = currentVelocity.x;
        let newVy = currentVelocity.y;
        // Modify velocity based on data received from clients.
        if (data.vx) {
            if (Math.abs(data.vx + newVx) < 100) {
                newVx += data.vx;
            }
        }

        if (data.vy) {
            if (Math.abs(data.vy + newVy) < 100) {
                newVy += data.vy;
            }
        }

        // Update in the world
        Matter.Body.setVelocity(worldPlayer, { x: newVx, y: newVy });

        // Update in the state
        this.state.players.get(sessionId).vx = newVx;
        this.state.players.get(sessionId).vy = newVy;
    }
}
