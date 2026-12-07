import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { deleteSubject, updateSubject } from "@/lib/db/repository";
import { subjectUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    const input = await readJson(request, subjectUpdateSchema);
    return getStore().mutate((db) => jsonOk(updateSubject(db, id, input)));
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    return getStore().mutate((db) => jsonOk(deleteSubject(db, id)));
  });
}
