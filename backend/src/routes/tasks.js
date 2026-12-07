import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Tasks.js";
import requireAuth from "../middlewares/auth.js";
import uploadTaskAttachments from "../middlewares/taskAttachments.js";
import cloudinary, { isCloudinaryConfigured, uploadTaskImage } from "../services/cloudinary.js";

const router = Router();
router.use(requireAuth);
const MAX_TASK_ATTACHMENTS = 20;

// let tasks = [{
//     id: 1,
//     title: "Study JS",
//     description: "",
//     status: "todo",
//     owner: "Alex"
// }, {
//     id: 2,
//     title: "Create Frontend Modules",
//     description: "",
//     status: 'todo',
//     owner: 'Alex'
// }]
// let nextId = 3

router.get("/stats", async (req, res, next) => {
    try {
        const grouped = await Task.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(req.user.userId) } },
            {
                $facet: {
                    byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
                    byPriority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
                },
            },
        ]);
        const [{ byStatus, byPriority }] = grouped;
        return res.json({
            byStatus: Object.fromEntries(byStatus.map(({ _id, count }) => [_id, count])),
            byPriority: Object.fromEntries(byPriority.map(({ _id, count }) => [_id, count])),
        });
    } catch (error) {
        return next(error);
    }
});

router.get("/", async (req, res, next) => {
    try {
        const tasks = await Task.find({ userId: req.user.userId }).sort({ createdAt: -1 });
        return res.json(tasks);
    } catch (error) {
        return next(error);
    }
});

router.get("/:id", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Task not found" });
        }
        const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }
        return res.json(task);
    } catch (error) {
        return next(error);
    }
});

router.post("/:id/attachments", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Task not found" });
        }
        if (!isCloudinaryConfigured) {
            return res.status(503).json({ message: "Attachment uploads are not configured" });
        }

        const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }
        if (task.attachments.length >= MAX_TASK_ATTACHMENTS) {
            return res.status(400).json({ message: "A task can have at most 20 attachments" });
        }
        req.task = task;
        return next();
    } catch (error) {
        return next(error);
    }
}, uploadTaskAttachments, async (req, res, next) => {
    const files = req.files ?? [];
    const task = req.task;
    if (files.length === 0) {
        return res.status(400).json({ message: "Choose at least one image to upload" });
    }
    if (task.attachments.length + files.length > MAX_TASK_ATTACHMENTS) {
        return res.status(400).json({ message: "A task can have at most 20 attachments" });
    }

    const uploadedAssets = [];
    try {
        for (const file of files) {
            uploadedAssets.push(await uploadTaskImage(file.buffer));
        }

        task.attachments.push(...uploadedAssets.map((asset, index) => ({
            url: asset.secure_url,
            publicId: asset.public_id,
            originalName: files[index].originalname,
        })));
        await task.save();
        return res.status(201).json(task);
    } catch (error) {
        const cleanupResults = await Promise.allSettled(
            uploadedAssets.map((asset) => cloudinary.uploader.destroy(asset.public_id, { resource_type: "image" }))
        );
        cleanupResults.forEach((result) => {
            if (result.status === "rejected") {
                console.error("Could not clean up a failed task attachment upload:", result.reason.message);
            }
        });
        return next(error);
    }
});

router.delete("/:id/attachments/:attachmentId", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.attachmentId)) {
            return res.status(404).json({ message: "Attachment not found" });
        }
        if (!isCloudinaryConfigured) {
            return res.status(503).json({ message: "Attachment storage is not configured" });
        }

        const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }
        const attachment = task.attachments.id(req.params.attachmentId);
        if (!attachment) {
            return res.status(404).json({ message: "Attachment not found" });
        }

        const result = await cloudinary.uploader.destroy(attachment.publicId, { resource_type: "image" });
        if (result.result !== "ok" && result.result !== "not found") {
            return res.status(502).json({ message: "Could not remove the image from storage" });
        }

        attachment.deleteOne();
        await task.save();
        return res.json(task);
    } catch (error) {
        return next(error);
    }
});

router.post("/", async (req, res, next) => {
    try {
        const { title, description = "", status = "To Do", priority = "Medium", dueDate = null, owner } = req.body;
        if (typeof title !== "string" || title.trim().length < 3 ||
            typeof owner !== "string" || !owner.trim()) {
            return res.status(400).json({ message: "A title and owner are required" });
        }

        const task = await Task.create({
            title: title.trim(),
            description,
            status,
            priority,
            dueDate: dueDate || null,
            owner: owner.trim(),
            userId: req.user.userId,
        });
        return res.status(201).json(task);
    } catch (error) {
        return next(error);
    }
});

router.post("/wstask", async (req, res, next) => {
    try {
        const { title, description = "", status = "To Do", owner, workspaceId } = req.body;
        if (typeof title !== "string" || title.trim().length < 3 ||
            typeof owner !== "string" || !owner.trim() ||
            !mongoose.isValidObjectId(workspaceId)) {
            return res.status(400).json({ message: "A title, owner, and valid workspace ID are required" });
        }

        const task = await Task.create({
            title: title.trim(),
            description,
            status,
            owner: owner.trim(),
            userId: req.user.userId,
            workspace: workspaceId,
            taskvisibility: "Public",
        });
        return res.status(201).json(task);
    } catch (error) {
        return next(error);
    }
});

router.put("/:id", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Task not found" });
        }
        const updates = {};
        for (const field of ["title", "description", "status", "priority", "dueDate", "owner"]) {
            if (Object.hasOwn(req.body, field)) {
                updates[field] = req.body[field];
            }
        }
        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.userId },
            { $set: updates },
            { new: true, runValidators: true }
        );
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }
        return res.json(task);
    } catch (error) {
        return next(error);
    }
});

router.delete("/:id", async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Task not found" });
        }
        const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }
        return res.json({ message: "Deleted Successfully", deletedTask: task });
    } catch (error) {
        return next(error);
    }
});




// res.json(tasks)
// tasks = [...tasks, {
//     id: nextId++,
//     title: title,
//     description: description,
//     status: status,
//     owner: owner
// }]

// let updatedTask = {}
// tasks = tasks.map((el) => {
//     if (el.id === Number(req.params.id)) {
//         updatedTask = {
//             id: el.id,
//             title: title || el.title,
//             description: description || el.description,
//             status: status || el.status,
//             owner: owner || el.owner
//         }
//         return updatedTask
//     } else {
//         return el
//     }
// })
// res.json({
//     message: "task updated",
//     updatedTask: updatedTask
// })

//  const task = tasks.find((el) => el.id === Number(req.params.id))
// if(!task){
//     return res.status(404).json({message : "task not found"})
// }
// const remaining = tasks.filter((el) => { return el.id !== Number(req.params.id) })
// tasks = remaining
// res.json({
//     message: "Successfully deleted",
//     tasks: tasks
// })

export default router;
