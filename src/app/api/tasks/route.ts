import { jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { dateKey } from "@/lib/dates";
import { getStore } from "@/lib/db/store";
import { createTask } from "@/lib/db/repository";
import { taskCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const status = requireQuery(request, "status");
    const subjectId = requireQuery(request, "subjectId");
    const overdueOnly = requireQuery(request, "overdue") === "1";
    const today = dateKey(new Date());
    return getStore().read((db) => {
      let tasks = db.tasks;
      if (status === "pending" || status === "completed") {
        tasks = tasks.filter((task) => task.status === status);
      }
      if (subjectId) tasks = tasks.filter((task) => task.subjectId === subjectId);
      if (overdueOnly) {
        tasks = tasks.filter((task) => task.status === "pending" && task.dueDate < today);
      }
      return jsonOk(
        [...tasks].sort(
          (a, b) =>
            Number(a.status === "completed") - Number(b.status === "completed") ||
            a.dueDate.localeCompare(b.dueDate) ||
            a.createdAt.localeCompare(b.createdAt),
        ),
      );
    });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, taskCreateSchema);
    return getStore().mutate((db) => jsonOk(createTask(db, input), 201));
  });
}
