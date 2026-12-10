import { Router } from "express";
import mongoose from "mongoose";
import { analyseContent, isAiConfigured } from "../ai/gemini-test.js";
import Task from "../models/Tasks.js";

const router = Router();

router.post("/analyse", async (req, res) => {
    const content = req.body?.content;
    if (typeof content !== "string" || content.trim() === "") {
        return res.status(400).json({ message: "Content is required" });
    }
    if (!isAiConfigured()) {
        return res.status(503).json({ message: "AI analysis is not configured" });
    }
    const customPrompt = typeof req.body?.customPrompt === "string" ? req.body.customPrompt.trim() : "";
    const result = await analyseContent(content, customPrompt || undefined);
    res.json({ message: "Analysis completed", result });
});

router.post("/analyse/:taskId", async (req, res) => {
    const taskId = req.params.taskId;
    if (!mongoose.isValidObjectId(taskId)) {
        return res.status(404).json({ message: "Task not found" });
    }

    const task = await Task.findOne({ _id: taskId, userId: req.user.userId });
    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    if (!isAiConfigured()) {
        return res.status(503).json({ message: "AI analysis is not configured" });
    }
    const description = task.description;
    const customPrompt = typeof req.body?.customPrompt === "string" ? req.body.customPrompt.trim() : "";
    const prompt = `Task description: ${description}`;
    const result = await analyseContent(prompt, customPrompt || undefined);

    return res.json({
        message: "Analysis complete ",
        "description": description,
        result,
    });
});


export default router;