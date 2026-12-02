import { randomUUID } from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import Session from "../models/Session.js";
import User from "../models/User.js";
import Workspace from "../models/Workspace.js";
import validate from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validators/schemas.js";
import authenticate from "../middleware/authenticate.js";
import { BCRYPT_ROUNDS, JWT_SECRET } from "../config/auth.js";

const router = Router();
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        status: "error",
        code: "RATE_LIMITED",
        message: "Too many login attempts. Please try again later.",
    },
});
const sessionDurationMs = 60 * 60 * 1000;

const issueSession = async (user) => {
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + sessionDurationMs);
    await Session.create({ _id: sessionId, userId: user.id, expiresAt });
    const token = jwt.sign(
        { sub: user.id, wid: user.workspaceId.toString(), role: user.role, sid: sessionId },
        JWT_SECRET,
        { expiresIn: "1h" }
    );
    return token;
};

const publicUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    workspaceId: user.workspaceId,
});

router.post("/signup", validate(registerSchema), async (req, res, next) => {
    try {
        const { name, email, password, workspaceName } = req.body;
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                status: "error",
                code: "CONFLICT",
                message: "An account with this email already exists.",
            });
        }

        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        const userId = new mongoose.Types.ObjectId();
        const workspaceId = new mongoose.Types.ObjectId();
        const slug = `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${randomUUID().slice(0, 8)}`;
        const workspace = await Workspace.create({
            _id: workspaceId,
            name: workspaceName,
            slug,
            ownerId: userId,
        });
        const user = await User.create({
            _id: userId,
            name,
            email,
            passwordHash,
            role: "admin",
            workspaceId,
        });

        const token = await issueSession(user);
        return res.status(201).json({ user: publicUser(user), token });
    } catch (error) {
        return next(error);
    }
});

router.post("/login", loginLimiter, validate(loginSchema), async (req, res, next) => {
    try {
        const user = await User.findOne({ email: req.body.email }).select("+passwordHash");
        const genericError = {
            status: "error",
            code: "UNAUTHENTICATED",
            message: "Email or password is incorrect.",
        };

        if (!user || !user.isActive) {
            return res.status(401).json(genericError);
        }

        if (user.lockUntil && user.lockUntil > new Date()) {
            return res.status(423).json({
                status: "error",
                code: "ACCOUNT_LOCKED",
                message: "Account temporarily locked. Please try again later.",
            });
        }

        if (!(await bcrypt.compare(req.body.password, user.passwordHash))) {
            user.failedLoginCount += 1;
            if (user.failedLoginCount >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
                user.failedLoginCount = 0;
            }
            await user.save();
            return res.status(401).json(genericError);
        }

        user.failedLoginCount = 0;
        user.lockUntil = undefined;
        await user.save();
        const token = await issueSession(user);
        return res.json({ user: publicUser(user), token });
    } catch (error) {
        return next(error);
    }
});

router.post("/logout", authenticate, async (req, res, next) => {
    try {
        await Session.updateOne({ _id: req.user.sessionId }, { revokedAt: new Date() });
        return res.status(204).end();
    } catch (error) {
        return next(error);
    }
});

router.get("/me", authenticate, async (req, res) => {
    res.json({ user: req.user });
});

export default router;

// router.post("/signup",async(req,res)=>{
//     const{name,email,password} = req.body;
//     if (!name || !email || !password){
//         return res.status(400).json({message:"name,email,password are required"});

//     }
//     if(password.length<8){
//         return res.status(400).json({message:"Password must be at least 8 character"});
//     }

//     const passwordHash = await bcrypt.hash(password,10);
//     const user = await User.create({name,email,passwordHash});
//     res.status(201).json({
//         message: "account created",
//         user : user
//     });

// });

// export default router