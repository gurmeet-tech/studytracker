import { redirect } from "next/navigation";
import { TasksWorkspace } from "@/components/tasks/TasksWorkspace";
import { dateKey } from "@/lib/dates";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  return (
    <main className="page">
      <div className="container">
        <TasksWorkspace
          tasks={db.tasks}
          subjects={db.subjects}
          chapters={db.chapters}
          today={dateKey(new Date())}
        />
      </div>
    </main>
  );
}
