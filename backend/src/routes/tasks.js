import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import authenticate from "../middleware/authenticate.js";
import validate from "../middleware/validate.js";
import { taskQuerySchema, taskSchema } from "../validators/schemas.js";

const router = Router();
router.use(authenticate);

router.get("/", validate(taskQuerySchema, "query"), async (req, res, next) => {
    try {
        const { page, limit, status, priority } = req.validatedQuery;
        const filter = { workspaceId: req.user.workspaceId };
        if (status) filter.status = status;
        if (priority) filter.priority = priority;

        const [items, total] = await Promise.all([
            Task.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            Task.countDocuments(filter),
        ]);
        return res.json({ items, page, total });
    } catch (error) {
        return next(error);
    }
});



router.get("/stats", async (req, res, next) => {
    try {
        const [byStatus, byPriority] = await Promise.all([
            Task.aggregate([
                { $match: { workspaceId: new mongoose.Types.ObjectId(req.user.workspaceId) } },
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ]),
            Task.aggregate([
                { $match: { workspaceId: new mongoose.Types.ObjectId(req.user.workspaceId) } },
                { $group: { _id: "$priority", count: { $sum: 1 } } },
            ]),
        ]);
        return res.json({
            byStatus: Object.fromEntries(byStatus.map((item) => [item._id, item.count])),
            byPriority: Object.fromEntries(byPriority.map((item) => [item._id, item.count])),
        });
    } catch (error) {
        return next(error);
    }
});

router.post("/", validate(taskSchema), async (req, res, next) => {
    try {
        const task = await Task.create({
            ...req.body,
            workspaceId: req.user.workspaceId,
            createdBy: req.user.id, //userId: req.user.userId
        });
        return res.status(201).json({ task });
    } catch (error) {
        return next(error);
    }
});


router.get("/:id", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ status: "error", code: "NOT_FOUND", message: "Task not found." });
        }
        const task = await Task.findOne({ _id: req.params.id, workspaceId: req.user.workspaceId });
        if (!task) {
            return res.status(404).json({ status: "error", code: "NOT_FOUND", message: "Task not found." });
        }
        return res.json({ task });
    } catch (error) {
        return next(error);
    }
});

router.patch("/:id", validate(taskSchema.partial()), async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ status: "error", code: "NOT_FOUND", message: "Task not found." });
        }
        const filter = { _id: req.params.id, workspaceId: req.user.workspaceId };
        if (req.user.role !== "admin") filter.createdBy = req.user.id;

        const task = await Task.findOneAndUpdate(filter, req.body, {
            new: true,
            runValidators: true,
        });
        if (!task) {
            return res.status(404).json({ status: "error", code: "NOT_FOUND", message: "Task not found." });
        }
        return res.json({ task });
    } catch (error) {
        return next(error);
    }
});

router.delete("/:id", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ status: "error", code: "NOT_FOUND", message: "Task not found." });
        }
        const filter = { _id: req.params.id, workspaceId: req.user.workspaceId };
        if (req.user.role !== "admin") filter.createdBy = req.user.id;
        const task = await Task.findOneAndDelete(filter);
        if (!task) {
            return res.status(404).json({ status: "error", code: "NOT_FOUND", message: "Task not found." });
        }
        return res.status(204).end();
    } catch (error) {
        return next(error);
    }
});

export default router;
