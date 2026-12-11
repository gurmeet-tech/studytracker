import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createQuickPrepTasks } from "@/lib/db/repository";
import { quickPrepCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, quickPrepCreateSchema);
    return getStore().mutate((db) => jsonOk(createQuickPrepTasks(db, input.tasks), 201));
  });
}
