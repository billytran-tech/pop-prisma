import { PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { orderBy, compact } from "lodash";
import { logger } from "../../logger";
import db from "..";
import Debits from "../debits";
import solana from "../../solana";
import { popKeypair, DEPOSIT_WALLET, MIN_WITHDRAWAL_AMOUNT } from "../../config";

const insufficientAmountError = "Could not debit account because of insuffient funds";

function delay(time: number) {
    return new Promise(resolve => setTimeout(resolve, time));
}

// Processes some deposit transaction
const deposit = async (
    userWallet: string,
    amount: number,
    encodedTx: string, // Encoded transaction
) => {
    const userRecord = await db.user.findFirst({
        where: { wallet: userWallet },
        include: { balance: true },
    });

    // Create the Credit Record and set the tx sig
    const txSignature = await solana.sendEncodedTransaction(encodedTx);

    const pendingCredit = await db.credit.create({
        data: {
            amount,
            user: { connect: { id: userRecord.id } },
            balance: { connect: { id: userRecord.balance.id } },
            type: "deposit",
            txSignature: txSignature,
        },
    });

    // Attempt to confirm transaction
    let attempts = 2;
    let confirmed = false;
    while (!confirmed && attempts--) {
        try {
            const latestBlockHash = await solana.getLatestBlockhash();
            // Wait until transaction confirmed
            await solana.confirmTransaction(
                {
                    blockhash: latestBlockHash.blockhash,
                    lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
                    signature: txSignature,
                },
                "confirmed",
            );

            confirmed = true;
        } catch (e) {
            logger.error("Failed to confirm transaction", e);
            // Sleep for 1 seconds until next confirmation if not confirmed transaction
            await delay(1000);
        }
    }

    if (!confirmed) {
        return { err: "Could not confirm transaction" };
    }

    // Attempt to finalize transaction
    attempts = 2;
    let finalized = false;
    while (!finalized && attempts--) {
        try {
            const latestBlockHash = await solana.getLatestBlockhash();
            // Wait until transaction finalized
            await solana.confirmTransaction(
                {
                    blockhash: latestBlockHash.blockhash,
                    lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
                    signature: txSignature,
                },
                "finalized",
            );

            finalized = true;
        } catch (e) {
            logger.error("Failed to finalize transaction", e);
            // Sleep for 1 seconds until next finalization if not finalized transaction
            await delay(1000);
        }
    }

    if (!finalized) {
        return { err: "Could not finalize transaction" };
    }

    // Attempt to parse transaction
    attempts = 2;
    let pasedTx = null;
    while (!pasedTx && attempts--) {
        try {
            // Try to get parsed transaction data
            pasedTx = await solana.getParsedTransaction(txSignature, "finalized");
        } catch (e) {
            logger.error("Could not parse transaction", e);
        } finally {
            // Sleep for 1 second if parsing failed
            if (!pasedTx) {
                await delay(1000);
            }
        }
    }

    if (!pasedTx) {
        return { err: "Invalid transaction request error" };
    }

    const parseTxInfo = pasedTx.transaction.message.instructions[0];
    // Parsed tx info should have "parsed" attribute
    if ("parsed" in parseTxInfo) {
        const destinationWallet = parseTxInfo.parsed.info.destination as string;
        const sourceWallet = parseTxInfo.parsed.info.source as string;
        const lamportsTransfer = parseTxInfo.parsed.info.lamports as number;

        // Check if the transaction is real or fake
        if (destinationWallet !== DEPOSIT_WALLET || sourceWallet !== userWallet || lamportsTransfer !== amount) {
            return { err: "Invalid transaction request" };
        }
    } else {
        return { err: "Invalid transaction" };
    }

    // Fetch the Transaction and double check amout etc
    // Update the balance record
    const updatedBalance = await db.$transaction(async tx => {
        const user = await tx.user.findFirst({
            where: { wallet: userWallet },
            include: { balance: true },
        });
        let userBalance = user.balance;

        if (!user) {
            return { err: "Could not find user by wallet Address" };
        }

        if (!userBalance) {
            logger.info(`Balance does not exist for user ${userWallet}. Creating`);

            userBalance = await tx.balance.create({
                data: {
                    amount: 0,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    type: "solana",
                    user: {
                        connect: {
                            id: user.id,
                        },
                    },
                },
            });
        }

        const newBalance = Number(userBalance.amount) + amount;

        const updatedBalance = await tx.balance.update({
            where: { id: userBalance.id },
            data: { amount: newBalance, updatedAt: new Date() },
        });

        await db.credit.update({
            where: { id: pendingCredit.id },
            data: { confirmed: true, updatedAt: new Date() },
        });

        return { err: null, updatedBalance };
    });
    if (updatedBalance.err) return { err: updatedBalance.err };

    return { balance: updatedBalance.updatedBalance.amount };
};

// TODO: Refactor Deposti and Credit because they're pretty much the same
// thing
// This just straight updates the user balance in the database
const credit = async (
    // Deposit vs Credit terminology
    userWallet: string,
    amount: number,
    type: string = "credit",
    gameId?: number,
) => {
    const user = await db.user.findFirst({
        where: { wallet: userWallet },
        include: { balance: true },
    });
    const userBalance = user.balance;

    if (!user) return { err: "Could not find user by wallet Address" };

    if (!userBalance) {
        return { err: `Balance does not exist for user ${userWallet}` };
    }

    await db.credit.create({
        data: {
            amount,
            user: { connect: { id: user.id } },
            balance: { connect: { id: userBalance.id } },
            type: type,
            game: { connect: { id: gameId } },
        },
    });

    const newBalance = Number(userBalance.amount) + amount;

    const updatedBalance = await db.balance.update({
        where: { id: userBalance.id },
        data: { amount: newBalance, updatedAt: new Date() },
    });

    return { err: null, balance: updatedBalance.amount };
};

// Withdraw a certain number of credits for a user
// TODO: Async job hook up stuff for this
// TODO: Set a minimum to withdraw
const withdraw = async (userWallet: string, withdrawAmount: number) => {
    if (typeof withdrawAmount !== "number") {
        return { err: "Withdrawal amount is not a number!" };
    }

    const withdrawCreditAmount = Math.floor(withdrawAmount * LAMPORTS_PER_SOL);
    if (withdrawCreditAmount < MIN_WITHDRAWAL_AMOUNT) {
        return { err: "Withdrawal amount is less than minimam" };
    }

    const userRecord = await db.user.findFirst({
        where: { wallet: userWallet },
        include: { balance: true },
    });

    if (!userRecord) return { err: `Could not find user Record for ${userWallet}` };

    const amount = await db.$transaction(async tx => {
        // Check Balance
        const userBalance = await getBalance(userWallet);
        if (userBalance.balance < withdrawCreditAmount) {
            return { err: insufficientAmountError };
        }

        // Update the balance amount and create a debit record
        const remainingBalance = Number(userRecord.balance.amount) - withdrawCreditAmount;

        const userHasEnough = remainingBalance > 0;

        // User does not have enough to withdraw
        if (!userHasEnough) {
            logger.warn(`User does not have enough credits to withdraw`, userWallet, withdrawCreditAmount);
            return { err: "User does not have enough credits to withdraw" };
        }

        // Check Play Wallet Balance
        const vaultBalance = await solana.getBalance(popKeypair.publicKey);
        if (vaultBalance < withdrawCreditAmount) return { err: "Insufficient play wallet balance" };

        // Create the withdraw Record
        const withdrawRecord = await db.withdraw.create({
            data: {
                amount: BigInt(withdrawCreditAmount),
                // amount: { set: withdrawCreditAmount },
                user: { connect: { id: userRecord.id } },
                balance: { connect: { id: userRecord.balance.id } },
            },
        });

        return {
            err: null,
            withdrawCreditAmount,
            record: withdrawRecord,
            remainingBalance,
        };
    });

    // Do not transfer SOL if there is error while debit
    if (amount.err) return { err: amount.err };

    try {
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
        await db.withdraw.update({
            where: { id: amount.record.id },
            data: { txSignature: txSignature, updatedAt: new Date() },
        });

        if (txSignature) {
            // Update the Balance
            const updatedBalance = await db.balance.update({
                where: { id: userRecord.balance.id },
                data: {
                    amount: Number(userRecord.balance.amount) - withdrawCreditAmount,
                    updatedAt: new Date(),
                },
            });
        }

        // Might want to add retries or soemthing on this one
        const result = await solana.confirmTransaction(txSignature, "processed");
        if (!result.value.err) {
            await db.withdraw.update({
                where: { id: amount.record.id },
                data: {
                    txSignature: txSignature,
                    updatedAt: new Date(),
                    confirmed: true,
                },
            });
        } else {
            // Restore the Balance
            const resotoredBalance = await db.balance.update({
                where: { id: userRecord.balance.id },
                data: {
                    amount: Number(userRecord.balance.amount) + withdrawCreditAmount,
                    updatedAt: new Date(),
                },
            });
        }

        return {
            txSignature,
            withdrawCreditAmount,
            solAmount: withdrawCreditAmount,
            remainingBalance: amount.remainingBalance,
        };
    } catch (e) {
        return { err: e };
    }
};

// Get the credit balance for a user
// Right now since we're only dealing with solan, the type will always be sol
const getBalance = async (userWallet: string) => {
    logger.info(`Fetching credit balance for ${userWallet}`);

    const userRecord = await db.user.findFirst({
        where: { wallet: userWallet },
    });

    if (!userRecord) return { err: `Could not find user Record for ${userWallet}` };

    const creditBalance = await db.balance.findFirst({
        where: { user: userRecord, type: "solana" },
    });

    if (!creditBalance) {
        logger.warn("No Balance exists for", userWallet);
        return { balance: 0 }; // Record hasn't been created yet?
    }

    return { balance: creditBalance.amount };
};

// Convenience method to return the most recent deposits for a user
const getDepositsForUser = async (userWallet: string, take: number = 5) => {
    const userRecord = await db.user.findFirst({
        where: { wallet: userWallet },
    });

    if (!userRecord) {
        return { deposits: [] };
    }

    const deposits = await db.credit.findMany({
        where: { userId: userRecord.id, type: "deposit", confirmed: true },
        orderBy: { createdAt: "desc" },
        take: 100,
    });

    return { deposits };
};

// TODO: Implement this
const getHistory = async userWallet => {
    const [deposits, withdraws] = await Promise.all([getDepositsForUser(userWallet), Debits.getWithdrawsForUser(userWallet)]);

    // Format this history a little...
    const history = [
        ...deposits.deposits.map(w => {
            return {
                amount: w.amount,
                createdAt: w.createdAt,
                type: "deposit",
            };
        }),
        ,
        ...withdraws.withdraws.map(w => {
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

// Returns Individual records for tall of the credits
const getCreditsForUser = async (userWallet: string) => {
    const userRecord = await db.user.findFirst({
        where: { wallet: userWallet },
    });

    if (!userRecord) {
        return { err: "Could not find User", debits: null };
    }

    const credits = await db.credit.findMany({
        where: { user: userRecord },
        orderBy: { createdAt: "desc" },
        take: 10,
    });

    return { err: null, credits };
};

// Retuns all of the bets in the system
const getAll = () => {};

export default {
    credit,
    deposit,
    withdraw,
    getAll,
    getBalance,
    getHistory,
    getCreditsForUser,
};
