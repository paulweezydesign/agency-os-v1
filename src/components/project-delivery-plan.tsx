import type { TaskStatus } from "@/lib/mongodb/types";
import { TaskStatusControl } from "@/components/task-status-control";

export type MilestoneViewModel = {
  id: string;
  title: string;
  description?: string;
  order: number;
  status: TaskStatus;
};

export type TaskViewModel = {
  id: string;
  milestoneId?: string;
  title: string;
  description?: string;
  ownerAgentId?: string;
  priority: "low" | "medium" | "high";
  status: TaskStatus;
  acceptanceCriteria: string[];
};

export type ProjectDeliveryPlanProps = {
  milestones: MilestoneViewModel[];
  tasks: TaskViewModel[];
};

function TaskRow({ task }: { task: TaskViewModel }) {
  return (
    <div className="delivery-task">
      <div className="delivery-task-copy">
        <strong>{task.title}</strong>
        {task.description ? <p>{task.description}</p> : null}
        <p className="muted-small">
          Owner: {task.ownerAgentId ?? "unassigned"} • Priority: {task.priority}
        </p>
        {task.acceptanceCriteria.length > 0 ? (
          <details>
            <summary>Acceptance criteria</summary>
            <ul>
              {task.acceptanceCriteria.map((criterion) => (
                <li key={criterion}>{criterion}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      <TaskStatusControl
        taskId={task.id}
        taskTitle={task.title}
        initialStatus={task.status}
      />
    </div>
  );
}

export function ProjectDeliveryPlan({
  milestones,
  tasks,
}: ProjectDeliveryPlanProps) {
  const orderedMilestones = [...milestones].sort((a, b) => a.order - b.order);
  const milestoneIds = new Set(orderedMilestones.map((milestone) => milestone.id));
  const unscheduledTasks = tasks.filter(
    (task) => !task.milestoneId || !milestoneIds.has(task.milestoneId),
  );

  return (
    <section className="delivery-plan" aria-labelledby="delivery-plan-heading">
      <div className="card-header">
        <div>
          <span className="eyebrow">Execution</span>
          <h2 id="delivery-plan-heading">Milestones and tasks</h2>
        </div>
        <span className="badge">
          {milestones.length} milestone{milestones.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="milestone-list">
        {orderedMilestones.map((milestone) => {
          const milestoneTasks = tasks.filter(
            (task) => task.milestoneId === milestone.id,
          );

          return (
            <article className="milestone-card" key={milestone.id}>
              <header className="card-header">
                <div>
                  <span className="milestone-index">
                    Milestone {milestone.order + 1}
                  </span>
                  <h3>{milestone.title}</h3>
                  {milestone.description ? <p>{milestone.description}</p> : null}
                </div>
                <span className={`status status-${milestone.status}`}>
                  {milestone.status}
                </span>
              </header>

              <div className="milestone-tasks">
                {milestoneTasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
                {milestoneTasks.length === 0 ? (
                  <p className="muted-small">No tasks assigned to this milestone.</p>
                ) : null}
              </div>
            </article>
          );
        })}

        {orderedMilestones.length === 0 ? (
          <div className="notice">No milestones have been generated yet.</div>
        ) : null}

        {unscheduledTasks.length > 0 ? (
          <article className="milestone-card">
            <header>
              <span className="milestone-index">Needs planning</span>
              <h3>Unscheduled tasks</h3>
            </header>
            <div className="milestone-tasks">
              {unscheduledTasks.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}
