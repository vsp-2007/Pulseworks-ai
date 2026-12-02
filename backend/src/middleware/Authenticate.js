import jwt from "jsonwebtoken";
import Session from "../models/Session.js";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/auth.js";

const authenticate = async (req, res, next) => {
    const authorization = req.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";

    if (!token) {
        return res.status(401).json({
            status: "error",
            code: "UNAUTHENTICATED",
            message: "Please log in to continue.",
        });
    }

    let payload;
    try {
        payload = jwt.verify(token, JWT_SECRET);
    } catch {
        return res.status(401).json({
            status: "error",
            code: "UNAUTHENTICATED",
            message: "Your session is invalid. Please log in again.",
        });
    }

    if (typeof payload !== "object" || !payload.sub || !payload.wid || !payload.sid) {
        return res.status(401).json({
            status: "error",
            code: "UNAUTHENTICATED",
            message: "Your session is invalid. Please log in again.",
        });
    }

    try {
        const session = await Session.findOne({
            _id: payload.sid,
            userId: payload.sub,
            revokedAt: null,
            expiresAt: { $gt: new Date() },
        });
        const user = await User.findOne({
            _id: payload.sub,
            workspaceId: payload.wid,
            isActive: true,
        });

        if (!session || !user) {
            return res.status(401).json({
                status: "error",
                code: "UNAUTHENTICATED",
                message: "Your session has expired. Please log in again.",
            });
        }

        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            workspaceId: user.workspaceId.toString(),
            sessionId: session.id,
        };
        return next();
    } catch (error) {
        return next(error);
    }
};

export default authenticate;


// import jwt from "jsonwebtoken";
// const requireAuth = (req, res, next) => {
//   const header = req.headers.authorization; // "Bearer <token>"
//   if (!header || !header.startsWith("Bearer ")) {
//     return res.status(401).json({ message: "Login required" });
//   }
//   const token = header.split(" ")[1];
//   try {
//     req.user = jwt.verify(token, 'some-random-long-string'); // { userId, role, iat, exp }
//     next();
//   } catch (err) {
//     res.status(401).json({ message: "Invalid or expired token" });
//   }
// };
// export default requireAuth;