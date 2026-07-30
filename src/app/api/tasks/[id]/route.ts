import { ObjectId } from "mongodb";
import { z } from "zod";

type UpdateTaskStatus = (id: string, status: string) => Promise<unknown>;

export function createTaskStatusHandler(updateTask: UpdateTaskStatus) {
  return async function taskStatusPatch(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
  ) {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return Response.json({ error: "Invalid task id." }, { status: 400 });
    }

    let input: unknown;
    try {
      input = await request.json();
    } catch {
      return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    const parsed = z
      .object({ status: z.enum(["todo", "in_progress", "blocked", "review", "done"]) })
      .safeParse(input);
    if (!parsed.success) {
      return Response.json({ error: "Invalid task status." }, { status: 400 });
    }

    const result = await updateTask(id, parsed.data.status);
    return Response.json(result);
  };
}
