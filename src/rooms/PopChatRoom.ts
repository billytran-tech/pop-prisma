import { Room } from "colyseus";
import Users from "../popGame/users";
import jwt, { JwtPayload } from "jsonwebtoken";

export class PopChatRoom extends Room {
    static chatHistoryMaxLength = 100; // Maybe less? Maybe more
    chatHistory = [];

    onCreate(options) {
        console.log("PopChatRoom created!", options);

        this.onMessage("message", async (client, message) => {
            console.log(
                "ChatRoom received message from",
                client.sessionId,
                ":",
                message
            );
            const messageJwt = message.jwt;

            const decodedJwt = jwt.verify(
                messageJwt,
                process.env.SECRET
            ) as JwtPayload;

            const result = await Users.getUserByWallet(decodedJwt.publicKey);

            let chatHandle;
            if (result.user) {
                chatHandle =
                    result.user.handle || decodedJwt.publicKey.slice(0, 5); // Maybe should use db record
            } else {
                chatHandle = decodedJwt.publicKey.slice(0, 5);
            }

            const renderedMessage = `[${chatHandle}] ${message.message}`;
            this.broadcast("chat-messages", {
                message: renderedMessage,
            });
            this.addMessageToHistory(renderedMessage);
        });

        // User is attempting to set their global handle
        this.onMessage("set-handle", async (client, setHandleMsg) => {
            const messageJwt = setHandleMsg.jwt;

            const decodedJwt = jwt.verify(
                messageJwt,
                process.env.SECRET
            ) as JwtPayload;

            const userPubKey = decodedJwt.publicKey;

            // If it Checks out
            const newHandle = setHandleMsg.nickname;
            const result = await Users.setHandleForUser(userPubKey, newHandle);

            result.err
                ? client.send("error", result)
                : client.send("set-handle-success", result);
        });

        // Client is asking for the chat History
        this.onMessage("history", async (client, historyReqParams) => {
            client.send("history-data", this.chatHistory);
        });
    }

    onJoin(client) {
        this.broadcast("messages", `${client.sessionId} joined.`);
    }

    onLeave(client) {
        this.broadcast("messages", `${client.sessionId} left.`);
    }

    onDispose() {
        console.log("Dispose ChatRoom");
    }

    addMessageToHistory(message: string) {
        console.log("adding message to history");
        // Remove one of the entries if the length is big
        if (this.chatHistory.length >= PopChatRoom.chatHistoryMaxLength) {
            this.chatHistory.shift();
        }

        this.chatHistory.push(message);
    }
}
