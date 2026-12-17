import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { getTopicQuizForLearner } from "@/server/services/quiz.service";

export const GET = route<undefined, undefined, { topicId: string }>(
  { auth: true },
  async ({ user, params }) => {
    const data = await getTopicQuizForLearner(user!.id, params.topicId);
    return NextResponse.json(data);
  }
);
