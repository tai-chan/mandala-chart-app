export type MandalaGenerationRequest = {
  center: string;
};

export type MandalaGenerationResponse = {
  center: string;
  firstLayer: string[]; // expected length 8
  secondLayer: Array<{
    core: string;
    words: string[]; // expected length 8
  }>;
};

export type IdeaGenerationRequest = {
  center: string;
  selectedWords: string[];
  history?: IdeaResult[];
};

export type IdeaResult = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
};

export type IdeaGenerationResponse = {
  ideas: IdeaResult[];
};
