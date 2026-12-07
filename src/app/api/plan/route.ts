import { jsonOk, readJson, route } from "@/lib/api";
import { dateKey } from "@/lib/dates";
import { getStore } from "@/lib/db/store";
import { acceptPlan, getPlanSuggestions } from "@/lib/db/repository";
import { planAcceptSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  return route(async () => {
    const today = dateKey(new Date());
    return getStore().read((db) => jsonOk(getPlanSuggestions(db, today)));
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, planAcceptSchema);
    const today = dateKey(new Date());
    return getStore().mutate((db) => jsonOk(acceptPlan(db, input.dedupeKeys, today), 201));
  });
}
