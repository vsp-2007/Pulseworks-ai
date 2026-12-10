import logger from "../config/logger.js";

const userRoom = (userId) => `user:${userId}`;

export default function socketHandler(io, workspaceRooms) {
    io.on("connection", (socket) => {
        logger.info("Socket connected", { socketId: socket.id });
        socket.join(userRoom(socket.user.userId));

        socket.on("join_workspace", async (payload = {}, acknowledge = () => {}) => {
            const workspaceId = payload?.workspaceId;
            if (typeof workspaceId !== "string") {
                return acknowledge({ ok: false, error: "Invalid workspace." });
            }

            try {
                await workspaceRooms.joinRoom(socket.user.userId, workspaceId);
                return acknowledge({ ok: true });
            } catch (error) {
                if (error.message === "You do not have access to this workspace.") {
                    return acknowledge({ ok: false, error: error.message });
                }
                logger.error("Could not join workspace chat", { error: error.message });
                return acknowledge({ ok: false, error: "Could not join workspace chat." });
            }
        });

        socket.on("workspace_message", async (payload = {}, acknowledge = () => {}) => {
            const room = socket.data.workspaceRoom;
            const text = payload?.text;
            if (!room) {
                return acknowledge({ ok: false, error: "Join a workspace before sending a message." });
            }
            if (typeof text !== "string" || !text.trim() || text.trim().length > 2000) {
                return acknowledge({ ok: false, error: "Messages must be between 1 and 2,000 characters." });
            }

            const workspaceId = room.slice("workspace:".length);
            try {
                if (!await workspaceRooms.isMember(socket.user.userId, workspaceId)) {
                    await workspaceRooms.leaveRoom(socket.user.userId, workspaceId);
                    return acknowledge({ ok: false, error: "You no longer have access to this workspace." });
                }

                io.to(room).emit("workspace_message", {
                    id: `${socket.id}:${Date.now()}`,
                    userId: socket.user.userId,
                    userName: socket.user.name || "Workspace member",
                    text: text.trim(),
                    createdAt: new Date().toISOString(),
                });
                return acknowledge({ ok: true });
            } catch (error) {
                logger.error("Could not send workspace message", { error: error.message });
                return acknowledge({ ok: false, error: "Could not send your message." });
            }
        });

        socket.on("send_message", (data) => {
            logger.info("Received socket message", { socketId: socket.id });
            socket.emit("receive_message", {
                response: "Message received successfully",
                data,
            });
        });

        socket.on("join_room", (roomId) => {
            const rooms = Array.isArray(roomId) ? roomId : [roomId];
            const unauthorizedWorkspaceRoom = rooms.some((room) =>
                typeof room === "string" &&
                room.startsWith("workspace:") &&
                room !== socket.data.workspaceRoom
            );
            if (unauthorizedWorkspaceRoom) {
                socket.emit("room_error", "Join workspace chat through the authenticated workspace flow.");
                return;
            }

            if (roomId) socket.join(roomId);
        });

        socket.on("disconnect", () => {
            logger.info("Socket disconnected", { socketId: socket.id });
        });
    });

    return io;
}
