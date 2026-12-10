import { expect, test } from "@jest/globals";
import sum from "../src/demo/sum.js";

test("adds two numbers", () => {
    expect(sum(2, 3)).toBe(5);
});


