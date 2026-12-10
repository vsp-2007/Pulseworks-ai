import { io } from "socket.io-client";

let socket = null;
let socketToken = null;

export const getSocket = (token) => {
    if (!token) {
        throw new Error("A login token is required to connect to Socket.IO.");
    }

    if (socket && socketToken !== token) {
        disconnectSocket();
    }

    if (!socket) {
        socketToken = token;
        socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
            auth: { token },
            autoConnect: false,
        });
    }

    return socket;
};

export const disconnectSocket = (socketToDisconnect = socket) => {
    if (!socketToDisconnect) return;
    socketToDisconnect.disconnect();
    if (socketToDisconnect === socket) {
        socket = null;
        socketToken = null;
    }
};

/*
 * Previous unauthenticated connection:
 * const socket = io("http://localhost:3000");
 */