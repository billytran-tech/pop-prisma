import db from "..";

const addFund = async (
    authority: string,
    amount: number,
    type: string,
    txHash: string,
) => {
    let result = {success: false, data: null, msg: ""};
    try {
        const addFundRes = await db.fund.create({
            data: {
                authority: authority,
                amount: amount,
                type: type,
                txHash: txHash
            }
        });
        result = {success: true, data: addFundRes, msg: "Fund record added"}
    } catch(e) {
        result = {success: false, data: null, msg: String(e)}
    } finally {
        return result;
    }
}

const getFunds = async (
    authority: string,
) => {
    let result = {success: false, data: null, msg: ""};
    try {
        const funds = await db.fund.findMany({
            where: {authority: authority},
            orderBy: {createdAt: "desc"}
        })
        result = {success: true, data: funds, msg: ""}
    } catch(e) {
        result = {success: false, data: null, msg: String(e)}
    } finally {
        return result;
    }
}

export default {
    addFund,
    getFunds
}