import { PublicKey, SystemProgram, LAMPORTS_PER_SOL, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import { orderBy, compact } from "lodash";
import { logger } from "../../logger";
import db from "..";
import Debits from "../debits";
import solana from "../../solana";
import { popKeypair, DEPOSIT_WALLET, MIN_WITHDRAWAL_AMOUNT } from "../../config";

const sleep = async (ms: number) => {
    return new Promise(r => setTimeout(r, ms));
};

// Processes some deposit transaction
const deposit = async (
    userWallet: string,
    amount: number,
    encodedTx: string, // Encoded transaction
) => {
    try {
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
                await sleep(1000);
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
                await sleep(1000);
            }
        }

        if (!finalized) {
            return { err: "Could not finalize transaction" };
        }

        // Attempt to parse transaction
        attempts = 2;
        let parsedTx = null;
        while (!parsedTx && attempts--) {
            try {
                // Try to get parsed transaction data
                parsedTx = await solana.getParsedTransaction(txSignature, "finalized");
            } catch (e) {
                logger.error("Could not parse transaction", e);
            } finally {
                // Sleep for 1 second if parsing failed
                if (!parsedTx) {
                    await sleep(1000);
                }
            }
        }

        if (!parsedTx || (parsedTx && parsedTx.meta?.err)) {
            return { err: "Invalid transaction request error" };
        }

        const parseTxInfo = parsedTx.transaction.message.instructions[0];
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
            try {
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

                return { updatedBalance };
            } catch (e) {
                logger.error(e);
                return { err: "Could not update balance for deposit" };
            }
        });
        if (updatedBalance.err) return { err: updatedBalance.err };

        return { balance: updatedBalance.updatedBalance.amount };
    } catch (e) {
        logger.error(e);
        return { err: "Could not deposit" };
    }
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
    try {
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

        return { balance: updatedBalance.amount };
    } catch (e) {
        logger.error(e);
        return { err: "Could not add credit" };
    }
};

// Withdraw a certain number of credits for a user
// TODO: Async job hook up stuff for this
const withdraw = async (userWallet: string, withdrawAmount: number) => {
    if (typeof withdrawAmount !== "number") {
        return { err: "Withdrawal amount is not a number!" };
    }

    const withdrawCreditAmount = Math.floor(withdrawAmount * LAMPORTS_PER_SOL);
    if (withdrawCreditAmount < MIN_WITHDRAWAL_AMOUNT) {
        return { err: "Withdrawal amount is less than minimam" };
    }

    try {
        const userRecord = await db.user.findFirst({
            where: { wallet: userWallet },
            include: { balance: true },
        });

        if (!userRecord) return { err: `Could not find user Record for ${userWallet}` };

        const now = new Date();
        now.setMinutes(now.getMinutes() - 10);

        const previousWithdrawRecords = await db.withdraw.findMany({
            where: {
                userId: userRecord.id,
                confirmed: true,
                createdAt: {
                    gt: now,
                },
            },
        });
        if (previousWithdrawRecords.length > 0) {
            return { err: "Cannot withdraw over once within 10 mins" };
        }

        const amount = await db.$transaction(async tx => {
            try {
                // Check Balance
                const userBalance = await getBalance(userWallet);
                if (userBalance.balance < withdrawCreditAmount) {
                    logger.warn(`User does not have enough credits to withdraw`, userWallet, withdrawCreditAmount);
                    return { err: "User does not have enough credits to withdraw" };
                }

                // Update the balance amount and create a debit record
                const remainingBalance = Number(userBalance.balance) - withdrawCreditAmount;

                // Check Play Wallet Balance
                const vaultBalance = await solana.getBalance(popKeypair.publicKey);
                if (vaultBalance < withdrawCreditAmount) return { err: "Insufficient play wallet balance" };

                // Create the withdraw Record
                const withdrawRecord = await db.withdraw.create({
                    data: {
                        amount: withdrawCreditAmount,
                        user: { connect: { id: userRecord.id } },
                        balance: { connect: { id: userRecord.balance.id } },
                    },
                });

                return {
                    withdrawCreditAmount,
                    record: withdrawRecord,
                    remainingBalance,
                };
            } catch (e) {
                logger.error(e);
                return { err: "Could not find valid withdrawal" };
            }
        });

        // Do not transfer SOL if there is error while debit
        if (amount.err) return { err: amount.err };

        const userPubkey = new PublicKey(userWallet);

        const latestBlockHash = await solana.getLatestBlockhash();

        // create an array with your desires `instructions`
        const instructions = [
            SystemProgram.transfer({
                fromPubkey: popKeypair.publicKey,
                toPubkey: userPubkey,
                lamports: withdrawCreditAmount,
            }),
        ];

        // create v0 compatible message
        const messageV0 = new TransactionMessage({
            payerKey: popKeypair.publicKey,
            recentBlockhash: latestBlockHash.blockhash,
            instructions,
        }).compileToV0Message();

        const transaction = new VersionedTransaction(messageV0);

        // sign your transaction with the required `Signers`
        transaction.sign([popKeypair]);

        // send our v0 transaction to the cluster
        const txid = await solana.sendTransaction(transaction);
        if (!txid) {
            return { err: "Transaction not sent to network" };
        }

        // Update the Balance
        await db.balance.update({
            where: { id: userRecord.balance.id },
            data: {
                amount: Number(userRecord.balance.amount) - withdrawCreditAmount,
                updatedAt: new Date(),
            },
        });

        await db.withdraw.update({
            where: { id: amount.record.id },
            data: { txSignature: txid, updatedAt: new Date() },
        });

        // Confirm Transaction
        const confirmation = await solana.confirmTransaction({
            signature: txid,
            blockhash: latestBlockHash.blockhash,
            lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        });
        if (confirmation.value.err) {
            return { err: "Transaction not confirmed" };
        }

        // Might want to add retries or soemthing on this one
        await db.withdraw.update({
            where: { id: amount.record.id },
            data: {
                txSignature: txid,
                updatedAt: new Date(),
                confirmed: true,
            },
        });

        return {
            txid,
            withdrawCreditAmount,
            solAmount: withdrawCreditAmount,
            remainingBalance: amount.remainingBalance,
        };
    } catch (e) {
        logger.error(e);
        return { err: "Withdrawal transaction failed" };
    }
};

// Get the credit balance for a user
// Right now since we're only dealing with solan, the type will always be sol
const getBalance = async (userWallet: string) => {
    logger.info(`Fetching credit balance for ${userWallet}`);

    try {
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
    } catch (e) {
        logger.error(e);
        return { err: "Could not get user balance" };
    }
};

// Convenience method to return the most recent deposits for a user
const getDepositsForUser = async (userWallet: string, take: number = 5) => {
    try {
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
    } catch (e) {
        logger.error(e);
        return { err: "Could not get user deposit records" };
    }
};

// TODO: Implement this
const getHistory = async (userWallet: string) => {
    try {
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

        return { history: orderedHistory };
    } catch (e) {
        logger.error(e);
        return { err: "Could not get transaction history" };
    }
};

// Returns Individual records for tall of the credits
const getCreditsForUser = async (userWallet: string) => {
    try {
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

        return { credits };
    } catch (e) {
        logger.error(e);
        return { err: "Could not get user credits" };
    }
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
