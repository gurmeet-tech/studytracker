import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createSubject } from "@/lib/db/repository";
import { subjectCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  return route(async () =>
    getStore().read((db) =>
      jsonOk([...db.subjects].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))),
    ),
  );
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, subjectCreateSchema);
    return getStore().mutate((db) => jsonOk(createSubject(db, input), 201));
  });
}
