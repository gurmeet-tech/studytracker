import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { deleteNote, updateNote } from "@/lib/db/repository";
import { noteUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    const input = await readJson(request, noteUpdateSchema);
    return getStore().mutate((db) => jsonOk(updateNote(db, id, input)));
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    return getStore().mutate((db) => {
      deleteNote(db, id);
      return jsonOk({ deleted: true });
    });
  });
}
