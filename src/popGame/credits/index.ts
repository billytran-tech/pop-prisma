import {
    PublicKey,
    SystemProgram,
    Transaction,
    Keypair,
    LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import { orderBy, compact } from "lodash";
import logger from "loglevel";

import Credits from "../../database/credits";
import Debits from "../../database/debits";
import Users from "../../database/users";
import Withdraws from "../../database/withdraws";
import {
    updatesForCreditTransaction,
    updatesForDebitTransaction,
    updatesForDepositTransction,
    updatesForWithdrawTransaction,
} from "../../database/transaction";

import solana from "../../solana";

const popKeypair = Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(process.env.TEST_WALLET!))
);

// Processes some deposit transaction
const deposit = async (
    userWallet: string,
    amount: number,
    encodedTx: string // Encoded transaction
) => {
    const userRecord = await Users.findUserRecord(userWallet);

    // Create the Credit Record and set the tx sig
    const txSignature = await solana.sendEncodedTransaction(encodedTx);
    const pendingCredit = await Credits.createCreditRecord(
        userRecord.id,
        userRecord.balance.id,
        amount,
        "deposit",
        txSignature
    );

    // Attempt to send deposit transaction
    let attempts = 2;
    let confirmed = false;
    do {
        try {
            // If we can confirm the transaction, set the record to confirmed
            const result = await solana.confirmTransaction(
                txSignature,
                "processed"
            );

            console.log("HERERELRKIJLJKD", result);

            if (result.value.err) {
                return { err: "Could not confirm transaction " };
            }

            confirmed = true;
        } catch (e) {
            logger.error("Failed to Deposit Transaction");
            attempts = attempts - 1;

            logger.error(e);
            logger.error("Attempts", attempts);

            if (attempts == 0) {
                console.log("Could not confirm");
                return { err: "Could not confirm transaction " };
            }
        }
    } while (!confirmed && attempts > 0);

    // TODO: Fetch Transaction and make sure it says what it should
    // Fetch the Transaction and double check amout etc
    // Update the balance record
    const updatedBalance = await updatesForDepositTransction(
        userWallet,
        amount,
        pendingCredit.id
    );

    return { balance: updatedBalance.updatedBalance.amount };
};

// TODO: Refactor Deposit and Credit because they're pretty much the same
// thing
// This just straight updates the user balance in the database
const credit = async (
    // Deposit vs Credit terminology
    userWallet: string,
    amount: number,
    type: string = "credit",
    gameId?: number
) => {
    // TODO: not sure this line is needed or not
    // const userRecord = await Users.findUserRecord(userWallet);

    // Update the balance record
    const updatedBalance = await updatesForCreditTransaction(
        userWallet,
        amount,
        type,
        gameId
    );

    return { balance: updatedBalance.updatedBalance.amount };
};

// Attempts to debit the user balance
const debit = async (
    userWallet: string,
    debitAmount: number,
    gameId?: number
) => {
    const remainingAmount = await updatesForDebitTransaction(
        userWallet,
        debitAmount,
        gameId
    );
    return { balance: remainingAmount.balance };
};

// Withdraw a certain number of credits for a user
// TODO: Async job hook up stuff for this
// TODO: Set a minimum to withdraw
const withdraw = async (userWallet: string, withdrawAmount: number) => {
    if (typeof withdrawAmount !== "number") {
        return { err: "Withdraw amount is not a number!" };
    }
    const withdrawCreditAmount = Math.floor(withdrawAmount * LAMPORTS_PER_SOL);
    const userRecord = await Users.findUserRecord(userWallet);

    if (!userRecord)
        return { err: `Could not find user Record for ${userWallet}` };

    const amount = await updatesForWithdrawTransaction(
        userRecord.id,
        userRecord.balance.id,
        userWallet,
        userRecord.balance.amount,
        withdrawCreditAmount
    );

    // Actually Send Sol
    const withdrawTx = new Transaction();
    const userPubkey = new PublicKey(userWallet);
    const transferIx = SystemProgram.transfer({
        fromPubkey: popKeypair.publicKey,
        toPubkey: userPubkey,
        lamports: withdrawCreditAmount,
    });
    withdrawTx.add(transferIx);

    const txSignature = await solana.sendTransaction(withdrawTx, [popKeypair]);

    await Withdraws.updateWithdrawById(amount.record.id, txSignature);

    // Might want to add retries or soemthing on this one
    const result = await solana.confirmTransaction(txSignature, "processed");
    if (!result.value.err) {
        await Withdraws.updateWithdrawById(amount.record.id, txSignature, true);
    }

    return {
        txSignature,
        withdrawCreditAmount,
        solAmount: withdrawCreditAmount,
        remainingBalance: amount.remainingBalance,
    };
};

// Convenience method to return the most recent deposits for a user
const getDepositsForUser = async (userWallet: string, take: number = 5) => {
    const userRecord = await Users.findUserRecordWithoutBalance(userWallet);

    if (!userRecord) {
        return { deposits: [] };
    }

    const deposits = await Credits.getUserCreditsById(
        userRecord.id,
        "deposit",
        take
    );

    return { deposits };
};

// Convenience method to return the most recent deposits for a user
const getWithdrawsForUser = async (userWallet: string, take: number = 5) => {
    const userRecord = await Users.findUserRecordWithoutBalance(userWallet);

    if (!userRecord) {
        return { withdraws: [] };
    }

    const withdraws = await Debits.getUserDebitsById(userRecord.id, take);
    return { withdraws };
};

// TODO: Implement this
const getHistory = async (userWallet) => {
    const [deposits, withdraws] = await Promise.all([
        getDepositsForUser(userWallet),
        getWithdrawsForUser(userWallet),
    ]);

    // Format this history a little...
    const history = [
        ...deposits.deposits.map((w) => {
            return {
                amount: w.amount,
                createdAt: w.createdAt,
                type: "deposit",
            };
        }),
        ,
        ...withdraws.withdraws.map((w) => {
            return {
                amount: w.amount,
                createdAt: w.createdAt,
                type: "withdraw",
            };
        }),
    ];
    const orderedHistory = compact(orderBy(history, "createdAt", "desc"));

    return { err: null, history: orderedHistory };
};

// Retuns the debits for a specific user
const getDebitsForUser = async (userWallet: string) => {
    const userRecord = await Users.findUserRecordWithoutBalance(userWallet);

    if (!userRecord) {
        return { err: "Could not find User", debits: null };
    }

    const debits = await Debits.getUserDebits(userRecord, 10);

    return { err: null, debits };
};

// Returns Individual records for tall of the credits
const getCreditsForUser = async (userWallet: string) => {
    const userRecord = await Users.findUserRecordWithoutBalance(userWallet);

    if (!userRecord) {
        return { err: "Could not find User", debits: null };
    }

    const credits = await Credits.getUserCredits(userRecord, 10);

    return { err: null, credits };
};

// Retuns all of the bets in the system
const getAll = () => {};

export default {
    credit,
    deposit,
    debit,
    withdraw,
    getAll,
    getHistory,
    getCreditsForUser,
    getDebitsForUser,
};
