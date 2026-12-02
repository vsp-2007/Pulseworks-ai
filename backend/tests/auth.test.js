import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import requireAuth from "../src/middlewares/auth.js";

const jwtSecret = process.env.JWT_SECRET || "some-random-long-string";

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
});

test("requireAuth accepts a valid Bearer token", () => {
    const req = {
        headers: {
            authorization: `Bearer ${jwt.sign({ userId: "user-1" }, jwtSecret)}`,
        },
    };
    const res = createResponse();
    let calledNext = false;

    requireAuth(req, res, () => {
        calledNext = true;
    });

    assert.equal(calledNext, true);
    assert.equal(req.user.userId, "user-1");
    assert.equal(res.statusCode, null);
});

test("requireAuth rejects missing and expired Bearer tokens", () => {
    const missingResponse = createResponse();
    requireAuth({ headers: {} }, missingResponse, () => {
        assert.fail("next should not be called for a missing token");
    });

    const expiredToken = jwt.sign({ userId: "user-1" }, jwtSecret, { expiresIn: -1 });
    const expiredResponse = createResponse();
    requireAuth({ headers: { authorization: `Bearer ${expiredToken}` } }, expiredResponse, () => {
        assert.fail("next should not be called for an expired token");
    });

    assert.equal(missingResponse.statusCode, 401);
    assert.equal(expiredResponse.statusCode, 401);
    assert.equal(missingResponse.body.message, "Login Required");
    assert.equal(expiredResponse.body.message, "Invalid or expired token");
});
