import { APIRequest } from "../../middleware";
import { Response } from "express";
import { logger } from "../../logger";
import * as anchor from "@coral-xyz/anchor";
import { connection, pda, POP_TAG, POP_TREASURY_TAG, popProgram } from "../../integration/pop-integration";
import Fund from "../../database/fund";
import { providerKeypair } from "../../integration/pop-integration";
import NodeWallet from "@coral-xyz/anchor/dist/cjs/nodewallet";
import Users from "../../database/users";

const addfund = async (req: APIRequest, resp: Response) => {
    const wallet = req.wallet;

    if (!wallet) {
        return resp.status(500).json({success: false, data: null, msg: 'Invalid Auth token'});
    }

    const res = await Users.getUserStatus(wallet);

    if (res.data[0]?.status == 1) {
        return resp.status(400).json({ err: "You cannot use your wallet." });
    }
    
    const { txHash } = req.body as any;

    const encodedTx = Buffer.from(txHash, 'base64');
    let tx = anchor.web3.Transaction.from(encodedTx);

    // Sign the transaction with admin's Keypair
    const adminWallet = new NodeWallet(providerKeypair);
    tx = await adminWallet.signTransaction(tx);
    
    const sTx = tx.serialize();
    // Send the raw transaction
    const options = {
        commitment: 'confirmed',
        skipPreflight: false,
    };
    // Confirm the transaction
    const signature = await connection.sendRawTransaction(sTx, options);
    await connection.confirmTransaction(signature, "finalized");

    
    const config = pda([POP_TAG], popProgram.programId);
    const treasury = pda([POP_TREASURY_TAG, config.toBuffer()], popProgram.programId);

    try {
        const parsedTxInfo = await connection.getParsedTransaction(signature);
        console.log("parsedTxInfo", parsedTxInfo)

        if (!parsedTxInfo) {
            return resp.status(500).json({success: false, data: null, msg: 'Invalid Parameter'});
        } else {
            const solTransferTx = parsedTxInfo.meta.innerInstructions[0].instructions[0] as any;
            if (solTransferTx.parsed.info.destination == treasury.toBase58() && solTransferTx.parsed.info.source == wallet) {
                const res = await Fund.addFund(wallet, solTransferTx.parsed.info.lamports, "deposit", signature);
                return resp.status(200).json(res);
            } else if (solTransferTx.parsed.info.source == treasury.toBase58() && solTransferTx.parsed.info.destination == wallet) { 
                const res = await Fund.addFund(wallet, solTransferTx.parsed.info.lamports, "withdraw", signature);
                return resp.status(200).json(res);
            }
        }
    } catch (e) {
        logger.error(` - @ getCredits: ${e}`);
        return resp.status(500).json({success: false, data: null, msg: String(e)});
    }
};

const getFunds = async (req: APIRequest, resp: Response) => { 
    const wallet = req.wallet;

    if (!wallet) {
        return resp.status(500).json({success: false, data: null, msg: 'Invalid Auth token'});
    }

    try {
        const res = await Fund.getFunds(wallet);
        if (res.success) {
            return resp.status(200).json(res);
        } else {
            return resp.status(500).json(res);
        }
    } catch (e) {
        logger.error(` - @ getCredits: ${e}`);
        return resp.status(500).json({success: false, data: null, msg: String(e)});
    }
}

export default {
    addfund,
    getFunds
}