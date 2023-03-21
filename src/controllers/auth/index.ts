import { PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import nacl from "tweetnacl";
import logger from "loglevel";

import Users from "../../database/users";

// TODO: Add salt at some point
const message = "pop!012345678901234567890123456789";

const doLogin = async (req: Request, resp: Response) => {
    let { publicKey, signature } = req.body;

    if (!publicKey || !signature)
        return resp
            .status(403)
            .json({ err: "Publickey or signature is not exit" });

    try {
        publicKey = new PublicKey(publicKey);

        const verified = nacl.sign.detached.verify(
            new TextEncoder().encode(message),
            bs58.decode(signature),
            publicKey.toBytes()
        );

        const userRecord = await Users.findUserRecordWithoutBalance(
            publicKey.toBase58()
        );

        if (userRecord.err) throw userRecord.err;
        if (!userRecord.result) {
            logger.info(
                `User ${publicKey.toBase58()} does not have a record yet. Creating`
            );

            await Users.createUserReacord(publicKey.toBase58());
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
    } catch (e: any) {
        logger.error(e.message ?? JSON.stringify(e));
        return resp.status(500).json({ err: e.message ?? JSON.stringify(e) });
    }
};

export default {
    doLogin,
};
