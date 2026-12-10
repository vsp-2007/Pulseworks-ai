import rateLimit from "express-rate-limit";

const aiRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 5,
    keyGenerator: (req) => {
        return String(req.user.userId);
    },
    handler: (req, res) => {
        res.status(429).json({ message: "Too many AI requests, please try again later." });
    },
});

export default aiRateLimiter;


