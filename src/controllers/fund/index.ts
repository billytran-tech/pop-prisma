import { APIRequest } from "../../middleware";
import { Response } from "express";
import { logger } from "../../logger";
import { connection, pda, POP_TAG, POP_TREASURY_TAG, popProgram } from "../../integration/pop-integration";
import Fund from "../../database/fund";

const addfund = async (req: APIRequest, resp: Response) => {
    const wallet = req.wallet;

    if (!wallet) {
        return resp.status(500).json({success: false, data: null, msg: 'Invalid Auth token'});
    }
    
    const { txHash } = req.body as any;

    if (!txHash )
        return resp.status(500).json({success: false, data: null, msg: 'Invalid Parameter'});

    try {
        const parsedTxInfo = await connection.getParsedTransaction(txHash);
        const config = pda([POP_TAG], popProgram.programId);
        const treasury = pda([POP_TREASURY_TAG, config.toBuffer()], popProgram.programId);

        if (!parsedTxInfo) {
            return resp.status(500).json({success: false, data: null, msg: 'Invalid Parameter'});
        } else {
            const solTransferTx = parsedTxInfo.meta.innerInstructions[0].instructions[0] as any;
            if (solTransferTx.parsed.info.destination == treasury.toBase58() && solTransferTx.parsed.info.source == wallet) {
                const res = await Fund.addFund(wallet, solTransferTx.parsed.info.lamports, "deposit", txHash);
                return resp.status(200).json(res);
            } else if (solTransferTx.parsed.info.source == treasury.toBase58() && solTransferTx.parsed.info.destination == wallet) { 
                const res = await Fund.addFund(wallet, solTransferTx.parsed.info.lamports, "withdraw", txHash);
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