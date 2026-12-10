import { expect, test } from "@jest/globals";
import Workspace from "../../src/models/Workspace.js";
import Task from "../../src/models/Tasks.js";

test("workspace task references resolve to the registered workspace model", () => {
    const workspaceRef = Task.schema.path("workspace").options.ref;

    expect(() => Task.db.model(workspaceRef)).not.toThrow();
    expect(workspaceRef).toBe(Workspace.modelName);
});
