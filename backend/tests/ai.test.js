import express from "express";
import request from "supertest";
import { afterEach, expect, test } from "@jest/globals";
import { analyseContent, isAiConfigured } from "../src/ai/gemini-test.js";
import aiRouter from "../src/routes/airoute.js";

const app = express();
app.use(express.json());
app.use("/api/ai", aiRouter);

const originalApiKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_AI_MODEL;

afterEach(() => {
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalApiKey;

    if (originalModel === undefined) delete process.env.GEMINI_AI_MODEL;
    else process.env.GEMINI_AI_MODEL = originalModel;
});

test("AI analysis reports missing configuration without contacting the provider", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_AI_MODEL;

    expect(isAiConfigured()).toBe(false);
    await expect(analyseContent("Task details")).rejects.toThrow("AI analysis is not configured");
});

test("AI endpoint returns service unavailable when configuration is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_AI_MODEL;

    const response = await request(app)
        .post("/api/ai/analyse")
        .send({ content: "Task details" });

    expect(response.status).toBe(503);
    expect(response.body.message).toBe("AI analysis is not configured");
});
