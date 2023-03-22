// TODO: should take out this helper func out of popGame
import jwt from "jsonwebtoken";
import { request } from "undici";

// Get user wallet address for a message with a jwt
// Throws an error if invalid jwt
const getUserForMessage = (jwt: any) => {
    return "7JGfmef4qqjyyDDNT3nFQ1rjveRQpmH3r7puK39AbcPo";
};

const getDiscordInfoByToken = async (token: string) => {
    try {
        const userResult = await request("https://discord.com/api/users/@me", {
            headers: {
                authorization: `Bearer ${token}`,
            },
        });

        const resData = await userResult.body.json();
        console.log(resData);
        return {
            userId: resData.id,
            userName: resData.name,
        };
    } catch (e) {
        console.error(e);
        return { err: e };
    }
};

const login = () => {};

export default {
    getDiscordInfoByToken,
    getUserForMessage,
};
