import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { setupProfile } from "@/lib/db/repository";
import { setupSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, setupSchema);
    return getStore().mutate((db) => jsonOk(setupProfile(db, input), 201));
  });
}
