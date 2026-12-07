import { jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createQuizAttempt } from "@/lib/db/repository";
import { quizAttemptCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const chapterId = requireQuery(request, "chapterId");
    return getStore().read((db) => {
      const attempts = chapterId
        ? db.quizAttempts.filter((attempt) => attempt.chapterId === chapterId)
        : db.quizAttempts;
      return jsonOk([...attempts].sort((a, b) => b.takenAt.localeCompare(a.takenAt)));
    });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, quizAttemptCreateSchema);
    return getStore().mutate((db) => {
      const attempt = createQuizAttempt(db, input);
      const questions = db.quizQuestions.filter((question) => question.chapterId === attempt.chapterId);
      const review = questions
        .filter((question) => input.answers.some((answer) => answer.questionId === question.id))
        .map((question) => ({
          id: question.id,
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          selectedIndex:
            input.answers.find((answer) => answer.questionId === question.id)?.selectedIndex ?? -1,
        }));
      return jsonOk({ attempt, review }, 201);
    });
  });
}
