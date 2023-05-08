import * as buffer from "buffer";
// window.Buffer = buffer.Buffer;
import * as anchor from '@coral-xyz/anchor'
import { bs58 } from '@coral-xyz/anchor/dist/cjs/utils/bytes';
import { IDL as idl, Pop } from './pop-idl';


/// constants for seeds
export const POP_TAG = Buffer.from("POP_TAG");
export const POP_TREASURY_TAG = Buffer.from("POP_TREASURY_TAG");
export const POP_FEE_VAULT_TAG = Buffer.from("POP_FEE_VAULT_TAG");
export const POP_USER_TAG = Buffer.from("POP_USER_TAG");
export const POP_USER_TREASURY_TAG = Buffer.from("POP_USER_TREASURY_TAG");
export const POP_GAME_TAG = Buffer.from("POP_GAME");
export const POP_GAME_PLAYER_TAG = Buffer.from("POP_GAME_PLAYER");

/// constants for max string length
export const ROOM_NAME_LEN: number = 200;
export const PLAYER_NAME_LEN: number = 32;
export const DISCORD_URL_LEN: number = 300;
export const TWITTER_URL_LEN: number = 300;
export const COLOR_LEN: number = 20;


/// constants for addresses
export const BACKEND_PROVIDER_WALLET = "FFbRMZZgtBivfErsZmDdwYwaXVD8Sc5nJXkMicAG16xr";
export const ADMINS = [
    "FFbRMZZgtBivfErsZmDdwYwaXVD8Sc5nJXkMicAG16xr",
];

/// constants for platform configrations
export const PERCENT_DENOMINATOR: number = 1000; // 76 -> 7.6% 
export const MAX_ROOM_COUNT: number = 20;
export const MAX_PLAYERS_PER_ROUND: number = 10;
export const MAX_BALLOONS_PER_PLAYER: number = 10;


export const commitment: anchor.web3.Commitment = 'confirmed'
const systemProgram = anchor.web3.SystemProgram.programId;
const rent = anchor.web3.SYSVAR_RENT_PUBKEY;
const clock = anchor.web3.SYSVAR_CLOCK_PUBKEY;
const defaults = {
    systemProgram,
    rent,
    clock,
};

export interface IResult {
    success: boolean;
    data: anchor.web3.Transaction | null;
    msg: string;
}

export const initPopProgram = (
    connection: anchor.web3.Connection = new anchor.web3.Connection(process.env.RPC_URL, { commitment: 'confirmed' }),
    wallet: any = new anchor.Wallet(loadWalletKey(process.env.PROVIDER_SECRET_KEY)),
    programId: anchor.web3.PublicKey = new anchor.web3.PublicKey(process.env.POP_PROGRAM),
  ) => {
    const provider = new anchor.AnchorProvider(
        connection,
        wallet,
        anchor.AnchorProvider.defaultOptions()
    );
    const program = new anchor.Program(
        idl,
        programId,
        provider
    ) as anchor.Program<Pop>
    return program;
};

export const initConfig = async (
    feePercent: anchor.BN,
    referredPercent: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    let result: IResult = { success: false, data: null, msg: "" };

    try {
        const config = pda([POP_TAG], program.programId);
        const treasury = pda([POP_TREASURY_TAG, config.toBuffer()], program.programId);
        const feeVault = pda([POP_FEE_VAULT_TAG, config.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.initConfig({
            feePercent,
            referredPercent
        }).accounts({
            authority,
            config,
            treasury,
            feeVault,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const updateConfig = async (
    feePercent: anchor.BN,
    referredPercent: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    let result: IResult = { success: false, data: null, msg: "" };

    try {
        const config = pda([POP_TAG], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.updateConfig({
            feePercent,
            referredPercent
        }).accounts({
            authority,
            config,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const addRoom = async (
    roomName: string,
    color: string, 
    balloonPrice: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(roomName.length > ROOM_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    if(color.length > COLOR_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.addRoom({
            roomName,
            color,
            balloonPrice
        }).accounts({
            authority,
            config,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const editRoom = async (
    roomName: string,
    color: string,
    balloonPrice: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(roomName.length > ROOM_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    if(color.length > COLOR_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.editRoom({
            roomName,
            color,
            balloonPrice
        }).accounts({
            authority,
            config,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const removeRoom = async (
    roomName: string,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(roomName.length > ROOM_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.removeRoom({
            roomName,
        }).accounts({
            authority,
            config,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const addGame = async (
    gameId: anchor.BN,
    roomId: number,
    balloonsCount: number[],
    winnerRemainingBalloonCount: number,
    users: anchor.web3.PublicKey[],
    winner: anchor.web3.PublicKey,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(balloonsCount.length !== MAX_PLAYERS_PER_ROUND) return {success: false, data: null, msg:"Invalid Parameter."};
    if(users.length > MAX_BALLOONS_PER_PLAYER) return {success: false, data: null, msg:"Invalid Parameter."};
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const game = pda([POP_GAME_TAG, config.toBuffer(), gameId.toArrayLike(Buffer, 'le', 8)], program.programId);
        const treasury = pda([POP_TREASURY_TAG, config.toBuffer()], program.programId);
        const feeVault = pda([POP_FEE_VAULT_TAG, config.toBuffer()], program.programId);
        users = users.map((u) => pda([POP_USER_TAG, u.toBuffer()], program.programId));
        const remainingAccounts = [];
        users.map((u) => {
            remainingAccounts.push({
                pubkey: u,
                isSigner: false,
                isWritable: true,
            })
        });
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.addGame({
            gameId,
            roomId,
            balloonsCount,
            winnerRemainingBalloonCount,
        }).accounts({
            authority,
            config,
            game,
            treasury,
            feeVault,
            winner,
            ...defaults
        }).remainingAccounts(remainingAccounts)
        .instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e: any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const addGamePlayer = async (
    gameId: anchor.BN,
    playerWallet: anchor.web3.PublicKey,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const game = pda([POP_GAME_TAG, config.toBuffer(), gameId.toArrayLike(Buffer, 'le', 8)], program.programId);
        const gamePlayer = pda([POP_GAME_PLAYER_TAG, game.toBuffer(), playerWallet.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.addGamePlayer({
            gameId,
        }).accounts({
            authority,
            config,
            playerWallet,
            game,
            gamePlayer,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const withdrawFee = async (
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const feeVault = pda([POP_FEE_VAULT_TAG, config.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.withdrawFee().accounts({
            authority,
            config,
            feeVault,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const createUser = async (
    name: string,
    discord: string,
    twitter: string,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
    referrer: anchor.web3.PublicKey = anchor.web3.SystemProgram.programId
): Promise<IResult> => {
    if(name.length > PLAYER_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    if(discord.length > DISCORD_URL_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    if(twitter.length > TWITTER_URL_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const user = pda([POP_USER_TAG, authority.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.createUser({
            name,
            discord,
            twitter,
            referrer
        }).accounts({
            authority,
            config,
            user,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const editUser = async (
    name: string,
    discord: string,
    twitter: string,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(name.length > PLAYER_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    if(discord.length > DISCORD_URL_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    if(twitter.length > TWITTER_URL_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const user = pda([POP_USER_TAG, authority.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.editUser({
            name,
            discord,
            twitter
        }).accounts({
            authority,
            config,
            user,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const removeUser = async (
    name: string,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(name.length > PLAYER_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const user = pda([POP_USER_TAG, authority.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.removeUser({
            name,
        }).accounts({
            authority,
            config,
            user,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const buy = async (
    amount: anchor.BN,
    userWallet: anchor.web3.PublicKey,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>
): Promise<IResult> => {
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const user = pda([POP_USER_TAG, userWallet.toBuffer()], program.programId);
        const config = pda([POP_TAG], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.buy({
            amount,
        }).accounts({
            authority,
            userWallet,
            user,
            config,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const refund = async (
    amount: anchor.BN,
    userWallet: anchor.web3.PublicKey,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>
): Promise<IResult> => {
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const user = pda([POP_USER_TAG, userWallet.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.refund({
            amount,
        }).accounts({
            authority,
            userWallet,
            user,
            config,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const deposit = async (
    name: string,
    amount: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(name.length > PLAYER_NAME_LEN) return {success: false, data: null, msg:"Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const treasury = pda([POP_TREASURY_TAG, config.toBuffer()], program.programId);
        const user = pda([POP_USER_TAG, authority.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.deposit({
            name,
            amount,
        }).accounts({
            authority,
            config,
            user,
            treasury,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}

export const withdraw = async (
    name: string,
    amount: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
): Promise<IResult> => {
    if(name.length > PLAYER_NAME_LEN) return {success: false, data: null, msg: "Invalid Parameter."}
    let result: IResult = { success: false, data: null, msg: "" };
    try {
        const config = pda([POP_TAG], program.programId);
        const treasury = pda([POP_TREASURY_TAG, config.toBuffer()], program.programId);
        const user = pda([POP_USER_TAG, authority.toBuffer()], program.programId);
        const tx = new anchor.web3.Transaction();
        const ix = await program.methods.withdraw({
            name,
            amount,
        }).accounts({
            authority,
            config,
            user,
            treasury,
            ...defaults
        }).instruction();
        tx.add(ix);
        result = { success: true, data: tx, msg: "" };
    } catch (e:any) {
        result = { success: false, data: null, msg: e.message };
    } finally {
        return result;
    }
}


// getter
export const getConfig = async (
    program: anchor.Program<Pop>,
) => {
    const config = pda([POP_TAG], program.programId);
    const configData = await program.account.config.fetchNullable(config);
    return configData;
}

export const parseConfig = (
    config: any
) => {
    return {
        authority: config.authority.toBase58(),
        rooms: config.rooms.map((r: any) => {return {roomName: r.roomName, balloonPrice: r.balloonPrice.toNumber() / anchor.web3.LAMPORTS_PER_SOL, color:r.color}}),
        treasury: config.treasury.toBase58(),
        balance: config.balance.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        feePercent: config.feePercent.toNumber() / PERCENT_DENOMINATOR * 100,
        referredPercent: config.referredPercent.toNumber() / PERCENT_DENOMINATOR * 100,

        createdAt: new Date(config.createdAt.toNumber() * 1000),
        updatedAt: new Date(config.updatedAt.toNumber() * 1000),
    }
}

export const getUser = async (
    user: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
) => {
    const userData = await program.account.user.fetchNullable(user);
    return userData;
}

export const getUserByAuthority = async (
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>,
) => {
    const user = pda([POP_USER_TAG, authority.toBuffer()], program.programId);
    const userData = await program.account.user.fetchNullable(user);
    return userData;
}

export const getUsers = async (
    users: anchor.web3.PublicKey[],
    program: anchor.Program<Pop>,
) => {
    const usersData = await program.account.user.fetchMultiple(users);
    return usersData;
}

export const getUsersByAuthorityAndName = async (
    authorities: anchor.web3.PublicKey[],
    program: anchor.Program<Pop>,
) => {
    const users = authorities.map((u) => pda([POP_USER_TAG, u.toBuffer()], program.programId));
    const usersData = await program.account.user.fetchMultiple(users);
    return usersData;
}

export const parseUser = (user: any) => {
    return {
        authority: user.authority.toBase58(),
        referrer: user.referrer.toBase58(),
        balance: user.balance.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        solWagered: user.solWagered.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        balloonsBought: user.balloonsBought.toNumber(),
        wonGames: user.wonGames.toNumber(),
        solWon: user.solWon.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        name: user.name,
        discord: user.discord,
        twitter: user.twitter,
        
        createdAt: new Date(user.createdAt.toNumber() * 1000),
        updatedAt: new Date(user.updatedAt.toNumber() * 1000),
    }
}

export const getGame = async (
    game: anchor.web3.PublicKey,
    program: anchor.Program<Pop>
) => {
    const gameData = await program.account.game.fetchNullable(game);
    return gameData;
}

export const getGames = async (
    games: anchor.web3.PublicKey[],
    program: anchor.Program<Pop>
) => {
    const gamesData = await program.account.game.fetchMultiple(games);
    return gamesData;
}

export const getGameByGameId = async (
    gameId: anchor.BN,
    program: anchor.Program<Pop>
) => {
    const config = pda([POP_TAG], program.programId);
    const game = pda([POP_GAME_TAG, config.toBuffer(), gameId.toArrayLike(Buffer, 'le', 8)], program.programId);
    const gameData = await program.account.game.fetchNullable(game);
    return gameData;
}

export const getGamesByGameId = async (
    gameIds: anchor.BN[],
    program: anchor.Program<Pop>
) => {
    const config = pda([POP_TAG], program.programId);
    const games = gameIds.map((g) => pda([POP_GAME_TAG, config.toBuffer(), g.toArrayLike(Buffer, 'le', 8)], program.programId));
    const gamesData = await program.account.game.fetchMultiple(games);
    return gamesData;
}

export const getAllGames = async (
    program: anchor.Program<Pop>
) => {
    const allGames = await program.account.game.all();
    return allGames;
}

export const parseGame = (
    game: any
) => {
    return {
        gameId: game.gameId.toNumber(),
        roomId: game.roomId,
        roomName: game.roomName,
        balloonPrice: game.balloonPrice.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        players: game.players.map((p: any) => {return {authority: p.authority.toBase58(), name: p.name, balloonsCount: p.balloonsCount}}),
        winner: game.winner.toBase58(),
        winnerBalloonsRemain: game.winnerBalloonsRemain,
        createdAt: new Date(game.createdAt * 1000),
    }
}

export const getGamePlayer = async (
    gamePlayer: anchor.web3.PublicKey,
    program: anchor.Program<Pop>
) => {
    const gamePlayerData = await program.account.gamePlayer.fetchNullable(gamePlayer);
    return gamePlayerData;
}

export const getGamePlayers = async (
    gamePlayers: anchor.web3.PublicKey[],
    program: anchor.Program<Pop>
) => {
    const gamePlayersData = await program.account.gamePlayer.fetchMultiple(gamePlayers);
    return gamePlayersData;
}

export const getGamePlayerByGameIdAndAuthority = async (
    gameId: anchor.BN,
    authority: anchor.web3.PublicKey,
    program: anchor.Program<Pop>
) => {
    const config = pda([POP_TAG], program.programId);
    const game = pda([POP_GAME_TAG, config.toBuffer(), gameId.toArrayLike(Buffer, 'le', 8)], program.programId);
    const gamePlayer = pda([POP_GAME_PLAYER_TAG, game.toBuffer(), authority.toBuffer()], program.programId);
    const gamePlayerData = await program.account.gamePlayer.fetchNullable(gamePlayer);
    return gamePlayerData;
}

export const getGamePlayersByGameIdAndAuthority = async (
    data: {gameId: anchor.BN, authority: anchor.web3.PublicKey}[],
    program: anchor.Program<Pop>,
) => {
    const gamePlayers = data.map((d) => {
        const config = pda([POP_TAG], program.programId);
        const game = pda([POP_GAME_TAG, config.toBuffer(), d.gameId.toArrayLike(Buffer, 'le', 8)], program.programId);
        const gamePlayer = pda([POP_GAME_PLAYER_TAG, game.toBuffer(), d.authority.toBuffer()], program.programId);
        return gamePlayer;
    });

    const gamePlayersData = await program.account.gamePlayer.fetchMultiple(gamePlayers);
    return gamePlayers;
}

export const getGamePlayersFilter = async (
    authority: anchor.web3.PublicKey,
    gameId: anchor.BN,
    roomId: number,
    program: anchor.Program<Pop>,
) => {
    const gamePlayer = "gamePlayer";
    const discriminator = anchor.BorshAccountsCoder.accountDiscriminator(gamePlayer);
    const filters: anchor.web3.MemcmpFilter[] = [];
    if (authority) {
        filters.push({
            memcmp: {
                offset: discriminator.length + 1,
                bytes: authority.toBase58(),
            }
        });
    }
    if (gameId) {
        filters.push({
            memcmp: {
                offset: discriminator.length + 1 + 32,
                bytes: bs58.encode(gameId.toArrayLike(Buffer, 'le', 8)),
            }
        });
    }

    if (roomId) {
        filters.push({
            memcmp: {
                offset: discriminator.length + 1 + 32 + 8,
                bytes: bs58.encode([roomId]),
            }
        });
    }
    const gamePlayersData = await program.account.gamePlayer.all(filters);
    return gamePlayersData;
}

export const parseGamePlayer = (
    gamePlayer: any
) => {
    return {
        authority: gamePlayer.authority.toBase58(),
        gameId: gamePlayer.gameId.toNumber(),
        roomid: gamePlayer.roomId,
        balloonsCount: gamePlayer.balloonsCount,
        balloonsRemain: gamePlayer.balloonsRemain,
        profit: gamePlayer.profit.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        lost: gamePlayer.lost.toNumber() / anchor.web3.LAMPORTS_PER_SOL,
        createdAt: new Date(gamePlayer.createdAt.toNumber() * 1000),
    }
}

// utils

export const loadWalletKey = (secretKey: string): anchor.web3.Keypair => {
    if (!secretKey || secretKey == '') {
      throw new Error('Secret key is required!');
    }
    const loaded = anchor.web3.Keypair.fromSecretKey(bs58.decode(secretKey));
    console.log(`wallet public key: ${loaded.publicKey}`);
    return loaded;
}

export const pda = (
    seeds: (Buffer | Uint8Array)[],
    programId: anchor.web3.PublicKey
): anchor.web3.PublicKey => {
    const [pdaKey] = anchor.web3.PublicKey.findProgramAddressSync(
        seeds,
        programId
    );
    return pdaKey;
}

export async function safeAirdrop(connection: anchor.web3.Connection, destination: anchor.web3.PublicKey, amount = 100000000) {
    while (await connection.getBalance(destination) < amount) {
        try {
            // Request Airdrop for user
            await connection.confirmTransaction(
                await connection.requestAirdrop(destination, amount),
                "confirmed"
            );
        } catch {
        }
    };
}
export async function delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export const sendAndConfirmTransaction = async (
    transaction: anchor.web3.Transaction,
    signers: anchor.web3.Keypair[] = [],
    connection: anchor.web3.Connection,
    opts = { preflightCommitment: 'confirmed' as anchor.web3.Commitment, skipPreflight: true },
): Promise<{txHash: string, success: boolean, msg: string | null}> => {
    transaction.recentBlockhash = (await connection.getRecentBlockhash()).blockhash
    if (signers.length > 0) {
        transaction.feePayer = signers[0].publicKey;
        transaction.partialSign(...signers);
    }
    const txHash = await connection.sendRawTransaction(
        transaction.serialize(),
        opts
    );
    // console.log('txHash', txHash);
    const result = await connection.confirmTransaction(
        txHash,
        opts.preflightCommitment
    );
    if (result.value.err) console.log(result.value.err);
    return {txHash: txHash, success: result.value.err == null ? true : false, msg: result.value.err ? result.value.err.toString() : null};
}

export const signAndSendTransaction = async (
    transaction: anchor.web3.Transaction,
    connection: anchor.web3.Connection,
    wallet: any
) => {
    transaction.recentBlockhash = (
        await connection.getRecentBlockhash()
    ).blockhash;
    transaction.feePayer = wallet.publicKey
    const signedTx = await wallet.signTransaction(transaction);
    const txid = await connection.sendRawTransaction(
        signedTx.serialize(),
        { skipPreflight: true }
    );
    await connection.confirmTransaction(txid);
    return txid;
}

