import { createServer } from "node:http";
import { Server } from "socket.io";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
// Legacy bootstrap retained for reference; do not combine it with the direct Socket.IO setup below.
// import initializeSockets from "./sockets/sockets.js";
import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
import usersRouter from "./routes/users.js";
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/airoute.js";
import workspace from "./routes/workSpace.js";
import socketAuth from "./sockets/socketAuth.js"
import socketHandler from "./sockets/socketHandler.js";
import workspaceHandler from "./sockets/workspaceHandler.js";


const app = express();
const server = createServer(app);
const port = process.env.PORT || 3000;
// initializeSockets(server);
const io = new Server(server, { cors: { origin: true } });
app.set("io", io);
io.use(socketAuth);
workspaceHandler(io);
app.set("workspacehandler",workspaceHandler);



app.use(express.json());
app.use(cors());
app.use((req, res, next) => {
    console.log("received:", req.method, req.path);
    next();
});

app.use("/api/auth", authRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/users", usersRouter);
app.use("/api/ai", requireAuth, aiRouter)
app.use("/api/workspace", requireAuth, workspace);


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

    console.error("API request failed:", error.message);
    return res.status(500).json({ message: "Unable to complete the request" });
});

const start = async () => {
    //MongoDB connection
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");
    // Previous setup listened through Socket.IO itself, creating a separate HTTP server:
    // io.listen(port, () => {
    //     console.log(`API running at http://localhost:${port}`);
    // });
    server.listen(port, () => {
        console.log(`API running at http://localhost:${port}`);
    });
};

start().catch((error) => {
    console.error("Could not start the application:", error.message);
    process.exitCode = 1;
});

export default app;
