import { cache } from "react";
import { createEmptyDatabase, getStore } from "./db/store";
import type { Database } from "./types";

/**
 * Read a defensive snapshot of the whole workspace for a server page.
 *
 * `cache` is request-scoped in React Server Components, so the layout and the
 * page can ask for the same snapshot without cloning and parsing the database
 * twice on every navigation.
 */
export const readWorkspace = cache(async (): Promise<Database> => {
  try {
    return await getStore().read((db) => db);
  } catch (error) {
    console.error("[server] Failed to read workspace, serving empty database:", error);
    return createEmptyDatabase();
  }
});
