export type WorkspaceMode = 'tutor' | 'summarizer' | 'quiz' | 'library';

export type OutputLanguage = 'english' | 'bengali' | 'bilingual';
export type StudyDepth = 'beginner' | 'intermediate' | 'exam';
export type SummaryFormat = 'bullets' | 'cornell' | 'flashcards';
export type SummaryLength = 'concise' | 'detailed';
export type QuizDifficulty = 'foundational' | 'standard' | 'challenging';

export interface ExplanationStage {
  stepNumber: string;
  heading: string;
  summary: string;
  keyTakeaway: string;
  formulaOrExample?: string;
}

export interface KeyTerm {
  term: string;
  definition: string;
}

export interface TopicExplanation {
  title: string;
  subjectTag: string;
  overview: string;
  analogy: {
    title: string;
    explanation: string;
  };
  stages: ExplanationStage[];
  keyTerms: KeyTerm[];
  commonMistake: string;
  suggestedQuestions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'tutor';
  content: string;
}

export interface NoteTakeaway {
  heading: string;
  cue: string;
  detail: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint: string;
}

export interface NoteSummary {
  title: string;
  subjectTag: string;
  executiveSummary: string;
  takeaways: NoteTakeaway[];
  definitions: KeyTerm[];
  flashcards: Flashcard[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
}

export interface QuizData {
  quizTitle: string;
  topicTag: string;
  questions: QuizQuestion[];
}

export type SavedStudyItem =
  | {
      id: string;
      type: 'topic';
      createdAt: string;
      language: OutputLanguage;
      depth: StudyDepth;
      data: TopicExplanation;
    }
  | {
      id: string;
      type: 'summary';
      createdAt: string;
      language: OutputLanguage;
      format: SummaryFormat;
      data: NoteSummary;
    }
  | {
      id: string;
      type: 'quiz';
      createdAt: string;
      language: OutputLanguage;
      difficulty: QuizDifficulty;
      score?: { correct: number; total: number };
      data: QuizData;
    };
