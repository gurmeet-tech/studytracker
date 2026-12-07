import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { deleteChapter, updateChapter } from "@/lib/db/repository";
import { chapterUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    const input = await readJson(request, chapterUpdateSchema);
    return getStore().mutate((db) => jsonOk(updateChapter(db, id, input)));
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    return getStore().mutate((db) => jsonOk(deleteChapter(db, id)));
  });
}
