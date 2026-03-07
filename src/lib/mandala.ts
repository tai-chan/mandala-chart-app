const normalizeKey = (value: string) => value.trim().toLowerCase();

export const ensureUniqueWords = (
  words: string[],
  used: Set<string>
): string[] => {
  const result: string[] = [];

  words.forEach((word) => {
    const trimmed = word.trim();
    if (!trimmed) {
      return;
    }

    const key = normalizeKey(trimmed);
    if (used.has(key)) {
      return;
    }

    used.add(key);
    result.push(trimmed);
  });

  return result;
};

export const upsertUniqueWord = (
  word: string,
  used: Set<string>
): string | null => {
  const trimmed = word.trim();
  if (!trimmed) {
    return null;
  }

  const key = normalizeKey(trimmed);
  if (used.has(key)) {
    return null;
  }

  used.add(key);
  return trimmed;
};

export const normalizeWordsArray = (
  words: string[] | undefined,
  used: Set<string>,
  targetLength: number
): string[] => {
  const uniqueWords = ensureUniqueWords(words ?? [], used);
  const filled = [...uniqueWords];

  while (filled.length < targetLength) {
    filled.push("");
  }

  return filled.slice(0, targetLength);
};
