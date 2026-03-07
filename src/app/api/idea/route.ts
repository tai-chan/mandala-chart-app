import { NextResponse } from "next/server";
import { getOpenAIClient } from "@/lib/openai";
import { randomUUID } from "crypto";
import {
  IdeaGenerationRequest,
  IdeaGenerationResponse,
  IdeaResult,
} from "@/lib/types";

const ideaSchema = {
  name: "idea_generation",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      suggestions: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            title: {
              type: "string",
            },
            description: {
              type: "string",
            },
          },
          required: ["title", "description"],
        },
      },
    },
    required: ["suggestions"],
  },
};

const formatHistory = (history: IdeaResult[] | undefined) => {
  if (!history || history.length === 0) {
    return "既出アイデア: なし";
  }

  const summaries = history
    .slice(0, 5)
    .map(
      (idea, index) =>
        `${index + 1}. ${idea.title.trim()} — ${idea.description
          .trim()
          .replace(/\s+/g, " ")}`
    )
    .join("\n");

  return `既出アイデア（重複や近い内容は避ける）:\n${summaries}`;
};

export async function POST(request: Request) {
  let payload: IdeaGenerationRequest;

  try {
    payload = (await request.json()) as IdeaGenerationRequest;
  } catch {
    return NextResponse.json(
      { message: "不正なリクエスト形式です。" },
      { status: 400 }
    );
  }

  const center = payload?.center?.trim();
  const selectedWords = Array.isArray(payload?.selectedWords)
    ? payload.selectedWords.map((word) => word.trim()).filter(Boolean)
    : [];

  if (!center) {
    return NextResponse.json(
      { message: "中心テーマが指定されていません。" },
      { status: 400 }
    );
  }

  if (selectedWords.length !== 2) {
    return NextResponse.json(
      { message: "アイデア生成には2つのキーワードを提供してください。" },
      { status: 400 }
    );
  }

  try {
    const client = getOpenAIClient();
    const response = await client.responses.create({
      model: "gpt-4o-mini",
      temperature: 0.8,
      max_output_tokens: 800,
      text: {
        format: {
          type: "json_schema",
          name: ideaSchema.name,
          schema: ideaSchema.schema,
          strict: true,
        },
      },
      input: [
        {
          role: "system",
          content:
            "あなたはプロダクト企画のブレインストーミングパートナーです。選ばれたキーワードの組み合わせから新規性と実現性のあるアイデアを3件提案します。すべて日本語で回答し、JSON形式を厳守してください。",
        },
        {
          role: "user",
          content: [
            `中心テーマ: ${center}`,
            `選択キーワード: ${selectedWords.join(" / ")}`,
            formatHistory(payload.history),
            "",
            "出力要件:",
            "- suggestions を3件生成する。",
            "- title: 30文字以内で端的にコンセプトを表す。",
            "- description: アイデアの狙い、ターゲット、実現方法などを2〜3文で具体的に述べる。",
            "- 既出アイデアと明確に差別化する。",
          ].join("\n"),
        },
      ],
    });

    const raw = response.output_text;
    if (!raw) {
      throw new Error("AIからの応答が取得できませんでした。");
    }

    let parsed: { suggestions?: Array<{ title: string; description: string }> };
    try {
      parsed = JSON.parse(raw) as {
        suggestions?: Array<{ title: string; description: string }>;
      };
    } catch (error) {
      console.error("Failed to parse idea response", error, raw);
      throw new Error("AIからの応答を解析できませんでした。");
    }

    const ideas =
      parsed.suggestions?.map<IdeaResult>((suggestion) => ({
        id: randomUUID(),
        title: suggestion.title.trim(),
        description: suggestion.description.trim(),
        createdAt: new Date().toISOString(),
      })) ?? [];

    if (ideas.length === 0) {
      throw new Error("AIからアイデアを取得できませんでした。");
    }

    const responseBody: IdeaGenerationResponse = {
      ideas,
    };

    return NextResponse.json(responseBody);
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error
        ? error.message
        : "アイデア生成に失敗しました。";
    return NextResponse.json({ message }, { status: 500 });
  }
}
