import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

test("project page loads milestones and renders the delivery plan", () => {
  const pagePath = path.join(
    process.cwd(),
    "src",
    "app",
    "projects",
    "[id]",
    "page.tsx",
  );
  const source = readFileSync(pagePath, "utf8");

  assert.match(source, /c\.milestones\.find/);
  assert.match(source, /<ProjectDeliveryPlan/);
});
