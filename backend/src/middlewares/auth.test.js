import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET ||= "jest-test-secret";
const { default: requireAuth } = await import("./auth.js");

describe('Testing Authentication requirement middleware', () => {
  let req;
  let res;
  let next;

  beforeAll(() => {
    req = {
      headers: {},
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    next = jest.fn();
  });

  test('Auth header is missing', () => {
    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Login Required' });
    expect(next).not.toHaveBeenCalled();
  });

  test('Auth token structure is invalid', () => {
    req = { headers: { authorization: 'tokenGoesHere' } };

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Login Required' });
    expect(next).not.toHaveBeenCalled();
  });

  test('Auth token is valid', () => {
    const token = jwt.sign({ userId: 'user-1' }, process.env.JWT_SECRET);
    req = { headers: { authorization: `Bearer ${token}` } };

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({ userId: 'user-1', iat: expect.any(Number) });
  });


});






// process.env.JWT_SECRET ||= "jest-test-secret";
// const jwtSecret = process.env.JWT_SECRET;
// const { default: requireAuth } = await import("../src/middlewares/auth.js");

// const createResponse = () => ({
//     statusCode: null,
//     body: null,
//     status(code) {
//         this.statusCode = code;
//         return this;
//     },
//     json(body) {
//         this.body = body;
//         return this;
//     },
// });

// // describe() is used for grouping the tests .

// test("requireAuth accepts a valid Bearer token", () => {
//     const req = {
//         headers: {
//             authorization: `Bearer ${jwt.sign({ userId: "user-1" }, jwtSecret)}`,
//         },
//     };
//     const res = createResponse();
//     let calledNext = false;

//     requireAuth(req, res, () => {
//         calledNext = true;
//     });

//     expect(calledNext).toBe(true);
//     expect(req.user.userId).toBe("user-1");
//     expect(res.statusCode).toBeNull();
// });

// test("requireAuth rejects a missing Bearer token", () => {
//     const missingResponse = createResponse();
//     let calledNext = false;
//     requireAuth({ headers: {} }, missingResponse, () => {
//         calledNext = true;
//     });

//     expect(calledNext).toBe(false);
//     expect(missingResponse.statusCode).toBe(401);
//     expect(missingResponse.body.message).toBe("Login Required");
// });

// test("requireAuth rejects an expired Bearer token", () => {
//     const expiredToken = jwt.sign({ userId: "user-1" }, jwtSecret, { expiresIn: -1 });
//     const expiredResponse = createResponse();
//     let calledNext = false;
//     requireAuth({ headers: { authorization: `Bearer ${expiredToken}` } }, expiredResponse, () => {
//         calledNext = true;
//     });

//     expect(calledNext).toBe(false);
//     expect(expiredResponse.statusCode).toBe(401);
//     expect(expiredResponse.body.message).toBe("Invalid or expired token");
// });
