import { Server } from "socket.io";
import socketAuth from "./socketAuth.js";
import socketHandler from "./socketHandler.js";
import workspaceHandler from "./workspaceHandler.js";

const initializeSockets = (server) => {
    const io = new Server(server, { cors: { origin: true } });
    // Reject unauthenticated connections before registering event handlers.
    io.use(socketAuth);
    const workspaceRooms = workspaceHandler(io);
    socketHandler(io, workspaceRooms);
    return { io, workspaceRooms };
};

export default initializeSockets;

