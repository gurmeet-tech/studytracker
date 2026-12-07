import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { deleteTask, updateTask } from "@/lib/db/repository";
import { taskUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    const input = await readJson(request, taskUpdateSchema);
    return getStore().mutate((db) => jsonOk(updateTask(db, id, input)));
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    return getStore().mutate((db) => jsonOk(deleteTask(db, id)));
  });
}
