import { z } from "zod";

const optionalTrimmedString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().optional(),
);

const optionalEmail = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().email().optional(),
);

const leadToProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  company: optionalTrimmedString,
  email: optionalEmail,
  source: optionalTrimmedString,
  problem: z.string().trim().min(1, "Problem is required."),
  budget: optionalTrimmedString,
  timeline: optionalTrimmedString,
});

const leadToProjectOutputSchema = z.object({
  leadId: z.string(),
  briefId: z.string(),
  projectId: z.string(),
  milestoneIds: z.array(z.string()),
  taskIds: z.array(z.string()),
});

type LeadIntake = z.infer<typeof leadToProjectSchema>;
type LeadToProjectOutput = z.infer<typeof leadToProjectOutputSchema>;

type WorkflowOutcome =
  | { status: "success"; result: LeadToProjectOutput }
  | { status: string; error?: unknown };

type RunLeadToProject = (
  input: LeadIntake,
) => Promise<{ runId: string; outcome: WorkflowOutcome }>;

export function createLeadToProjectHandler(runWorkflow: RunLeadToProject) {
  return async function leadToProjectPost(request: Request) {
    let input: unknown;
    try {
      input = await request.json();
    } catch {
      return Response.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const parsed = leadToProjectSchema.safeParse(input);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid lead intake." },
        { status: 400 },
      );
    }

    let execution: Awaited<ReturnType<RunLeadToProject>>;
    try {
      execution = await runWorkflow(parsed.data);
    } catch {
      return Response.json(
        { error: "Unable to complete the lead-to-project workflow." },
        { status: 502 },
      );
    }

    const { runId, outcome } = execution;
    if (outcome.status !== "success") {
      return Response.json(
        { error: "Lead-to-project workflow failed.", runId },
        { status: 502 },
      );
    }

    const output = leadToProjectOutputSchema.parse(outcome.result);
    return Response.json(
      {
        workflow: "lead-to-project",
        runId,
        ...output,
      },
      { status: 201 },
    );
  };
}

const runLeadToProject: RunLeadToProject = async (input) => {
  const { mastra } = await import("@/mastra");
  const workflow = mastra.getWorkflow("leadToProjectWorkflow");
  const run = await workflow.createRun();
  const outcome = await run.start({ inputData: input });

  return { runId: run.runId, outcome };
};

export const POST = createLeadToProjectHandler(runLeadToProject);
