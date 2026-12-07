import { redirect } from "next/navigation";
import { QuizWorkspace } from "@/components/quiz/QuizWorkspace";
import { dateKey } from "@/lib/dates";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; chapter?: string }>;
}) {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");
  const params = await searchParams;
  const initialSubjectId =
    params.subject && db.subjects.some((subject) => subject.id === params.subject)
      ? params.subject
      : undefined;
  const initialChapterId =
    params.chapter && db.chapters.some((chapter) => chapter.id === params.chapter)
      ? params.chapter
      : undefined;

  return (
    <main className="page">
      <div className="container">
        <QuizWorkspace
          subjects={db.subjects}
          chapters={db.chapters}
          questions={db.quizQuestions}
          attempts={db.quizAttempts}
          today={dateKey(new Date())}
          initialSubjectId={initialSubjectId}
          initialChapterId={initialChapterId}
        />
      </div>
    </main>
  );
}
