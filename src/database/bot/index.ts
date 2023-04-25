import db from "..";

const getBotConfig = async () => {
    const config = await db.botConfig.findFirst();
    return config;
}
export default {
    getBotConfig,
};
