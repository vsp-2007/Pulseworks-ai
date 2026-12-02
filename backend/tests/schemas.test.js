import test from "node:test";
import assert from "node:assert/strict";
import { taskQuerySchema, taskSchema } from "../src/validators/schemas.js";

test("task schema accepts the workspace task fields and rejects unknown operators", () => {
    const validTask = taskSchema.safeParse({
        title: "Prepare report",
        description: "",
        status: "in_progress",
        priority: "high",
        dueDate: "2026-12-05",
        owner: "Alex",
    });
    const clearedDueDate = taskSchema.safeParse({
        title: "Prepare report",
        status: "in_progress",
        priority: "high",
        dueDate: null,
        owner: "Alex",
    });
    const injection = taskSchema.safeParse({
        title: { $ne: null },
        status: "todo",
        owner: "Alex",
    });

    assert.equal(validTask.success, true);
    assert.equal(clearedDueDate.success, true);
    assert.equal(injection.success, false);
});

test("task query schema caps page size at 50", () => {
    assert.equal(taskQuerySchema.safeParse({ page: "1", limit: "50" }).success, true);
    assert.equal(taskQuerySchema.safeParse({ page: "1", limit: "51" }).success, false);
});
