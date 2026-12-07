import { jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createSession } from "@/lib/db/repository";
import { sessionCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const subjectId = requireQuery(request, "subjectId");
    const dateKeyValue = requireQuery(request, "dateKey");
    return getStore().read((db) => {
      let sessions = db.sessions;
      if (subjectId) sessions = sessions.filter((session) => session.subjectId === subjectId);
      if (dateKeyValue) sessions = sessions.filter((session) => session.dateKey === dateKeyValue);
      return jsonOk([...sessions].sort((a, b) => b.endedAt.localeCompare(a.endedAt)));
    });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, sessionCreateSchema);
    return getStore().mutate((db) => jsonOk(createSession(db, input), 201));
  });
}
