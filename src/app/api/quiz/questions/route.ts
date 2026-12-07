import { jsonOk, readJson, requireQuery, route } from "@/lib/api";
import { getStore } from "@/lib/db/store";
import { createQuizQuestion } from "@/lib/db/repository";
import { quizQuestionCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return route(async () => {
    const chapterId = requireQuery(request, "chapterId");
    const publicOnly = requireQuery(request, "public") === "1";
    return getStore().read((db) => {
      const questions = chapterId
        ? db.quizQuestions.filter((question) => question.chapterId === chapterId)
        : db.quizQuestions;
      const safe = publicOnly
        ? questions.map(({ correctIndex: _correctIndex, explanation: _explanation, ...rest }) => rest)
        : questions;
      return jsonOk([...safe].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    });
  });
}

export async function POST(request: Request) {
  return route(async () => {
    const input = await readJson(request, quizQuestionCreateSchema);
    return getStore().mutate((db) => jsonOk(createQuizQuestion(db, input), 201));
  });
}
