import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { JsonStore } from "@/lib/db/store";
import type { Note } from "@/lib/types";

const tempDirs: string[] = [];

async function tempFile(name = "db.json"): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "study-tracker-test-"));
  tempDirs.push(dir);
  return path.join(dir, name);
}

function note(id: string): Note {
  const now = new Date().toISOString();
  return {
    id,
    title: `Note ${id}`,
    content: "",
    subjectId: null,
    chapterId: null,
    tags: [],
    createdAt: now,
    updatedAt: now,
  };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe("JsonStore", () => {
  it("creates a fresh database file on first load", async () => {
    const file = await tempFile();
    const store = new JsonStore(file);
    const profile = await store.read((db) => db.profile);
    expect(profile.setupComplete).toBe(false);
    expect(profile.dailyTargets).toEqual({ totalMinutes: 360, questionsTotal: 45 });
    const raw = await fs.readFile(file, "utf8");
    expect(JSON.parse(raw).version).toBe(1);
  });

  it("persists mutations and reloads them in a new store instance", async () => {
    const file = await tempFile();
    const store = new JsonStore(file);
    await store.mutate((db) => {
      db.notes.push(note("a"));
    });
    const reloaded = new JsonStore(file);
    expect(await reloaded.read((db) => db.notes.map((item) => item.id))).toEqual(["a"]);
  });

  it("serialises concurrent mutations without losing writes", async () => {
    const file = await tempFile();
    const store = new JsonStore(file);
    await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        store.mutate((db) => {
          db.notes.push(note(`n${index}`));
        }),
      ),
    );
    const ids = await store.read((db) => db.notes.map((item) => item.id));
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(8);
  });

  it("returns defensive clones so reads cannot mutate the cache", async () => {
    const store = new JsonStore(await tempFile());
    const mutated = await store.read((db) => {
      db.profile.name = "hacked";
      return db.profile.name;
    });
    expect(mutated).toBe("hacked");
    expect(await store.read((db) => db.profile.name)).toBe("");
  });

  it("does not commit a mutation that throws", async () => {
    const file = await tempFile();
    const store = new JsonStore(file);
    await store.mutate((db) => {
      db.notes.push(note("kept"));
    });
    await expect(
      store.mutate((db) => {
        db.notes.push(note("dropped"));
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(await store.read((db) => db.notes.map((item) => item.id))).toEqual(["kept"]);
    expect(JSON.parse(await fs.readFile(file, "utf8")).notes).toHaveLength(1);
  });

  it("backs up a corrupt database and starts clean", async () => {
    const file = await tempFile();
    await fs.writeFile(file, "{ this is not json", "utf8");
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const store = new JsonStore(file);
    const notes = await store.read((db) => db.notes);
    expect(notes).toEqual([]);
    const entries = await fs.readdir(path.dirname(file));
    expect(entries.some((entry) => entry.includes(".corrupt-"))).toBe(true);
    expect(JSON.parse(await fs.readFile(file, "utf8")).version).toBe(1);
    spy.mockRestore();
  });

  it("reset writes a clean database and clears the cache", async () => {
    const store = new JsonStore(await tempFile());
    await store.mutate((db) => {
      db.notes.push(note("old"));
    });
    await store.reset();
    expect(await store.read((db) => db.notes)).toEqual([]);
  });
});
