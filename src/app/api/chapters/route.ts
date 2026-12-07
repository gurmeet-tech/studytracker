import { jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createChapter } from "@/lib/db/repository";
import { chapterCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const subjectId = requireQuery(request, "subjectId");
    return getStore().read((db) =>
      jsonOk(
        db.chapters
          .filter((chapter) => (subjectId ? chapter.subjectId === subjectId : true))
          .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
      ),
    );
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, chapterCreateSchema);
    return getStore().mutate((db) => jsonOk(createChapter(db, input), 201));
  });
}
