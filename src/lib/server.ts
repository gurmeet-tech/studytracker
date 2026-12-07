import { createEmptyDatabase, getStore } from "./db/store";
import type { Database } from "./types";

/** Read a defensive snapshot of the whole workspace for a server page. */
export async function readWorkspace(): Promise<Database> {
  try {
    return await getStore().read((db) => db);
  } catch (error) {
    console.error("[server] Failed to read workspace, serving empty database:", error);
    return createEmptyDatabase();
  }
}
