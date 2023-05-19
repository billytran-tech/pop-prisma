import db from "..";

const getBotConfig = async () => {
    const config = await db.botConfig.findFirst();
    if (!config) {
        const configCreateRes = await db.botConfig.create({
            data: { id: 1, isOn: "On" }
        });
        return configCreateRes;
    }
    return config;
}
export default {
    getBotConfig,
};
