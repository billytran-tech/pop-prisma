import db from "../db";

const insufficientAmountError =
    "Could not debit account because of insuffient funds";

// Processes some deposit transaction
const deposit = async (
    // Deposit vs Credit terminology
    userWallet: string,
    amount: number
    // tx: string, // Encoded transaction
) => {
    // Need to put on chain interaction in here somewhere
    const updatedBalance = db.$transaction(async (tx) => {
        const user = await tx.user.findFirst({
            where: { wallet: userWallet },
            include: { balance: true },
        });
        let userBalance = user.balance;

        if (!user) return { err: "Could not find user by wallet Address" };

        if (!userBalance) {
            console.log("Balance does not exist. Creating");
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
        const depositRecord = await tx.credit.create({
            data: {
                amount: amount,
                user: { connect: { id: user.id } },
                balance: { connect: { id: userBalance.id } },
            },
        });

        const newBalance = Number(userBalance.amount) + amount;

        const updatedBalance = await tx.balance.update({
            where: { id: userBalance.id },
            data: { amount: newBalance, updatedAt: new Date() },
        });

        return { updatedBalance };
    });

    return updatedBalance;
};

// Attempts to debit the user balance
const debit = async (userWallet: string, debitAmount: number) => {
    const remainingAmount = await db.$transaction(async (tx) => {
        const user = await db.user.findFirst({
            where: { wallet: userWallet },
            include: { balance: true },
        });

        // Do some checks
        if (!user) return { err: "Could not find user" };
        if (!user.balance)
            return {
                err: insufficientAmountError,
            };
        if (user.balance.amount < debitAmount)
            return { err: insufficientAmountError };

        // Update the balance amount and create a debit record
        const remainingBalance = Number(user.balance.amount) - debitAmount;
        const debitRecord = await db.debit.create({
            data: {
                amount: debitAmount,
                user: {
                    connect: { id: user.id },
                },
                balance: {
                    connect: { id: user.balance.id },
                },
            },
        });
        const updatedBalance = await db.balance.update({
            where: { id: user.balance.id },
            data: { amount: remainingBalance },
        });

        return updatedBalance.amount;
    });

    return { balance: remainingAmount };
};

// Withdraw a certain number of credits for a user
// TODO: Async job hook up stuff for this
const withdraw = () => {};

// Get the credit balance for a user
// Right now since we're only dealing with solan, the type will always be sol
const getBalance = async (userWallet: string) => {
    const userRecord = await db.user.findFirst({
        where: { wallet: userWallet },
    });

    if (!userRecord)
        return { err: `Could not find user Record for ${userWallet}` };

    const creditBalance = await db.balance.findFirst({
        where: { user: userRecord, type: "solana" },
    });

    if (!creditBalance) {
        console.log("No Balance exists for", userWallet);
        return { balance: 0 }; // Record hasn't been created yet?
    }

    return { balance: creditBalance.amount };
};

// Retuns the debits for a specific user
const getDebitsForUser = () => {};

// Retuns all of the bets in the system
const getAll = () => {};

export default {
    deposit,
    debit,
    withdraw,
    getAll,
    getBalance,
};
