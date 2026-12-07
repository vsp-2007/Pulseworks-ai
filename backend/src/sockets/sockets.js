import { Server } from "socket.io";
import socketAuth from "./socketAuth.js";
import socketHandler from "./socketHandler.js";

const initializeSockets = (server) => {
    const io = new Server(server, { cors: { origin: true } });
    io.use(socketAuth);
    return socketHandler(io);
};

/*
 * Previous inline event handlers are retained for reference.
 * The active implementation is registered by socketHandler above.
 *
 * io.on("connection", (socket) => {
        console.log(`Socket connected: ${socket.id}`);

        socket.on("join_workspace", async (payload = {}, acknowledge = () => {}) => {
            if (!socket.user?.userId) {
                return acknowledge({ ok: false, error: "Sign in to join workspace chat." });
            }
            const workspaceId = payload?.workspaceId;
            if (typeof workspaceId !== "string" || !/^[a-f\d]{24}$/i.test(workspaceId)) {
                return acknowledge({ ok: false, error: "Invalid workspace." });
            }

            try {
                const membership = await WorkspaceUserMap.exists({
                    userId: socket.user.userId,
                    workspaceId,
                });
                if (!membership) {
                    return acknowledge({ ok: false, error: "You do not have access to this workspace." });
                }

                if (socket.data.workspaceRoom) {
                    await socket.leave(socket.data.workspaceRoom);
                }
                socket.data.workspaceRoom = `workspace:${workspaceId}`;
                await socket.join(socket.data.workspaceRoom);
                return acknowledge({ ok: true });
            } catch (error) {
                console.error("Could not join workspace chat:", error.message);
                return acknowledge({ ok: false, error: "Could not join workspace chat." });
            }
        });

        socket.on("workspace_message", async (payload = {}, acknowledge = () => {}) => {
            const workspaceRoom = socket.data.workspaceRoom;
            if (!socket.user?.userId || !workspaceRoom) {
                return acknowledge({ ok: false, error: "Join a workspace before sending a message." });
            }
            const text = payload?.text;
            if (typeof text !== "string" || !text.trim() || text.trim().length > 2000) {
                return acknowledge({ ok: false, error: "Messages must be between 1 and 2,000 characters." });
            }

            try {
                const workspaceId = workspaceRoom.slice("workspace:".length);
                const membership = await WorkspaceUserMap.exists({
                    userId: socket.user.userId,
                    workspaceId,
                });
                if (!membership) {
                    await socket.leave(workspaceRoom);
                    delete socket.data.workspaceRoom;
                    return acknowledge({ ok: false, error: "You no longer have access to this workspace." });
                }

                io.to(workspaceRoom).emit("workspace_message", {
                    id: `${socket.id}:${Date.now()}`,
                    userId: socket.user.userId,
                    userName: socket.user.name || "Workspace member",
                    text: text.trim(),
                    createdAt: new Date().toISOString(),
                });
                return acknowledge({ ok: true });
            } catch (error) {
                console.error("Could not send workspace message:", error.message);
                return acknowledge({ ok: false, error: "Could not send your message." });
            }
        });

        socket.on("send_message", (data) => {
            console.log(`Message received from ${socket.id}:`, data);
            socket.emit("receive_message", {
                response: "Message received",
                data,
            });
        })

        socket.on("join_room",(roomId)=>{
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
            console.log(`user ${socket.id} joined`)
            if(roomId){
                socket.join(roomId);
                console.log("added to a room",socket.rooms);
            }

        })

        socket.on("disconnect", () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });
 */

export default initializeSockets;

