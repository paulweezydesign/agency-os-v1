import { ObjectId } from "mongodb";
import { collections } from "@/lib/mongodb/collections";
import type { TaskStatus } from "@/lib/mongodb/types";
import { deriveMilestoneStatus } from "@/lib/tasks/status";
import {
  createTaskStatusHandler,
  type TaskStatusUpdateResult,
} from "@/lib/tasks/task-status-handler";

async function updateTaskStatus(
  id: string,
  status: TaskStatus,
): Promise<TaskStatusUpdateResult | null> {
  const c = await collections();
  const now = new Date();
  const task = await c.tasks.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: now } },
    { returnDocument: "after" },
  );

  if (!task) return null;

  const result: TaskStatusUpdateResult = {
    taskId: id,
    status: task.status,
  };

  if (!task.milestoneId) return result;

  const milestoneTasks = await c.tasks
    .find(
      { milestoneId: task.milestoneId },
      { projection: { status: 1 } },
    )
    .toArray();
  const milestoneStatus = deriveMilestoneStatus(
    milestoneTasks.map((milestoneTask) => milestoneTask.status),
  );

  await c.milestones.updateOne(
    { _id: task.milestoneId },
    { $set: { status: milestoneStatus, updatedAt: now } },
  );

  return {
    ...result,
    milestoneId: task.milestoneId.toString(),
    milestoneStatus,
  };
}

export const PATCH = createTaskStatusHandler(updateTaskStatus);
