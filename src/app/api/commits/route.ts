import { jsonError, jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { dateKey } from "@/lib/dates";
import { getStore } from "@/lib/db/store";
import { createCommit } from "@/lib/db/repository";
import { commitCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const key = requireQuery(request, "dateKey");
    return getStore().read((db) => {
      const commits = key ? db.commits.filter((commit) => commit.dateKey === key) : db.commits;
      return jsonOk([...commits].sort((a, b) => b.committedAt.localeCompare(a.committedAt)));
    });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, commitCreateSchema);
    if (input.dateKey > dateKey(new Date())) {
      return jsonError("Cannot lock a future day.", 422, "FUTURE_DATE");
    }
    return getStore().mutate((db) => jsonOk(createCommit(db, input.dateKey), 201));
  });
}
