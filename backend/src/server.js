import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
import usersRouter from "./routes/users.js";
import requireAuth from "./middlewares/auth.js";
import aiRateLimiter from "./middlewares/rateLimit.js";
import aiRouter from "./routes/airoute.js";
import workspaceRouter from "./routes/workSpace.js";
import initializeSockets from "./sockets/sockets.js";
import logger from "./config/logger.js";
import morgan from "morgan";

const app = express();
const server = createServer(app);
const port = process.env.PORT || 3000;
const { io, workspaceRooms } = initializeSockets(server);
app.set("io", io);
app.set("workspacehandler", workspaceRooms);

app.use(
    morgan("combined",{
        stream : {
            write : (message) => {
                logger.http(message.trim());
            }
        }
    })
);


app.use(express.json());
app.use(cors());
app.use((req, res, next) => {
    logger.info("HTTP request", { method: req.method, path: req.path });
    next();
});

app.use("/api/auth", authRouter);
app.use("/api/tasks", requireAuth, tasksRouter);
app.use("/api/users", usersRouter);
app.use("/api/ai", requireAuth, aiRateLimiter, aiRouter);
app.use("/api/workspace", requireAuth, workspaceRouter);


app.get("/api/health", (req, res) => {
    res.json({
        application: "Pulseworks Ai",
        Status: "running",
    });
});

app.get("/api/empty", (req, res) => {
    res.json({
        application: "Pulseworks Ai",
        Status: "running",
        Info: "Dummy Api",
    });
});

app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.name === "MulterError") {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Each image must be 5 MB or smaller"
            : "Upload no more than 5 images at a time";
        return res.status(status).json({ message });
    }
    if (error.code === "INVALID_FILE_TYPE") {
        return res.status(400).json({ message: error.message });
    }
    if (error.code === 11000) {
        return res.status(409).json({ message: "An account with this email already exists" });
    }
    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({ message: error.message });
    }

    logger.error("API request failed", { error: error.message });
    return res.status(500).json({ message: "Unable to complete the request" });
});

const start = async () => {
    const missingConfiguration = ["MONGO_URI", "JWT_SECRET"]
        .filter((name) => !process.env[name]);
    if (missingConfiguration.length) {
        throw new Error(`Missing required environment variables: ${missingConfiguration.join(", ")}`);
    }

    await mongoose.connect(process.env.MONGO_URI);
    logger.info("MongoDB connected");
    server.listen(port, () => {
        logger.info("API listening", { url: `http://localhost:${port}` });
    });
};

start().catch((error) => {
    logger.error("Could not start the application", { error: error.message });
    process.exitCode = 1;
});

export default app;
