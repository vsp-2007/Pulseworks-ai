import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Tasks.js";
import requireAuth from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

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
