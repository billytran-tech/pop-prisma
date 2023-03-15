import jwt from "jsonwebtoken";

// Express middleware
export function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token || token == "null") return res.sendStatus(401);

    jwt.verify(
        token,
        process.env.SECRET as string,
        (err: any, payload: any) => {
            if (!payload) return res.sendStatus(403);
            req.wallet = payload.publicKey;

            if (err) return res.sendStatus(403);

            next();
        }
    );
}
