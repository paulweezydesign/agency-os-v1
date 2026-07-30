import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import * as taskRoute from "../src/app/api/tasks/[id]/route";

test("task status mutation route exists", () => {
  const routePath = path.join(
    process.cwd(),
    "src",
    "app",
    "api",
    "tasks",
    "[id]",
    "route.ts",
  );

  assert.equal(existsSync(routePath), true);
});

test("task status mutation rejects an invalid task id", async () => {
  type CreateHandler = (
    updateTask: (id: string, status: string) => Promise<unknown>,
  ) => (
    request: Request,
    context: { params: Promise<{ id: string }> },
  ) => Promise<Response>;

  const createHandler = (
    taskRoute as unknown as { createTaskStatusHandler?: CreateHandler }
  ).createTaskStatusHandler;
  assert.equal(typeof createHandler, "function");
  if (!createHandler) return;

  let updateCalled = false;
  const handler = createHandler(async () => {
    updateCalled = true;
    return null;
  });
  const response = await handler(
    new Request("http://localhost/api/tasks/not-an-id", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "done" }),
    }),
    { params: Promise.resolve({ id: "not-an-id" }) },
  );

  assert.equal(response.status, 400);
  assert.equal(updateCalled, false);
  assert.deepEqual(await response.json(), { error: "Invalid task id." });
});

test("task status mutation rejects unsupported statuses", async () => {
  const createHandler = (
    taskRoute as unknown as {
      createTaskStatusHandler: (
        updateTask: (id: string, status: string) => Promise<unknown>,
      ) => (
        request: Request,
        context: { params: Promise<{ id: string }> },
      ) => Promise<Response>;
    }
  ).createTaskStatusHandler;

  let updateCalled = false;
  const handler = createHandler(async () => {
    updateCalled = true;
    return null;
  });
  const response = await handler(
    new Request("http://localhost/api/tasks/507f1f77bcf86cd799439011", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "deleted" }),
    }),
    { params: Promise.resolve({ id: "507f1f77bcf86cd799439011" }) },
  );

  assert.equal(response.status, 400);
  assert.equal(updateCalled, false);
  assert.deepEqual(await response.json(), { error: "Invalid task status." });
});

test("task status mutation returns the updated task and milestone status", async () => {
  const handler = taskRoute.createTaskStatusHandler(async (id, status) => ({
    taskId: id,
    status,
    milestoneId: "507f1f77bcf86cd799439012",
    milestoneStatus: "in_progress",
  }));
  const response = await handler(
    new Request("http://localhost/api/tasks/507f1f77bcf86cd799439011", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "in_progress" }),
    }),
    { params: Promise.resolve({ id: "507f1f77bcf86cd799439011" }) },
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    taskId: "507f1f77bcf86cd799439011",
    status: "in_progress",
    milestoneId: "507f1f77bcf86cd799439012",
    milestoneStatus: "in_progress",
  });
});
