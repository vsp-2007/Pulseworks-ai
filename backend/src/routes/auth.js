import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import requireAuth from "../middlewares/auth.js";

const router = Router();
const jwtSecret = process.env.JWT_SECRET || "some-random-long-string";

const publicUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
});

const issueToken = (user) => jwt.sign(
    {
        userId: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
    },
    jwtSecret,
    { expiresIn: "1h" }
);

router.post("/signup", async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Name, Email and Password are required" });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(409).json({ message: "An account with this email already exists" });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
        });

        return res.status(201).json({
            message: "Account Created",
            user: publicUser(user),
            token: issueToken(user),
        });
    } catch (error) {
        return next(error);
    }
});

router.post("/login", async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Email and Password are required" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        return res.json({
            message: "Login successful",
            user: publicUser(user),
            token: issueToken(user),
        });
    } catch (error) {
        return next(error);
    }
});

router.get("/me", requireAuth, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }
        return res.json({ user: publicUser(user) });
    } catch (error) {
        return next(error);
    }
});

router.post("/logout", requireAuth, (req, res) => {
    return res.status(204).end();
});

export default router;

// router.post("/signup",async(req,res)=>{
//     const{name,email,password} = req.body;
//     if (!name || !email || !password){
//         return res.status(400).json({message:"name,email,password are required"});
//
//     }
//     if(password.length<8){
//         return res.status(400).json({message:"Password must be at least 8 character"});
//     }
//
//     const passwordHash = await bcrypt.hash(password,10);
//     const user = await User.create({name,email,passwordHash});
//     res.status(201).json({
//         message: "account created",
//         user : user
//     });
//
// });
//
// export default router
