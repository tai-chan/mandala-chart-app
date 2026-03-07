"use client";

import { useMemo, useState } from "react";
import { MandalaGrid } from "./components/MandalaGrid";
import {
  IdeaGenerationResponse,
  IdeaResult,
  MandalaGenerationResponse,
} from "@/lib/types";

const MAX_SELECTION = 2;

export default function Home() {
  const [centerInput, setCenterInput] = useState("");
  const [mandala, setMandala] = useState<MandalaGenerationResponse | null>(
    null
  );
  const [selectedWords, setSelectedWords] = useState<Set<string>>(new Set());
  const [ideas, setIdeas] = useState<IdeaResult[]>([]);
  const [mandalaLoading, setMandalaLoading] = useState(false);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedList = useMemo(
    () => Array.from(selectedWords.values()),
    [selectedWords]
  );

  const handleGenerateMandala = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = centerInput.trim();
    if (!trimmed) {
      setErrorMessage("中心となるテーマを入力してください。");
      return;
    }

    setMandalaLoading(true);
    setIdeasLoading(false);
    setErrorMessage(null);
    setIdeas([]);
    setSelectedWords(new Set());

    try {
      const response = await fetch("/api/mandala", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ center: trimmed }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(
          error?.message ?? "マンダラチャートの生成に失敗しました。"
        );
      }

      const data = (await response.json()) as MandalaGenerationResponse;
      setMandala(data);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "予期せぬエラーが発生しました。時間をおいて再試行してください。"
      );
    } finally {
      setMandalaLoading(false);
    }
  };

  const toggleSelectedWord = (word: string) => {
    setSelectedWords((prev) => {
      const next = new Set(prev);
      if (next.has(word)) {
        next.delete(word);
        return next;
      }

      if (next.size >= MAX_SELECTION) {
        const first = next.values().next();
        if (!first.done) {
          next.delete(first.value);
        }
      }

      next.add(word);
      return next;
    });
  };

  const handleGenerateIdeas = async () => {
    if (!mandala) return;

    if (selectedWords.size !== MAX_SELECTION) {
      setErrorMessage("アイデア生成には2つのキーワードを選択してください。");
      return;
    }

    setIdeasLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/idea", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          center: mandala.center,
          selectedWords: selectedList,
          history: ideas.slice(0, 5),
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(
          error?.message ?? "アイデア生成に失敗しました。時間をおいて再試行してください。"
        );
      }

      const data = (await response.json()) as IdeaGenerationResponse;
      setIdeas((prev) => [...data.ideas, ...prev]);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "予期せぬエラーが発生しました。時間をおいて再試行してください。"
      );
    } finally {
      setIdeasLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-16 pt-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold sm:text-3xl">
            マンダラチャート アイデアジェネレーター
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            中央のテーマを入力してキーワードを生成し、気になる2語を選ぶと
            <code className="rounded bg-slate-200 px-1 py-0.5 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              gpt-4o-mini
            </code>
            がアイデアを提案します。
          </p>
        </header>

        <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
          <div className="flex flex-col gap-6">
            <form
              onSubmit={handleGenerateMandala}
              className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900"
            >
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                中央テーマ
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={centerInput}
                  onChange={(event) => setCenterInput(event.target.value)}
                  placeholder="例: 新しい学習サービス"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-base shadow-sm transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800"
                  disabled={mandalaLoading}
                  aria-label="マンダラの中心テーマ"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
                  disabled={mandalaLoading}
                >
                  {mandalaLoading ? "生成中..." : "マンダラを生成"}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                生成済みのキーワードをタップすると選択できます。最大2つまで選択可能です。
              </p>
            </form>

            {errorMessage && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-200">
                {errorMessage}
              </div>
            )}

            {mandala ? (
              <MandalaGrid
                data={mandala}
                selectedWords={selectedWords}
                onToggleWord={toggleSelectedWord}
              />
            ) : (
              <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
                マンダラチャートを生成するとここに表示されます。
              </div>
            )}
          </div>

          <aside className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900">
            <div>
              <h2 className="text-lg font-semibold">選択中のキーワード</h2>
              {selectedList.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {selectedList.map((word) => (
                    <li
                      key={word}
                      className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-200"
                    >
                      {word}
                      <button
                        type="button"
                        className="text-indigo-500 hover:text-indigo-700 dark:text-indigo-200 dark:hover:text-indigo-100"
                        onClick={() => toggleSelectedWord(word)}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  キーワードをタップして選択してください（最大2つ）。
                </p>
              )}
            </div>

            <button
              type="button"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
              disabled={
                !mandala || ideasLoading || selectedList.length !== MAX_SELECTION
              }
              onClick={handleGenerateIdeas}
            >
              {ideasLoading ? "アイデア生成中..." : "AIにアイデアを提案してもらう"}
            </button>

            <div className="flex-1">
              <h2 className="text-lg font-semibold">アイデア提案</h2>
              {ideas.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  生成したアイデアはここに表示されます。
                </p>
              ) : (
                <ul className="mt-2 flex flex-col gap-3">
                  {ideas.map((idea) => (
                    <li
                      key={idea.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/70"
                    >
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(idea.createdAt).toLocaleString()}
                      </p>
                      <h3 className="mt-1 text-base font-semibold">
                        {idea.title}
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-200">
                        {idea.description}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
