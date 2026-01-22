import { NextResponse } from "next/server";
import {
  MandalaGenerationRequest,
  MandalaGenerationResponse,
} from "@/lib/types";
import { normalizeWordsArray } from "@/lib/mandala";
import { getOpenAIClient } from "@/lib/openai";

const mandalaSchema = {
  name: "mandala_generation",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      firstLayer: {
        type: "array",
        minItems: 8,
        maxItems: 8,
        items: {
          type: "string",
        },
      },
      secondLayer: {
        type: "array",
        minItems: 8,
        maxItems: 8,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            core: {
              type: "string",
            },
            words: {
              type: "array",
              minItems: 8,
              maxItems: 8,
              items: {
                type: "string",
              },
            },
          },
          required: ["core", "words"],
        },
      },
    },
    required: ["firstLayer", "secondLayer"],
  },
};

export async function POST(request: Request) {
  let payload: MandalaGenerationRequest;

  try {
    payload = (await request.json()) as MandalaGenerationRequest;
  } catch {
    return NextResponse.json(
      { message: "不正なリクエスト形式です。" },
      { status: 400 }
    );
  }

  const center = payload?.center?.trim();
  if (!center) {
    return NextResponse.json(
      { message: "中心テーマを指定してください。" },
      { status: 400 }
    );
  }

  try {
    const client = getOpenAIClient();
    const response = await client.responses.create({
      model: "gpt-4o-mini",
      temperature: 0.7,
      max_output_tokens: 1000,
      text: {
        format: {
          type: "json_schema",
          name: mandalaSchema.name,
          schema: mandalaSchema.schema,
          strict: true,
        },
      },
      input: [
        {
          role: "system",
          content:
            "あなたはブレインストーミングのファシリテーターです。中心テーマからマンダラチャート用のキーワードを生成し、重複や類義語を避けて多角的な視点を提示してください。出力はすべて日本語で行い、指示されたJSON形式を厳守します。",
        },
        {
          role: "user",
          content: [
            `中心テーマ: ${center}`,
            "",
            "要件:",
            "- firstLayer: 中心テーマから直接連想される8つの主要キーワードを列挙する。方向性や観点が偏らないようにする。",
            "- secondLayer: 各主要キーワードからさらに派生する8つの具体的なサブキーワードを列挙する。重複を避け、固有名詞や手段、対象、差別化要素などバリエーション豊富にする。",
            "- 各配列は重複なし・空文字なし。",
          ].join("\n"),
        },
      ],
    });

    const raw = response.output_text;
    if (!raw) {
      throw new Error("AIからの応答が取得できませんでした。");
    }

    let parsed: MandalaGenerationResponse;
    try {
      parsed = JSON.parse(raw) as MandalaGenerationResponse;
    } catch (error) {
      console.error("Failed to parse mandala response", error, raw);
      throw new Error("AIからの応答を解析できませんでした。");
    }

    const usedWords = new Set<string>([center.trim().toLowerCase()]);

    const sanitizedFirstLayer = normalizeWordsArray(
      parsed.firstLayer ?? [],
      usedWords,
      8
    );

    const secondLayerMap = new Map<string, string[]>();
    for (const item of parsed.secondLayer ?? []) {
      if (
        !item ||
        typeof item.core !== "string" ||
        !Array.isArray(item.words)
      ) {
        continue;
      }
      const key = item.core.trim().toLowerCase();
      if (!key) {
        continue;
      }
      secondLayerMap.set(key, item.words);
    }

    const sanitizedSecondLayer = sanitizedFirstLayer.map((core) => {
      if (!core) {
        return {
          core,
          words: Array(8).fill(""),
        };
      }

      const words = secondLayerMap.get(core.trim().toLowerCase()) ?? [];
      return {
        core,
        words: normalizeWordsArray(words, usedWords, 8),
      };
    });

    const responseBody: MandalaGenerationResponse = {
      center,
      firstLayer: sanitizedFirstLayer,
      secondLayer: sanitizedSecondLayer,
    };

    return NextResponse.json(responseBody);
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Error
        ? error.message
        : "マンダラチャートの生成に失敗しました。";
    return NextResponse.json({ message }, { status: 500 });
  }
}
