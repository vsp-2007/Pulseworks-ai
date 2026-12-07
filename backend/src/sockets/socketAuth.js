import jwt from "jsonwebtoken";

export function socketAuth(socket, next) {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token) {
        return next(new Error("Authentication required"));
    }

    try {
        socket.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch {
        return next(new Error("Invalid or expired token"));
    }
}

export default socketAuth;
