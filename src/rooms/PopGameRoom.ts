import http from "http";
import { Room, Client } from "colyseus";
import jwt, { JwtPayload } from "jsonwebtoken";
import _ from "lodash";
import { logger } from "../logger";
import { PopGame } from "../popGame/popGame";
import { PopGameState, PopGameStates } from "../popGame/popGameState";
import { PopPlayer } from "../popGame/popPlayer";
import { GAME_PATCH_RATE, GAME_WALL_WIDTH, GAME_WORLD_HEIGHT, GAME_WORLD_WIDTH, INCREASING_TIME, JWT_SECRET, MAX_INACTIVE_ROUNDS_FOR_PLAYER } from "../config";

let bettingList = [];
let leavingList = [];

export class PopGameRoom extends Room<PopGameState> {
    // maxClients = 2; // Change this

    popGame: PopGame;

    onCreate(options: any) {
        this.autoDispose = false; // Rooms don't automatically get destroyed when no one is in them
        this.setState(new PopGameState());
        this.popGame = new PopGame(this.state, GAME_WORLD_WIDTH, GAME_WORLD_HEIGHT, GAME_WALL_WIDTH, options.balloonPrice, this);

        // Register user interactions here
        this.onMessage("buy-balloons", async (client: Client, message: { balloonCount: number; authToken: string }) => {
            if (bettingList.includes(client.sessionId)) {
                logger.warn("$$ buy-balloons:", `Not finished betting for ${client.sessionId}`);
                client.send("error", { err: `Not finished betting for ${client.sessionId}` });
                return;
            }

            bettingList.push(client.sessionId);

            if (!message.authToken || !message.balloonCount || isNaN(Number(message.balloonCount)) || Number(message.balloonCount) < 0) {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.warn("$$ buy-balloons:", "Invalid inputs");
                client.send("error", { err: "Invalid inputs" });
                return;
            }

            logger.debug("$$ buy-balloons:", `Received Message to buy balloons`);

            // Check if the game is betting right now
            if (this.popGame.state.currentGameState !== PopGameStates.betting) {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.warn("$$ buy-balloons:", "Game is currently not betting");
                client.send("error", { err: "Game is currently not betting" });
                return;
            }

            let decodedAuthToken: string | JwtPayload;
            try {
                // Check if the JWT is valid
                decodedAuthToken = jwt.verify(message.authToken, JWT_SECRET);
            } catch (e) {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.error("$$ buy-balloons:", "Could not verify auth");
                client.send("error", { err: "Could not verify auth" });
                return;
            }

            if (!decodedAuthToken || typeof decodedAuthToken === "string") {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.warn("$$ buy-balloons:", `Buy balloon request with no verified jwt`);
                client.send("error", { err: "Could not buy Balloons!" });
                return;
            }

            const player: PopPlayer | undefined = this.popGame.state.players.get(client.sessionId);
            if (!player) {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.error("$$ buy-balloons:", `could not get player from session id`);
                client.send("error", { err: "could not get player from session id" });
                return;
            }

            if (this.popGame.state.bettingEndsAt && new Date().getTime() >= this.popGame.state.bettingEndsAt - 5000) {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.warn("$$ buy-balloons:", "Betting time expired");
                client.send("error", { err: "betting time expired" });
                return;
            }

            // TODO: Make sure things match up here
            player.wallet = decodedAuthToken.publicKey;
            logger.info("$$ buy-balloons:", `${player.wallet} is buying ${message.balloonCount} balloons`);

            // Try to buy balloons
            const buyBalloonsResult = await this.popGame.buyBalloons(decodedAuthToken.publicKey, client.sessionId, message.balloonCount, this.popGame.gameRecordId);
            if (buyBalloonsResult.err) {
                bettingList.splice(bettingList.indexOf(client.sessionId), 1);
                logger.warn("$$ buy-balloons:", buyBalloonsResult.err);
                client.send("error", buyBalloonsResult);
                return;
            }

            // Get betting players
            let playersWithStartingBalloons = 0;
            Array.from(this.state.players.keys()).map(sessionId => {
                const player = this.state.players.get(sessionId);
                if (player.remainingBalloons > 0) playersWithStartingBalloons++;
            });

            // Set bet ends time only there are more than two betting players
            if (playersWithStartingBalloons > 1 && this.popGame.state.bettingEndsAt) {
                this.popGame.state.bettingEndsAt += INCREASING_TIME; // Add more seconds everytime somebody bets
            }

            bettingList.splice(bettingList.indexOf(client.sessionId), 1);

            client.send("buy-balloon-success", {
                ...buyBalloonsResult,
                balance: Number(buyBalloonsResult.balance),
            });
        });

        this.setPatchRate(GAME_PATCH_RATE);
        this.setSimulationInterval(deltaTime => this.update(deltaTime));
    }

    update(deltaTime: number) {
        this.popGame.onRoomUpdate(16.6);
    }

    onAuth(client: Client, options: any, request: http.IncomingMessage) {
        try {
            const decodedJwt = jwt.verify(options.accessToken, JWT_SECRET) as JwtPayload;

            options.decodedJwt = decodedJwt;
        } catch (e) {
            logger.warn("$$ onAuth:", `Could not decode jwt for incoming join. User is not logged propbably.`);

            return false;
        }

        return true;
    }

    // When an individual joins the room
    async onJoin(client: Client, options: any, auth: any) {
        if (options.role && options.role === "visitor") return;

        logger.info(`$$ onJoin: [${this.roomName}]`, `Client`, client.sessionId, `is joining the ${this.popGame.balloonPrice} game`);

        try {
            const pubKey = options.decodedJwt.publicKey;

            await this.popGame.addPlayer(client.sessionId, pubKey);
        } catch (e) {
            logger.error(`$$ onJoin: [${this.roomName}]`, e);
        }
    }

    // We don't want to remove the player entirely
    // Results in the player's balloons being removed
    async onLeave(client: Client, consented: boolean) {
        // Try remove spectator
        this.popGame.removeSpectator(client.sessionId);

        client.leave();

        if (leavingList.includes(client.sessionId)) {
            console.log("leaving list")            
            this.popGame.removePlayer(client.sessionId);
            logger.warn("$$ onLeave:", `Not finished leaving for ${client.sessionId}`);
            client.send("error", { err: `Not finished leaving for ${client.sessionId}` });
            return;
        }

        leavingList.push(client.sessionId);

        const player = this.popGame.state.players.get(client.sessionId);
        if ((this.popGame.state.currentGameState !== PopGameStates.betting || this.popGame.state.bettingEndsAt) && player?.remainingBalloons) {
            // Mark leaving player while playing as max inactive rounds
            // To make leave after game ended
            player.inactiveRounds = MAX_INACTIVE_ROUNDS_FOR_PLAYER;
            console.log("after game end");
            leavingList.splice(leavingList.indexOf(client.sessionId), 1);
            logger.warn("$$ onLeave:", `Inactive ${client.sessionId}`);
            return;
        }

        if (this.popGame.state.currentGameState !== PopGameStates.running && (player?.startingBalloons === 0 || player?.startingBalloons !== player?.remainingBalloons)) {
            console.log("leave")            
            leavingList.splice(leavingList.indexOf(client.sessionId), 1);
            logger.warn("$$ onLeave:", `Betting ${client.sessionId}`);
            if (player?.startingBalloons === 0) {
                console.log("log")
                this.popGame.removePlayer(client.sessionId);
            }
            return;
        }

        logger.info("$$ onLeave:", `Client`, client.sessionId, `is leaving the ${this.popGame.balloonPrice} game`);

        try {
            // check if should refund before remove player
            const wallet = await this.popGame.refundPurchasedBalloons(client.sessionId);
            // emit balance updated event if refunded
            if (wallet) client.send("update-balance", { wallet });

            // Remove client from this game server
            // so that ignore all event from this room
            this.popGame.removePlayer(client.sessionId);

            logger.info(`$$ onLeave: [${this.roomName}]`, `A player removed. Current players count ${this.popGame.state.players.size}`);

            await this.popGame.tryJoinSpectatorAsPlayer();
            console.log("try")
        } catch (e) {
            logger.error(`$$ onLeave: [${this.roomName}]`, e);
            console.error(`$$ onLeave: [${this.roomName}]`, e);
            client.send("error", { err: `Error while leaving of ${client.sessionId}` });
            console.log("catch")
        } finally {
            leavingList.splice(leavingList.indexOf(client.sessionId), 1);
            console.log("finally")
            client.leave();
        }
    }

    onDispose() {
        logger.info("$$ onDispose:", "Dispose StateHandlerRoom", this.popGame.balloonPrice);
    }

    // Broadcast a message to downstream clients
    // Allows winner to update their balance without everybody getting the
    // full slug of history
    broadCastGameWinner(winnerWallet: string, newBalance: number) {
        this.broadcast("game-winner", { winnerWallet, newBalance });
    }

    // Broadcast a message to downstream clients
    // Allows affiliate user of the winner to update their rake cut balance
    updateAffiliateWinner(wallet: string) {
        this.broadcast("update-balance", { wallet });
    }
}
