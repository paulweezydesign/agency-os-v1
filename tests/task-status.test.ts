import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";

test("shared task status module exists", () => {
  const modulePath = path.join(process.cwd(), "src", "lib", "tasks", "status.ts");
  assert.equal(existsSync(modulePath), true);
});

test("shared task status module exposes every supported status", async () => {
  const statusModule = await import("../src/lib/tasks/status");
  const statuses = (
    statusModule as unknown as { TASK_STATUSES?: readonly string[] }
  ).TASK_STATUSES;

  assert.deepEqual(statuses, ["todo", "in_progress", "blocked", "review", "done"]);
});

test("milestone status reflects the most important child task state", async () => {
  const statusModule = await import("../src/lib/tasks/status");
  const deriveMilestoneStatus = (
    statusModule as unknown as {
      deriveMilestoneStatus?: (statuses: string[]) => string;
    }
  ).deriveMilestoneStatus;

  assert.equal(typeof deriveMilestoneStatus, "function");
  if (!deriveMilestoneStatus) return;

  assert.equal(deriveMilestoneStatus([]), "todo");
  assert.equal(deriveMilestoneStatus(["todo", "todo"]), "todo");
  assert.equal(deriveMilestoneStatus(["todo", "done"]), "in_progress");
  assert.equal(deriveMilestoneStatus(["todo", "in_progress"]), "in_progress");
  assert.equal(deriveMilestoneStatus(["review", "done"]), "review");
  assert.equal(deriveMilestoneStatus(["blocked", "review"]), "blocked");
  assert.equal(deriveMilestoneStatus(["done", "done"]), "done");
});
