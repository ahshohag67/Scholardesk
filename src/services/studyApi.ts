import type {
  ChatMessage,
  NoteSummary,
  OutputLanguage,
  QuizData,
  QuizDifficulty,
  StudyDepth,
  SummaryFormat,
  SummaryLength,
  TopicExplanation,
} from '../types/study';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = typeof data?.error === 'string' ? data.error : 'Request failed. Please try again.';
    throw new Error(msg);
  }
  return data as T;
}

export function explainTopic(params: {
  topic: string;
  depth: StudyDepth;
  language: OutputLanguage;
}): Promise<TopicExplanation> {
  return postJson<TopicExplanation>('/api/tutor/explain', params);
}

export function askTutorFollowUp(params: {
  topic: string;
  contextSummary: string;
  history: ChatMessage[];
  question: string;
  language: OutputLanguage;
}): Promise<{ answer: string }> {
  return postJson<{ answer: string }>('/api/tutor/chat', params);
}

export function summarizeNotes(params: {
  notes: string;
  title?: string;
  format: SummaryFormat;
  length: SummaryLength;
  language: OutputLanguage;
}): Promise<NoteSummary> {
  return postJson<NoteSummary>('/api/notes/summarize', params);
}

export function generateQuiz(params: {
  sourceText: string;
  sourceType: 'topic' | 'notes';
  count: number;
  difficulty: QuizDifficulty;
  language: OutputLanguage;
}): Promise<QuizData> {
  return postJson<QuizData>('/api/quiz/generate', params);
}
