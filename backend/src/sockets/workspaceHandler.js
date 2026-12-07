import { isValid } from "zod/v3";
import map from "../models/wsUserMap";

const workspaceHandler = (io) => {
    const joinRoom = async (userId, workspaceId) => {
        const isValid = await Map.findById({userId: userId, workspaceId: workspaceId});
    }
    io.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`);
}
const leaveRoom = (userId, workspaceId) => {
    io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`);
    if(isValid){
        return new Error("Invalid workspace");
    }
    io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`);``
}

broadCastEvent = (userId, workspaceId, eventType, metadata) =>{
    io.to(`workspace${workspaceId}`).emit(eventType, metadata);

}

return {
    joinRoom,
    leaveRoom,
    broadCastEvent

}

export default workspaceHandler;
























// import WorkspaceUserMap from "../models/wsUserMap.js";

// export default function workspaceHandler(io, socket) {
//     socket.on("join_workspace", async (payload = {}, acknowledge = () => {}) => {
//         if (!socket.user?.userId) {
//             return acknowledge({ ok: false, error: "Sign in to join workspace chat." });
//         }
//         const workspaceId = payload?.workspaceId;
//         if (typeof workspaceId !== "string" || !/^[a-f\d]{24}$/i.test(workspaceId)) {
//             return acknowledge({ ok: false, error: "Invalid workspace." });
//         }

//         try {
//             const membership = await WorkspaceUserMap.exists({
//                 userId: socket.user.userId,
//                 workspaceId,
//             });
//             if (!membership) {
//                 return acknowledge({ ok: false, error: "You do not have access to this workspace." });
//             }

//             if (socket.data.workspaceRoom) {
//                 await socket.leave(socket.data.workspaceRoom);
//             }
//             socket.data.workspaceRoom = `workspace:${workspaceId}`;
//             await socket.join(socket.data.workspaceRoom);
//             return acknowledge({ ok: true });
//         } catch (error) {
//             console.error("Could not join workspace chat:", error.message);
//             return acknowledge({ ok: false, error: "Could not join workspace chat." });
//         }
//     });

//     socket.on("workspace_message", async (payload = {}, acknowledge = () => {}) => {
//         const workspaceRoom = socket.data.workspaceRoom;
//         if (!socket.user?.userId || !workspaceRoom) {
//             return acknowledge({ ok: false, error: "Join a workspace before sending a message." });
//         }
//         const text = payload?.text;
//         if (typeof text !== "string" || !text.trim() || text.trim().length > 2000) {
//             return acknowledge({ ok: false, error: "Messages must be between 1 and 2,000 characters." });
//         }

//         try {
//             const workspaceId = workspaceRoom.slice("workspace:".length);
//             const membership = await WorkspaceUserMap.exists({
//                 userId: socket.user.userId,
//                 workspaceId,
//             });
//             if (!membership) {
//                 await socket.leave(workspaceRoom);
//                 delete socket.data.workspaceRoom;
//                 return acknowledge({ ok: false, error: "You no longer have access to this workspace." });
//             }

//             io.to(workspaceRoom).emit("workspace_message", {
//                 id: `${socket.id}:${Date.now()}`,
//                 userId: socket.user.userId,
//                 userName: socket.user.name || "Workspace member",
//                 text: text.trim(),
//                 createdAt: new Date().toISOString(),
//             });
//             return acknowledge({ ok: true });
//         } catch (error) {
//             console.error("Could not send workspace message:", error.message);
//             return acknowledge({ ok: false, error: "Could not send your message." });
//         }
//     });
// }


// /*

// joinroom = async(userid,workspaceid) => {
//     io.in(`user${userId}`)}








// const workspaceHandler=()=> {
//     joinroom = async (userid,workspaceid) => {
//         const isValid = await Map.findid({userid:userId,workspaceid:workspaceId})
//         if(!isValid){

//         }
//         }
    
//     }

//     */