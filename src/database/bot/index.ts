import db from "..";

const getBotConfig = async () => {
    const config = await db.botConfig.findFirst();
    return config;
}

const createBotConfig = async () => {
    await db.botConfig.create({
        data: { id: 1, isOn: "On" }
    });
    return {msg: "success"};
}

export default {
    getBotConfig,
    createBotConfig,
};
