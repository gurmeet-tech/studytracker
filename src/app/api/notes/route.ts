import { jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createNote } from "@/lib/db/repository";
import { noteCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const subjectId = requireQuery(request, "subjectId");
    return getStore().read((db) => {
      const notes = subjectId
        ? db.notes.filter((note) => note.subjectId === subjectId)
        : db.notes;
      return jsonOk([...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, noteCreateSchema);
    return getStore().mutate((db) => jsonOk(createNote(db, input), 201));
  });
}
