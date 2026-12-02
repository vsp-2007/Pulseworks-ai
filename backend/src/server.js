import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
import usersRouter from "./routes/users.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());
app.use((req, res, next) => {
    console.log("received:", req.method, req.path);
    next();
});

app.use("/api/auth", authRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/users", usersRouter);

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
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/Pulse-AI");
    console.log("MongoDB Connected");
    app.listen(port, () => {
        console.log(`API running at http://localhost:${port}`);
    });
};

start().catch((error) => {
    console.error("Could not start the application:", error.message);
    process.exitCode = 1;
});

export default app;
