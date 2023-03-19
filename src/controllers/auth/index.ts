import { Request, Response } from "express";
import nacl from "tweetnacl";
import { PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import jwt from "jsonwebtoken";
import db from "../../popGame/db";
import logger from "loglevel";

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

export default {
    doLogin,
};
