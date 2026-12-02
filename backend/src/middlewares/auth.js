import jwt from "jsonwebtoken";

const jwtSecret = process.env.JWT_SECRET || "some-random-long-string";

const requireAuth = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Login Required" });
    }

    const token = header.split(" ")[1];
    try {
        req.user = jwt.verify(token, jwtSecret);
        return next();
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};

export default requireAuth;

// import jwt from "jsonwebtoken";
// const requireAuth = (req, res, next) => {
//   const header = req.headers.authorization; // "Bearer <token>"
//   if (!header || !header.startsWith("Bearer ")) {
//     return res.status(401).json({ message: "Login required" });
//   }
//   const token = header.split(" ")[1];
//   try {
//     req.user = jwt.verify(token, 'some-random-long-string'); // { userId, role, iat, exp }
//     next();
//   } catch (err) {
//     res.status(401).json({ message: "Invalid or expired token" });
//   }
// };
// export default requireAuth;
