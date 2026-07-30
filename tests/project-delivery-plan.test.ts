import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("project delivery plan component exists", () => {
  const componentPath = path.join(
    process.cwd(),
    "src",
    "components",
    "project-delivery-plan.tsx",
  );
  assert.equal(existsSync(componentPath), true);
});

test("project delivery plan renders ordered milestones with editable tasks", async () => {
  const deliveryPlanModule = await import("../src/components/project-delivery-plan");
  const ProjectDeliveryPlan = (
    deliveryPlanModule as unknown as {
      ProjectDeliveryPlan?: (props: {
        milestones: Array<{
          id: string;
          title: string;
          description?: string;
          order: number;
          status: string;
        }>;
        tasks: Array<{
          id: string;
          milestoneId?: string;
          title: string;
          description?: string;
          ownerAgentId?: string;
          priority: string;
          status: string;
          acceptanceCriteria: string[];
        }>;
      }) => ReturnType<typeof createElement>;
    }
  ).ProjectDeliveryPlan;

  assert.equal(typeof ProjectDeliveryPlan, "function");
  if (!ProjectDeliveryPlan) return;

  const html = renderToStaticMarkup(
    createElement(ProjectDeliveryPlan, {
      milestones: [
        {
          id: "launch",
          title: "Launch",
          order: 1,
          status: "todo",
        },
        {
          id: "foundation",
          title: "Foundation",
          order: 0,
          status: "in_progress",
        },
      ],
      tasks: [
        {
          id: "task-1",
          milestoneId: "foundation",
          title: "Confirm requirements",
          ownerAgentId: "strategist-agent",
          priority: "high",
          status: "in_progress",
          acceptanceCriteria: ["Requirements are approved"],
        },
      ],
    }),
  );

  assert.ok(html.indexOf("Foundation") < html.indexOf("Launch"));
  assert.match(html, /Confirm requirements/);
  assert.match(html, /<select/);
  assert.match(html, /Requirements are approved/);
});
