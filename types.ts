
export interface Question {
  id: string;
  title: string;
  topic: string;
  tags: string[];
  difficulty: string;
  companies: string[];
  task: string;
  hint: string;
  solution: string;
  answer: string;
}

export interface QuizState {
  currentQuestionIndex: number;
  score: number;
  userAnswers: Record<string, string>;
  isFinished: boolean;
  isStarted: boolean;
}

export type ImageSize = '1K' | '2K' | '4K';
