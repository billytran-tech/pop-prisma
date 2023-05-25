import db from "..";

const getRooms = async () => {
    let result = {success: false, data: null, msg: ""};

    try {
        const rooms = await db.room.findMany({});
        result = {success: true, data: rooms, msg: ""}
    } catch(e) {
        result = {success: false, data: false, msg: String(e)}
    } finally {
        return result;
    }
}

export default {
    getRooms
}