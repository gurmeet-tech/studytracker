import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createExam } from "@/lib/db/repository";
import { examCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  return route(async () =>
    getStore().read((db) => jsonOk([...db.exams].sort((a, b) => a.date.localeCompare(b.date)))),
  );
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, examCreateSchema);
    return getStore().mutate((db) => jsonOk(createExam(db, input), 201));
  });
}
