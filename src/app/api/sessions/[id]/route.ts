import { jsonOk, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { deleteSession } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return route(async () => {
    const { id } = await params;
    return getStore().mutate((db) => {
      deleteSession(db, id);
      return jsonOk({ deleted: true });
    });
  });
}
