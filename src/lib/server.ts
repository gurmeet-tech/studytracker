import { getStore } from "./db/store";
import type { Database } from "./types";

/** Read a defensive snapshot of the whole workspace for a server page. */
export async function readWorkspace(): Promise<Database> {
  return getStore().read((db) => db);
}
