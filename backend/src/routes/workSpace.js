import { Router } from "express";
import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/wsUserMap.js";
import User from "../models/User.js";

const router = Router();
const objectIdPattern = /^[a-f\d]{24}$/i;

const validObjectId = (id) => typeof id === "string" && objectIdPattern.test(id);
const validWorkspaceId = validObjectId;
const workspaceRole = (membership, workspace) => {
    const userId = membership.userId?._id || membership.userId;
    if (String(userId) === String(workspace.userId)) return "admin";
    return membership.role === "admin" ? "admin" : "member";
};

const getWorkspaceAccess = async (workspaceId, userId) => {
    if (!validWorkspaceId(workspaceId)) return { status: 404 };

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return { status: 404 };

    const membership = await WorkspaceMember.findOne({ workspaceId, userId });
    if (!membership) return { status: 404 };

    return {
        workspace,
        membership,
        role: workspaceRole(membership, workspace),
    };
};

const publicMember = (membership, workspace) => {
    const user = membership.userId;
    if (!user) return null;

    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: workspaceRole(membership, workspace),
    };
};

const serializeWorkspace = (workspace, role, memberships = []) => {
    const members = memberships.map((membership) => publicMember(membership, workspace)).filter(Boolean);
    return {
        _id: workspace._id,
        name: workspace.name,
        userId: workspace.userId,
        role,
        members,
        memberCount: members.length,
    };
};

const revokeWorkspaceSockets = async (io, workspaceId, userId = null) => {
    const room = `workspace:${workspaceId}`;
    const matchingSockets = [...io.sockets.sockets.values()].filter((socket) => (
        socket.data.workspaceRoom === room &&
        (userId === null || String(socket.user?.userId) === String(userId))
    ));

    await Promise.all(matchingSockets.map(async (socket) => {
        await socket.leave(room);
        delete socket.data.workspaceRoom;
        socket.emit("workspace_access_revoked", { message: "Your access to this workspace chat has ended." });
    }));
};

const requireWorkspaceAdmin = async (workspaceId, userId, res) => {
    const access = await getWorkspaceAccess(workspaceId, userId);
    if (access.status) {
        res.status(access.status).json({ message: "Workspace not found" });
        return null;
    }
    if (access.role !== "admin") {
        res.status(403).json({ message: "Workspace admin access required" });
        return null;
    }
    return access;
};

const createWorkspace = async (req, res, next) => {
    try {
        const name = req.body?.name ?? req.body?.content?.name;
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
            return res.status(400).json({ message: "Workspace name must be between 2 and 60 characters" });
        }

        const userId = req.user.userId;
        const workspace = await Workspace.create({ name: name.trim(), userId });
        await WorkspaceMember.create({ userId, workspaceId: workspace._id, role: "admin" });
        const status = req.path === "/add" ? 200 : 201;
        const creator = {
            id: userId,
            name: req.user.name,
            email: req.user.email,
            role: "admin",
        };
        return res.status(status).json({
            message: "Workspace created successfully",
            workspace: {
                ...serializeWorkspace(workspace, "admin"),
                members: [creator],
                memberCount: 1,
            },
        });
    } catch (error) {
        return next(error);
    }
};

router.get("/", async (req, res, next) => {
    try {
        const ownMemberships = await WorkspaceMember.find({ userId: req.user.userId }).populate("workspaceId");
        const uniqueWorkspaces = new Map();
        ownMemberships.forEach((membership) => {
            if (membership.workspaceId) uniqueWorkspaces.set(String(membership.workspaceId._id), {
                workspace: membership.workspaceId,
                membership,
            });
        });

        const workspaceIds = [...uniqueWorkspaces.keys()];
        const allMemberships = workspaceIds.length
            ? await WorkspaceMember.find({ workspaceId: { $in: workspaceIds } }).populate("userId", "name email")
            : [];
        const membersByWorkspace = new Map();
        allMemberships.forEach((membership) => {
            const workspaceId = String(membership.workspaceId);
            const members = membersByWorkspace.get(workspaceId) || [];
            members.push(membership);
            membersByWorkspace.set(workspaceId, members);
        });

        const workspaces = [...uniqueWorkspaces.entries()].map(([id, { workspace, membership }]) => (
            serializeWorkspace(
                workspace,
                workspaceRole(membership, workspace),
                membersByWorkspace.get(id) || []
            )
        ));
        return res.json({ workspaces });
    } catch (error) {
        return next(error);
    }
});

router.get("/:workspaceId", async (req, res, next) => {
    try {
        const access = await getWorkspaceAccess(req.params.workspaceId, req.user.userId);
        if (access.status) return res.status(404).json({ message: "Workspace not found" });

        const memberships = await WorkspaceMember.find({ workspaceId: access.workspace._id })
            .populate("userId", "name email");
        return res.json({
            workspace: serializeWorkspace(access.workspace, access.role, memberships),
        });
    } catch (error) {
        return next(error);
    }
});

router.post("/", createWorkspace);
router.post("/add", createWorkspace);

router.patch("/:workspaceId", async (req, res, next) => {
    try {
        const access = await requireWorkspaceAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;

        const name = req.body?.name;
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
            return res.status(400).json({ message: "Workspace name must be between 2 and 60 characters" });
        }

        access.workspace.name = name.trim();
        await access.workspace.save();
        const memberships = await WorkspaceMember.find({ workspaceId: access.workspace._id })
            .populate("userId", "name email");
        return res.json({
            message: "Workspace updated successfully",
            workspace: serializeWorkspace(access.workspace, access.role, memberships),
        });
    } catch (error) {
        return next(error);
    }
});

const addMember = async (workspaceId, userId, requesterId, res) => {
    const access = await requireWorkspaceAdmin(workspaceId, requesterId, res);
    if (!access) return null;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ message: "Invalid user" });
        return null;
    }
    const user = await User.findById(userId).select("name email");
    if (!user) {
        res.status(404).json({ message: "User not found" });
        return null;
    }

    const existing = await WorkspaceMember.findOne({ workspaceId, userId });
    if (existing) {
        res.status(409).json({ message: "This user is already a workspace member" });
        return null;
    }

    const membership = await WorkspaceMember.create({ workspaceId, userId, role: "member" });
    return { access, membership, user };
};

router.post("/:workspaceId/invites", async (req, res, next) => {
    try {
        const access = await requireWorkspaceAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;

        const email = req.body?.email;
        if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ message: "Enter a valid email address" });
        }
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("name email");
        if (!user) {
            return res.status(404).json({ message: "No account exists for that email yet" });
        }

        const result = await addMember(req.params.workspaceId, user._id, req.user.userId, res);
        if (!result) return;
        return res.status(201).json({
            message: "Member invited successfully",
            member: publicMember({ ...result.membership.toObject(), userId: result.user }, result.access.workspace),
        });
    } catch (error) {
        return next(error);
    }
});

const addUserToWorkspace = async (req, res, next) => {
    try {
        const content = req.body?.content || req.body;
        const userId = content?.userId;
        const workspaceId = req.params.workspaceId ?? content?.workspaceId;
        const result = await addMember(workspaceId, userId, req.user.userId, res);
        if (!result) return;
        return res.status(200).json({ message: "User added to workspace successfully", map: result.membership });
    } catch (error) {
        return next(error);
    }
};

router.post("/addUser", addUserToWorkspace);
router.post("/adduser/:workspaceId", addUserToWorkspace);

router.delete("/:workspaceId/members/:memberId", async (req, res, next) => {
    try {
        const access = await requireWorkspaceAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;

        if (!validObjectId(req.params.memberId)) {
            return res.status(400).json({ message: "Invalid member" });
        }
        const memberId = new mongoose.Types.ObjectId(req.params.memberId).toString();
        if (String(access.workspace.userId) === memberId) {
            return res.status(400).json({ message: "The workspace creator cannot be removed" });
        }

        const result = await WorkspaceMember.deleteOne({
            workspaceId: access.workspace._id,
            userId: memberId,
        });
        if (!result.deletedCount) {
            return res.status(404).json({ message: "Workspace member not found" });
        }
        await revokeWorkspaceSockets(
            req.app.get("io"),
            access.workspace._id,
            memberId
        );
        return res.json({ message: "Member removed successfully" });
    } catch (error) {
        return next(error);
    }
});

router.delete("/:workspaceId/leave", async (req, res, next) => {
    try {
        const access = await getWorkspaceAccess(req.params.workspaceId, req.user.userId);
        if (access.status) return res.status(404).json({ message: "Workspace not found" });
        if (String(access.workspace.userId) === String(req.user.userId)) {
            return res.status(400).json({ message: "The workspace creator cannot leave. Delete the workspace instead." });
        }

        await WorkspaceMember.deleteOne({
            workspaceId: access.workspace._id,
            userId: req.user.userId,
        });
        await revokeWorkspaceSockets(req.app.get("io"), access.workspace._id, req.user.userId);
        return res.json({ message: "You left the workspace successfully" });
    } catch (error) {
        return next(error);
    }
});

router.delete("/:workspaceId", async (req, res, next) => {
    try {
        const access = await requireWorkspaceAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;

        await Workspace.deleteOne({ _id: access.workspace._id });
        await WorkspaceMember.deleteMany({ workspaceId: access.workspace._id });
        await revokeWorkspaceSockets(req.app.get("io"), access.workspace._id);
        return res.json({ message: "Workspace deleted successfully" });
    } catch (error) {
        return next(error);
    }
});

export default router;
