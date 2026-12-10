import mongoose from "mongoose";
import WorkspaceMember from "../models/wsUserMap.js";

const userRoom = (userId) => `user:${userId}`;
const workspaceRoom = (workspaceId) => `workspace:${workspaceId}`;

const workspaceHandler = (io) => {
    const isMember = async (userId, workspaceId) => {
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(workspaceId)) return false;
        return Boolean(await WorkspaceMember.exists({ userId, workspaceId }));
    };

    const joinRoom = async (userId, workspaceId) => {
        if (!await isMember(userId, workspaceId)) {
            throw new Error("You do not have access to this workspace.");
        }

        const room = workspaceRoom(workspaceId);
        const sockets = [...io.sockets.sockets.values()].filter(
            (socket) => socket.rooms.has(userRoom(userId))
        );
        await Promise.all(sockets.map(async (socket) => {
            if (socket.data.workspaceRoom && socket.data.workspaceRoom !== room) {
                await socket.leave(socket.data.workspaceRoom);
            }
            socket.data.workspaceRoom = room;
            await socket.join(room);
        }));
        return room;
    };

    const leaveRoom = async (userId, workspaceId) => {
        const room = workspaceRoom(workspaceId);
        const sockets = [...io.sockets.sockets.values()].filter(
            (socket) => socket.rooms.has(userRoom(userId)) &&
                socket.data.workspaceRoom === room
        );
        await Promise.all(sockets.map(async (socket) => {
            await socket.leave(room);
            delete socket.data.workspaceRoom;
            socket.emit("workspace_access_revoked", {
                message: "Your access to this workspace chat has ended.",
            });
        }));
    };

    const broadcastEvent = (workspaceId, eventType, metadata) => {
        if (!mongoose.isValidObjectId(workspaceId)) throw new Error("Invalid workspace ID.");
        if (typeof eventType !== "string" || !eventType.trim()) {
            throw new Error("A socket event name is required.");
        }
        io.to(workspaceRoom(workspaceId)).emit(eventType, metadata);
    };

    return { joinRoom, leaveRoom, broadcastEvent, isMember };
};

export default workspaceHandler;
