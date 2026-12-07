import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { deleteExam, updateExam } from "@/lib/db/repository";
import { examUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    const input = await readJson(request, examUpdateSchema);
    return getStore().mutate((db) => jsonOk(updateExam(db, id, input)));
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    return getStore().mutate((db) => {
      deleteExam(db, id);
      return jsonOk({ deleted: true });
    });
  });
}
