import db from "../db";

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
                    type: "sol",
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

const debit = (userWallet: string) => {};
const withdraw = () => {};
const getBalanceForUser = () => {};
const getCreditsForUser = () => {};
const getDebitsForUser = () => {};

export default {
    deposit,
    debit,
    withdraw,
    getBalanceForUser,
    getCreditsForUser,
    getDebitsForUser,
};
