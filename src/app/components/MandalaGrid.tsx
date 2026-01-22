import { MandalaGenerationResponse } from "@/lib/types";
import clsx from "clsx";

type MandalaGridProps = {
  data: MandalaGenerationResponse;
  selectedWords: Set<string>;
  onToggleWord: (word: string) => void;
};

type MandalaGridCell = {
  key: string;
  word: string;
  layer: 0 | 1 | 2;
  interactive: boolean;
  parent?: string;
};

const BLOCK_COORDS: Array<[number, number]> = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 0],
  [1, 1],
  [1, 2],
  [2, 0],
  [2, 1],
  [2, 2],
];

const FIRST_LAYER_ORDER: Array<[number, number]> = [
  [0, 1], // top
  [1, 2], // right
  [2, 1], // bottom
  [1, 0], // left
  [0, 0], // top-left
  [0, 2], // top-right
  [2, 2], // bottom-right
  [2, 0], // bottom-left
];

const SECOND_LAYER_BLOCKS: Array<[number, number]> = [
  [0, 1], // aligns with FIRST_LAYER_ORDER[0]
  [1, 2],
  [2, 1],
  [1, 0],
  [0, 0],
  [0, 2],
  [2, 2],
  [2, 0],
];

const SURROUNDING_OFFSETS: Array<[number, number]> = [
  [0, 1], // top
  [1, 2], // right
  [2, 1], // bottom
  [1, 0], // left
  [0, 0], // top-left
  [0, 2], // top-right
  [2, 2], // bottom-right
  [2, 0], // bottom-left
];

const buildGrid = (data: MandalaGenerationResponse): MandalaGridCell[][] => {
  const grid: MandalaGridCell[][] = Array.from({ length: 9 }, () =>
    Array<MandalaGridCell>(9)
  );

  const centerBlock = BLOCK_COORDS[4];
  const centerBlockRow = centerBlock[0] * 3;
  const centerBlockCol = centerBlock[1] * 3;

  // Fill every cell with empty placeholder
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      grid[row][col] = {
        key: `empty-${row}-${col}`,
        word: "",
        layer: 2,
        interactive: false,
      };
    }
  }

  // Place center word
  grid[centerBlockRow + 1][centerBlockCol + 1] = {
    key: `center-${data.center}`,
    word: data.center,
    layer: 0,
    interactive: true,
  };

  const trimmedFirstLayer = data.firstLayer.slice(0, 8);
  const secondLayerByCore = new Map(
    data.secondLayer.map((item) => [item.core, item.words.slice(0, 8)])
  );

  trimmedFirstLayer.forEach((word, index) => {
    const [offsetRow, offsetCol] = FIRST_LAYER_ORDER[index];
    const cellRow = centerBlockRow + offsetRow;
    const cellCol = centerBlockCol + offsetCol;

    grid[cellRow][cellCol] = {
      key: `first-${word}`,
      word,
      layer: 1,
      interactive: true,
    };

    const [blockRow, blockCol] = SECOND_LAYER_BLOCKS[index];
    const blockRowStart = blockRow * 3;
    const blockColStart = blockCol * 3;

    // Place the first layer word in the center of its dedicated block
    grid[blockRowStart + 1][blockColStart + 1] = {
      key: `first-core-${word}`,
      word,
      layer: 1,
      interactive: true,
    };

    // Fill second layer surrounding the core word
    const childWords = secondLayerByCore.get(word) ?? [];
    SURROUNDING_OFFSETS.forEach(([r, c], childIndex) => {
      const childWord = childWords[childIndex] ?? "";
      const targetRow = blockRowStart + r;
      const targetCol = blockColStart + c;
      grid[targetRow][targetCol] = {
        key: `second-${word}-${childIndex}`,
        word: childWord,
        layer: 2,
        interactive: childWord.trim().length > 0,
        parent: word,
      };
    });
  });

  return grid;
};

export const MandalaGrid = ({
  data,
  selectedWords,
  onToggleWord,
}: MandalaGridProps) => {
  const grid = buildGrid(data);

  return (
    <div className="grid grid-cols-9 overflow-auto border border-slate-300 bg-white shadow-inner dark:border-slate-700 dark:bg-slate-900">
      {grid.map((row, rowIndex) =>
        row.map((cell, colIndex) => {
          const isSelected = cell.word && selectedWords.has(cell.word);
          const isCenter = cell.layer === 0;
          const isEmpty = !cell.word;

          const cellClass = clsx(
            "flex h-20 min-w-[5rem] items-center justify-center border border-slate-200 p-1 text-center text-sm font-medium leading-snug transition-colors dark:border-slate-800",
            {
              "bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100":
                !isSelected && cell.layer === 2 && !isEmpty,
              "bg-slate-50 text-slate-900 dark:bg-slate-700 dark:text-white":
                !isSelected && cell.layer === 1,
              "bg-indigo-600 text-white shadow-inner":
                isSelected && !isCenter,
              "bg-emerald-600 text-white text-base font-semibold":
                isSelected && isCenter,
              "cursor-pointer hover:bg-indigo-100 hover:text-indigo-800 dark:hover:bg-indigo-900 dark:hover:text-indigo-100":
                cell.interactive && !isSelected,
              "text-slate-400 dark:text-slate-500": isEmpty,
            }
          );

          const handleClick = () => {
            if (cell.interactive && cell.word) {
              onToggleWord(cell.word);
            }
          };

          return (
            <div
              key={`${cell.key}-${rowIndex}-${colIndex}`}
              className={cellClass}
              onClick={handleClick}
            >
              <span className="px-1">{cell.word || "—"}</span>
            </div>
          );
        })
      )}
    </div>
  );
};
