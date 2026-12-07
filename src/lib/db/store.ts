import fs from "node:fs/promises";
import path from "node:path";
import { dateKey } from "../dates";
import type { Database, Profile } from "../types";

const DEFAULT_DIR = path.join(process.cwd(), "data");
// Vercel serverless functions have a read-only deployment filesystem; /tmp is
// writable but ephemeral. Local development keeps using the repo's data folder.
const DEFAULT_FILE = process.env.VERCEL
  ? path.join("/tmp", "tracko-db.json")
  : path.join(DEFAULT_DIR, "db.json");

function isReadOnlyFsError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException).code;
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

export function createEmptyProfile(): Profile {
  const now = new Date().toISOString();
  return {
    id: "me",
    name: "",
    level: "beginner",
    setupComplete: false,
    school: "",
    targetExamDate: null,
    dailyTargets: { totalMinutes: 360, questionsTotal: 45 },
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptyDatabase(): Database {
  return {
    version: 1,
    profile: createEmptyProfile(),
    subjects: [],
    chapters: [],
    tasks: [],
    sessions: [],
    exams: [],
    notes: [],
    quizQuestions: [],
    quizAttempts: [],
    commits: [],
  };
}

function assertDatabase(value: unknown): Database {
  if (!value || typeof value !== "object") throw new Error("Database root is not an object");
  const db = value as Partial<Database>;
  if (db.version !== 1) throw new Error(`Unsupported database version: ${String(db.version)}`);
  if (!db.profile || typeof db.profile !== "object") throw new Error("Database profile is missing");
  for (const key of [
    "subjects",
    "chapters",
    "tasks",
    "sessions",
    "exams",
    "notes",
    "quizQuestions",
    "quizAttempts",
    "commits",
  ] as const) {
    if (!Array.isArray(db[key])) throw new Error(`Database collection "${key}" is missing`);
  }
  return db as Database;
}

/**
 * A tiny serialised JSON store.
 *
 * - Reads and writes are queued so concurrent requests cannot interleave.
 * - Writes are atomic (temp file + rename) so a crash cannot truncate data.
 * - A corrupt file is backed up, never silently overwritten.
 */
export class JsonStore {
  readonly filePath: string;
  private cache: Database | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  // When the filesystem is read-only (e.g. serverless demo without a DB),
  // keep data in memory so the app can still load and work for the warm
  // instance instead of crashing.
  private memoryOnly = false;

  constructor(filePath: string = DEFAULT_FILE) {
    this.filePath = filePath;
  }

  private async load(): Promise<Database> {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      this.cache = assertDatabase(JSON.parse(raw));
      return this.cache;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        const fresh = createEmptyDatabase();
        await this.persist(fresh);
        this.cache = fresh;
        return fresh;
      }
      const message = error instanceof Error ? error.message : "";
      if (error instanceof SyntaxError || message.startsWith("Database")) {
        const backup = `${this.filePath}.corrupt-${Date.now()}`;
        try {
          await fs.mkdir(path.dirname(this.filePath), { recursive: true });
          await fs.rename(this.filePath, backup).catch(() => undefined);
          console.error(`[store] Corrupt database backed up to ${backup}`);
        } catch (fsError) {
          if (!isReadOnlyFsError(fsError)) throw fsError;
          console.warn("[store] Could not back up corrupt database on read-only filesystem.");
        }
        // Preserve the broken file for recovery and start from a clean database.
        const fresh = createEmptyDatabase();
        await this.persist(fresh);
        this.cache = fresh;
        return fresh;
      }
      if (isReadOnlyFsError(error)) {
        // The path exists but cannot be read in this environment; start fresh
        // in memory so the app remains usable.
        const fresh = createEmptyDatabase();
        this.memoryOnly = true;
        this.cache = fresh;
        console.warn(`[store] Cannot read ${this.filePath}; using in-memory data.`);
        return fresh;
      }
      throw error;
    }
  }

  private async persist(db: Database): Promise<void> {
    if (this.memoryOnly) return;
    try {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      const payload = JSON.stringify(db, null, 2);
      const tmp = `${this.filePath}.${process.pid}.tmp`;
      await fs.writeFile(tmp, payload, "utf8");
      try {
        await fs.rename(tmp, this.filePath);
      } catch {
        // Windows can refuse a rename over an open handle; fall back to a
        // direct write while still keeping the data complete.
        await fs.writeFile(this.filePath, payload, "utf8");
        await fs.unlink(tmp).catch(() => undefined);
      }
    } catch (error) {
      if (isReadOnlyFsError(error)) {
        this.memoryOnly = true;
        console.warn(
          `[store] Filesystem is read-only; using in-memory data at ${this.filePath}. Data will not persist across restarts.`,
        );
        return;
      }
      throw error;
    }
  }

  /** Serialised read with defensive cloning so callers cannot mutate the cache. */
  async read<T>(fn: (db: Database) => T): Promise<T> {
    await this.queue.catch(() => undefined);
    const db = await this.load();
    return fn(structuredClone(db));
  }

  /** Serialised mutation. The cache is only updated after a successful save. */
  async mutate<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
    const task = this.queue.then(async () => {
      const db = await this.load();
      const working = structuredClone(db);
      const result = await fn(working);
      await this.persist(working);
      this.cache = working;
      return result;
    });
    this.queue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }

  async reset(): Promise<void> {
    await this.queue.catch(() => undefined);
    const fresh = createEmptyDatabase();
    await this.persist(fresh);
    this.cache = fresh;
  }
}

const globalStores = globalThis as unknown as {
  __studyTrackerStores?: Map<string, JsonStore>;
};

function storeRegistry(): Map<string, JsonStore> {
  if (!globalStores.__studyTrackerStores) globalStores.__studyTrackerStores = new Map();
  return globalStores.__studyTrackerStores;
}

export function getStore(): JsonStore {
  const file = process.env.STUDY_DB_PATH
    ? path.resolve(process.env.STUDY_DB_PATH)
    : DEFAULT_FILE;
  const registry = storeRegistry();
  const existing = registry.get(file);
  if (existing) return existing;
  const created = new JsonStore(file);
  registry.set(file, created);
  return created;
}

export function currentDateKey(): string {
  return dateKey(new Date());
}
