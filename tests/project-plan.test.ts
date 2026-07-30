import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";

test("project plan validation module exists", () => {
  const modulePath = path.join(
    process.cwd(),
    "src",
    "lib",
    "workflows",
    "project-plan.ts",
  );
  assert.equal(existsSync(modulePath), true);
});

test("every task must reference an existing milestone", async () => {
  const projectPlanModule = await import("../src/lib/workflows/project-plan");
  const hasValidMilestoneAssignments = (
    projectPlanModule as unknown as {
      hasValidMilestoneAssignments?: (
        milestoneCount: number,
        milestoneIndexes: number[],
      ) => boolean;
    }
  ).hasValidMilestoneAssignments;

  assert.equal(typeof hasValidMilestoneAssignments, "function");
  if (!hasValidMilestoneAssignments) return;

  assert.equal(hasValidMilestoneAssignments(2, [0, 1, 0]), true);
  assert.equal(hasValidMilestoneAssignments(2, [0, 2]), false);
  assert.equal(hasValidMilestoneAssignments(2, [-1, 0]), false);
  assert.equal(hasValidMilestoneAssignments(0, []), false);
});
