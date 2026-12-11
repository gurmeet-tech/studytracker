import { redirect } from "next/navigation";
import { PlanBoard } from "@/components/plan/PlanBoard";
import { dateKey } from "@/lib/dates";
import { getPlanSuggestions } from "@/lib/db/repository";
import { buildDailySchedule, totalPlannedMinutes } from "@/lib/plan";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function PlanPage() {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  const today = dateKey(new Date());
  const suggestions = getPlanSuggestions(db, today);
  const schedule = buildDailySchedule(db.profile.dailyTargets, db.subjects);
  const addedKeys = db.tasks
    .filter((task) => task.status === "pending")
    .map((task) => task.dedupeKey);

  return (
    <main className="page">
      <div className="container">
        <PlanBoard
          suggestions={suggestions}
          schedule={schedule}
          subjects={db.subjects}
          chapters={db.chapters}
          targets={db.profile.dailyTargets}
          today={today}
          level={db.profile.level}
          addedKeys={addedKeys}
          plannedMinutes={totalPlannedMinutes(suggestions)}
          targetExamDate={db.profile.targetExamDate}
        />
      </div>
    </main>
  );
}
