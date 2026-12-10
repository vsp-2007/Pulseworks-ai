import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, test, expect, beforeEach, jest } from "@jest/globals";

process.env.JWT_SECRET = "jest-task-test-secret";

const mockTaskCreate = jest.fn();
jest.unstable_mockModule("../../src/models/Tasks.js", () => ({
  default: { create: mockTaskCreate },
}));

const [{ default: tasksRouter }, { default: requireAuth }] = await Promise.all([
  import("../../src/routes/tasks.js"),
  import("../../src/middlewares/auth.js"),
]);
const app = express();
app.use(express.json());
app.use("/api/tasks", requireAuth, tasksRouter);
const owner = new mongoose.Types.ObjectId().toString();
const token = jwt.sign(
  { userId: owner, role: "Member" },
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
);

beforeEach(() => {
  mockTaskCreate.mockReset();
  mockTaskCreate.mockImplementation(async (task) => ({ ...task, _id: "created-task" }));
});

describe("Test task based API calls/paths", () => {
  test("Need to create a new task without error", async () => {
    const response = await request(app)
      .post("/api/tasks/")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Task 1 from the test API", owner });

    expect(response.status).toBe(201); 
    expect(response.body.title).toBe("Task 1 from the test API");
    expect(response.body.owner).toBe(owner);
  });

  test("Task title is missing/empty", async () => {
    const response = await request(app)
      .post("/api/tasks/")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "", owner });

    expect(response.status).toBe(400);
  });

  test("Auth header is missing", async () => {
    const response = await request(app)
      .post("/api/tasks/")
      .send({ title: "Unauthorized task", owner });

    expect(response.status).toBe(401);
  });
});