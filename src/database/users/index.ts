import db from "..";

const getUserStatus = async (
    authority: string,
) => {
    let result = {success: false, data: null, msg: ""};
    try {
        const status = await db.users.findMany({
            where: {authority: authority}
        })
        result = {success: true, data: status, msg: ""}
    } catch(e) {
        result = {success: false, data: null, msg: String(e)}
    } finally {
        return result;
    }
}

export default {
    getUserStatus,
};
