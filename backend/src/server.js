import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
// import requireAuth from "./middleware/auth.js";
import sanitize from "./middleware/sanitize.js";
import errorHandler from "./middleware/errorHandler.js";

// app.use("/api/tasks",requireAuth,tasksRouter);
// app.use("api/auth",authRouter)

const app = express();
const port = 3000;
const clientUrl = "http://localhost:5173";

app.use(helmet());
app.use(cors({ origin: clientUrl }));
app.use(express.json({ limit: "10kb" }));
app.use(sanitize);
app.use("/api", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false,
}));

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", application: "PulseWorks AI" });
});



app.use("/api/auth", authRouter);
app.use("/api/tasks", tasksRouter);



app.use((req, res) => {
    res.status(404).json({
        status: "error",
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
    });
});
app.use(errorHandler);

const start = async () => {
    await mongoose.connect("mongodb://127.0.0.1:27017/pulseworks");
    app.listen(port, () => {
        console.log(`PulseWorks API running at http://localhost:${port}`);
    });
};

start().catch((error) => {
    console.error("Could not start PulseWorks API:", error.message);
    process.exitCode = 1;
});

export default app;
