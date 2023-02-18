import { Connection } from "@solana/web3.js";

const rpcUrl = process.env.RPC_URL;
const connection = new Connection(rpcUrl);

export default connection;
