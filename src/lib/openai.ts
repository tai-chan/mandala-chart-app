import OpenAI from "openai";

let singleton: OpenAI | null = null;

export const getOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OpenAI APIキーが設定されていません。環境変数 OPENAI_API_KEY を設定してください。"
    );
  }

  if (!singleton) {
    singleton = new OpenAI({ apiKey });
  }

  return singleton;
};
