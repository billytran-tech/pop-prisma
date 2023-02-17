import { Request, Response } from "express";
import nacl from "tweetnacl";
import { PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import jwt from "jsonwebtoken";

// TODO: Add salt at some point
const message = "pop!012345678901234567890123456789";

const doLogin = (req: Request, resp: Response) => {
    console.log("DOING LGIN");
    const publicKey = new PublicKey(req.body.publicKey);
    const signature = req.body.signature;

    const verified = nacl.sign.detached.verify(
        new TextEncoder().encode(message),
        bs58.decode(signature),
        publicKey.toBytes()
    );

    console.log("Was Verified?", verified);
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
