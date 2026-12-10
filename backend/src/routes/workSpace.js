import { Router } from "express";
import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";
import WorkspaceMember from "../models/wsUserMap.js";
import User from "../models/User.js";

const router = Router();
const isValidId = (id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id);

const roleFor = (membership, workspace) => (
    String(membership.userId?._id || membership.userId) === String(workspace.userId) ||
    membership.role === "admin"
        ? "admin"
        : "member"
);

const getAccess = async (workspaceId, userId) => {
    if (!isValidId(workspaceId)) return null;
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return null;
    const membership = await WorkspaceMember.findOne({ workspaceId, userId });
    if (!membership) return null;
    return { workspace, membership, role: roleFor(membership, workspace) };
};

const requireAdmin = async (workspaceId, userId, res) => {
    const access = await getAccess(workspaceId, userId);
    if (!access) {
        res.status(404).json({ message: "Workspace not found" });
        return null;
    }
    if (access.role !== "admin") {
        res.status(403).json({ message: "Workspace admin access required" });
        return null;
    }
    return access;
};

const toPublicMember = (membership, workspace) => {
    const user = membership.userId;
    if (!user || !user._id) return null;
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: roleFor(membership, workspace),
    };
};

const serializeWorkspace = (workspace, role, memberships = []) => {
    const members = memberships.map((membership) => toPublicMember(membership, workspace)).filter(Boolean);
    return {
        _id: workspace._id,
        name: workspace.name,
        userId: workspace.userId,
        role,
        members,
        memberCount: members.length,
    };
};

const revokeMemberSockets = async (req, workspaceId, userId) => {
    const workspaceRooms = req.app.get("workspacehandler");
    if (!workspaceRooms?.leaveRoom) {
        throw new Error("Workspace socket handler is not configured");
    }
    await workspaceRooms.leaveRoom(userId, workspaceId);
};

router.get("/", async (req, res, next) => {
    try {
        const memberships = await WorkspaceMember.find({ userId: req.user.userId }).populate("workspaceId");
        const workspaces = [];
        for (const membership of memberships) {
            if (!membership.workspaceId) continue;
            const workspace = membership.workspaceId;
            const members = await WorkspaceMember.find({ workspaceId: workspace._id })
                .populate("userId", "name email");
            workspaces.push(serializeWorkspace(workspace, roleFor(membership, workspace), members));
        }
        return res.json({ workspaces });
    } catch (error) {
        return next(error);
    }
});

router.get("/:workspaceId", async (req, res, next) => {
    try {
        const access = await getAccess(req.params.workspaceId, req.user.userId);
        if (!access) return res.status(404).json({ message: "Workspace not found" });
        const memberships = await WorkspaceMember.find({ workspaceId: access.workspace._id })
            .populate("userId", "name email");
        return res.json({
            workspace: serializeWorkspace(access.workspace, access.role, memberships),
        });
    } catch (error) {
        return next(error);
    }
});

const createWorkspace = async (req, res, next) => {
    try {
        const name = req.body?.name ?? req.body?.content?.name;
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
            return res.status(400).json({ message: "Workspace name must be between 2 and 60 characters" });
        }
        const userId = req.user.userId;
        const workspace = await Workspace.create({ name: name.trim(), userId });
        const membership = await WorkspaceMember.create({ userId, workspaceId: workspace._id, role: "admin" });
        const creator = {
            _id: userId,
            name: req.user.name,
            email: req.user.email,
        };
        return res.status(req.path === "/add" ? 200 : 201).json({
            message: "Workspace created successfully",
            workspace: serializeWorkspace(workspace, "admin", [
                { ...membership.toObject(), userId: creator, role: "admin" },
            ]),
        });
    } catch (error) {
        return next(error);
    }
};

router.post("/", createWorkspace);
router.post("/add", createWorkspace);

router.patch("/:workspaceId", async (req, res, next) => {
    try {
        const access = await requireAdmin(req.params.workspaceId, req.user.userId, res);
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
    const access = await requireAdmin(workspaceId, requesterId, res);
    if (!access) return null;
    if (!mongoose.isValidObjectId(userId)) {
        res.status(400).json({ message: "Invalid user" });
        return null;
    }
    const user = await User.findById(userId).select("name email");
    if (!user) {
        res.status(404).json({ message: "User not found" });
        return null;
    }
    if (await WorkspaceMember.exists({ workspaceId, userId })) {
        res.status(409).json({ message: "This user is already a workspace member" });
        return null;
    }
    const membership = await WorkspaceMember.create({ workspaceId, userId, role: "member" });
    return { access, membership, user };
};

router.post("/:workspaceId/invites", async (req, res, next) => {
    try {
        const access = await requireAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;
        const email = req.body?.email;
        if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ message: "Enter a valid email address" });
        }
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("name email");
        if (!user) return res.status(404).json({ message: "No account exists for that email yet" });
        const result = await addMember(req.params.workspaceId, user._id, req.user.userId, res);
        if (!result) return;
        return res.status(201).json({
            message: "Member added successfully",
            member: {
                id: result.user._id.toString(),
                name: result.user.name,
                email: result.user.email,
                role: "member",
            },
        });
    } catch (error) {
        return next(error);
    }
});

const addUserToWorkspace = async (req, res, next) => {
    try {
        const content = req.body?.content || req.body;
        const result = await addMember(
            req.params.workspaceId ?? content?.workspaceId,
            content?.userId,
            req.user.userId,
            res
        );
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
        const access = await requireAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;
        if (!isValidId(req.params.memberId)) {
            return res.status(400).json({ message: "Invalid member" });
        }
        const memberId = new mongoose.Types.ObjectId(req.params.memberId);
        if (String(access.workspace.userId) === memberId.toString()) {
            return res.status(400).json({ message: "The workspace creator cannot be removed" });
        }
        const result = await WorkspaceMember.deleteOne({
            workspaceId: access.workspace._id,
            userId: memberId,
        });
        if (!result.deletedCount) {
            return res.status(404).json({ message: "Workspace member not found" });
        }
        await revokeMemberSockets(req, access.workspace._id, memberId);
        return res.json({ message: "Member removed successfully" });
    } catch (error) {
        return next(error);
    }
});

router.delete("/:workspaceId/leave", async (req, res, next) => {
    try {
        const access = await getAccess(req.params.workspaceId, req.user.userId);
        if (!access) return res.status(404).json({ message: "Workspace not found" });
        if (String(access.workspace.userId) === String(req.user.userId)) {
            return res.status(400).json({ message: "The workspace creator cannot leave. Delete the workspace instead." });
        }
        await WorkspaceMember.deleteOne({
            workspaceId: access.workspace._id,
            userId: req.user.userId,
        });
        await revokeMemberSockets(req, access.workspace._id, req.user.userId);
        return res.json({ message: "You left the workspace successfully" });
    } catch (error) {
        return next(error);
    }
});

router.delete("/:workspaceId", async (req, res, next) => {
    try {
        const access = await requireAdmin(req.params.workspaceId, req.user.userId, res);
        if (!access) return;
        const memberships = await WorkspaceMember.find({ workspaceId: access.workspace._id }).select("userId");
        await Promise.all(memberships.map(({ userId }) => revokeMemberSockets(req, access.workspace._id, userId)));
        await Workspace.deleteOne({ _id: access.workspace._id });
        await WorkspaceMember.deleteMany({ workspaceId: access.workspace._id });
        return res.json({ message: "Workspace deleted successfully" });
    } catch (error) {
        return next(error);
    }
});

export default router;

/*
 * Incomplete workspace-route draft from the working copy, retained for reference:
 *
 * router.post("/add", async (req, res) => {
 *     let workspaceName =
 *     if (mapresult) {}
 * });
 *
 * router.post("/adduser/:workspaceid", async (req, res) => {
 *     const constent = req.body?.content;
 *     const email = content?.email;
 *     const result = await User.findOne({});
 * });
 */
