import { jsonOk, readJson, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { updateProfile } from "@/lib/db/repository";
import { profileUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  return route(async () =>
    getStore().read((db) => jsonOk(db.profile)),
  );
}

export async function PATCH(request: Request) {
  return route(async () => {
    const input = await readJson(request, profileUpdateSchema);
    return getStore().mutate((db) => jsonOk(updateProfile(db, input)));
  });
}
