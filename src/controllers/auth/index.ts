import { Request, Response } from "express";
import nacl from "tweetnacl";
import { PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import jwt from "jsonwebtoken";
import { request } from "undici";
import logger from "loglevel";
import db from "../../popGame/db";
import { UsersController } from "..";

// TODO: Add salt at some point
const message = "pop!012345678901234567890123456789";

const doLogin = async (req: Request, resp: Response) => {
    const publicKey = new PublicKey(req.body.publicKey);
    const signature = req.body.signature;

    const verified = nacl.sign.detached.verify(
        new TextEncoder().encode(message),
        bs58.decode(signature),
        publicKey.toBytes()
    );

    let userRecord = await db.user.findFirst({
        where: { wallet: publicKey.toBase58() },
    });

    if (!userRecord) {
        logger.info(
            `User ${publicKey.toBase58()} does not have a record yet. Creating`
        );

        userRecord = await db.user.create({
            data: {
                name: publicKey.toBase58(),
                wallet: publicKey.toBase58(),
                balance: {
                    create: {
                        amount: 0,
                        type: "solana",
                        updatedAt: new Date(),
                    },
                },
                userProfile: {
                    create: {
                        createdAt: new Date(),
                    },
                },
            },
        });
    }

    const accessToken = jwt.sign(
        { publicKey: publicKey.toBase58() },
        process.env.SECRET
    );

    if (verified) {
        return resp.status(200).json({ accessToken });
    } else {
        return resp.status(400).json({ err: "Could not login" });
    }
};

// TODO: need to refactor this later
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const REDIRECT_URL = process.env.DISCORD_REDIRECT_URL;
const CONNECTION_URL = process.env.DISCORD_SIGNUP_URL;
const redirect = encodeURIComponent(REDIRECT_URL);
const loginDiscord = async (req: Request, resp: Response) => {
    resp.redirect(
        `https://discordapp.com/api/oauth2/authorize?client_id=${CLIENT_ID}&scope=identify&response_type=code&redirect_uri=${redirect}`
    );
};

const handleDiscordAuth = async (req: Request, resp: Response) => {
    const { code } = req.query;

    if (!code) {
        console.error("NoCodeProvided");
        resp.status(500).json({ err: "NoCodeProvided" });
        return;
    }
    try {
        const tokenResponseData = await request(
            "https://discord.com/api/oauth2/token",
            {
                method: "POST",
                body: new URLSearchParams({
                    client_id: CLIENT_ID,
                    client_secret: CLIENT_SECRET,
                    code: code as string,
                    grant_type: "authorization_code",
                    redirect_uri: REDIRECT_URL,
                    scope: "identify",
                }).toString(),
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            }
        );

        const oauthData = await tokenResponseData.body.json();
        // console.log(oauthData);
        //         const userResult = await request('https://discord.com/api/users/@me', {
        //             headers: {
        //                 authorization: `${oauthData.token_type} ${oauthData.access_token}`,
        //             },
        //         });

        //         const resData =await userResult.body.json();
        //         console.log(resData)

        resp.redirect(
            `${CONNECTION_URL}?discord_token=${oauthData.access_token}`
        );
    } catch (error) {
        // NOTE: An unauthorized token will not throw an error
        // tokenResponseData.statusCode will be 401
        console.error(error);
        resp.status(500).json({ err: error });
    }
};

export default {
    doLogin,
    loginDiscord,
    handleDiscordAuth,
};
