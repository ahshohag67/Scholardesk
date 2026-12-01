import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { generateQuiz } from '../services/studyApi';
import type { OutputLanguage, QuizData, QuizDifficulty } from '../types/study';

interface QuizArenaViewProps {
  language: OutputLanguage;
  onChangeLanguage: (lang: OutputLanguage) => void;
  quizData: QuizData | null;
  prefillSource: string;
  onSetQuizData: (data: QuizData | null) => void;
  onExplainWeakConcept: (concept: string) => void;
  onSaveQuiz: (
    data: QuizData,
    difficulty: QuizDifficulty,
    language: OutputLanguage,
    score?: { correct: number; total: number }
  ) => boolean;
}

const COUNT_OPTIONS = [5, 8, 10];
const DIFFICULTY_OPTIONS: Array<{ id: QuizDifficulty; label: string }> = [
  { id: 'foundational', label: 'Foundational' },
  { id: 'standard', label: 'Standard' },
  { id: 'challenging', label: 'Challenging' },
];
const LANGUAGE_OPTIONS: Array<{ id: OutputLanguage; label: string }> = [
  { id: 'english', label: 'English' },
  { id: 'bengali', label: 'বাংলা' },
  { id: 'bilingual', label: 'Bilingual' },
];

export function QuizArenaView({
  language,
  onChangeLanguage,
  quizData,
  prefillSource,
  onSetQuizData,
  onExplainWeakConcept,
  onSaveQuiz,
}: QuizArenaViewProps) {
  const [sourceInput, setSourceInput] = useState(prefillSource);
  const [count, setCount] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('standard');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (prefillSource) {
      setSourceInput(prefillSource);
    }
  }, [prefillSource]);

  useEffect(() => {
    if (quizData) {
      setCurrentIndex(0);
      setAnswers({});
      setShowSummary(false);
      setSavedNotice(false);
    }
  }, [quizData]);

  async function handleGenerate() {
    const trimmed = sourceInput.trim();
    if (trimmed.length < 2) {
      setError('Enter a topic or paste study notes to build a quiz.');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const result = await generateQuiz({
        sourceText: trimmed,
        sourceType: trimmed.length > 250 ? 'notes' : 'topic',
        count,
        difficulty,
        language,
      });
      onSetQuizData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectOption(questionId: string, optionIdx: number) {
    if (answers[questionId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  }

  function handleRestart() {
    setAnswers({});
    setCurrentIndex(0);
    setShowSummary(false);
  }

  function handleSave(correct: number, total: number) {
    if (!quizData) return;
    if (onSaveQuiz(quizData, difficulty, language, { correct, total })) {
      setSavedNotice(true);
    }
  }

  const questions = quizData?.questions ?? [];
  const totalQuestions = questions.length;
  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const weakConcepts = Array.from(
    new Set(
      questions
        .filter((q) => answers[q.id] !== undefined && answers[q.id] !== q.correctIndex)
        .map((q) => q.conceptTag)
    )
  );
  const currentQuestion = questions[currentIndex];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Quiz Builder */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Quiz Arena
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Test active recall with instant explanations and targeted concept review.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="quiz-source" className="block text-sm font-medium text-slate-800 mb-1.5">
              Topic or Study Material
            </label>
            <textarea
              id="quiz-source"
              rows={5}
              value={sourceInput}
              onChange={(e) => setSourceInput(e.target.value)}
              placeholder="Enter any topic (e.g. Thermodynamics Laws) or paste study notes..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 resize-y"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              Question Count
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {COUNT_OPTIONS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCount(num)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                    count === num
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {num} Questions
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              Difficulty
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {DIFFICULTY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDifficulty(opt.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    difficulty === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              Quiz Language
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={handleGenerate}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-sm font-medium transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Quiz...</span>
              </>
            ) : (
              <>
                <span>Generate Quiz</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Right Interactive Quiz Stage */}
      <section className="lg:col-span-8 min-w-0">
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600 mx-auto" />
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Assembling practice questions
              </h2>
              <p className="text-sm text-slate-600">
                Crafting plausible distractors and step-by-step answer explanations...
              </p>
            </div>
          </div>
        ) : !quizData || totalQuestions === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-5">
            <div className="w-11 h-11 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-slate-500">Quiz Arena · Active Recall Assessment</p>
              <h2 className="font-display text-2xl font-semibold text-slate-900 text-balance">
                Check what stuck before exam day
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Enter any subject or paste your study notes on the left. Each question gives immediate feedback with an explanation, and missed topics can be sent straight back to the Topic Tutor.
              </p>
            </div>
          </div>
        ) : showSummary ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-1.5">
                <p className="text-xs text-slate-500">
                  {quizData.topicTag} · Quiz Complete
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
                  Score: <span className="tabular-nums">{correctCount} / {totalQuestions}</span>{' '}
                  <span className="text-slate-500 font-normal text-xl tabular-nums">
                    ({Math.round((correctCount / totalQuestions) * 100)}%)
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSave(correctCount, totalQuestions)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  {savedNotice ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 text-emerald-600" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4 text-slate-500" />
                      <span>Save Result</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retake Quiz</span>
                </button>
              </div>
            </div>

            {weakConcepts.length > 0 && (
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-5 space-y-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-amber-950">
                    Concepts to Reinforce
                  </h3>
                  <p className="text-xs text-amber-900">
                    Click any concept you missed to open a targeted breakdown in the Topic Tutor.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {weakConcepts.map((concept) => (
                    <button
                      key={concept}
                      type="button"
                      onClick={() => onExplainWeakConcept(concept)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:border-sky-400 text-xs font-medium text-slate-800 hover:text-sky-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>Explain: {concept}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Question Review</h3>
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {questions.map((q, idx) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div key={q.id} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm font-semibold text-slate-900">
                          <span className="font-mono text-xs text-slate-500 tabular-nums mr-2">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {q.question}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                            isCorrect ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Correct</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>Incorrect</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Correct Answer:{' '}
                        <span className="font-medium text-slate-900">
                          {q.options[q.correctIndex]}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">{q.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          currentQuestion && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              {/* Progress & Metadata */}
              <div className="space-y-3 pb-5 border-b border-slate-200">
                <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                  <span className="truncate">
                    {quizData.quizTitle} · {currentQuestion.conceptTag}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    Question {currentIndex + 1} / {totalQuestions}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-transform duration-200 origin-left"
                    style={{
                      transform: `scaleX(${(answeredCount / totalQuestions) || 0.04})`,
                    }}
                  />
                </div>
              </div>

              {/* Question Prompt */}
              <div className="space-y-4">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                  {currentQuestion.question}
                </h2>

                <div className="space-y-2.5">
                  {currentQuestion.options.map((option, optIdx) => {
                    const chosenIdx = answers[currentQuestion.id];
                    const isAnswered = chosenIdx !== undefined;
                    const isSelected = chosenIdx === optIdx;
                    const isRightOption = optIdx === currentQuestion.correctIndex;

                    let stateStyle =
                      'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/40 text-slate-800';
                    if (isAnswered) {
                      if (isRightOption) {
                        stateStyle = 'border-emerald-300 bg-emerald-50 text-emerald-950';
                      } else if (isSelected) {
                        stateStyle = 'border-red-300 bg-red-50 text-red-950';
                      } else {
                        stateStyle = 'border-slate-200 bg-slate-50/50 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(currentQuestion.id, optIdx)}
                        className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-colors flex items-center justify-between gap-4 min-h-[48px] ${
                          isAnswered ? 'cursor-default' : 'cursor-pointer'
                        } ${stateStyle}`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="font-mono text-xs font-medium text-slate-500 mt-0.5 shrink-0">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span className="leading-relaxed">{option}</span>
                        </div>

                        {isAnswered && isRightOption && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Correct</span>
                          </span>
                        )}
                        {isAnswered && isSelected && !isRightOption && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 shrink-0">
                            <XCircle className="w-4 h-4" />
                            <span>Your pick</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Instant Explanation Callout */}
              {answers[currentQuestion.id] !== undefined && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Explanation</p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>
              )}

              {/* Footer Navigation */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer min-h-[40px]"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="hidden sm:flex items-center gap-1.5">
                  {questions.map((q, idx) => {
                    const ans = answers[q.id];
                    const isCurrent = idx === currentIndex;
                    let indicator = 'bg-slate-100 text-slate-600 border-slate-200';
                    if (ans !== undefined) {
                      indicator =
                        ans === q.correctIndex
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-50 text-red-800 border-red-200';
                    }
                    if (isCurrent) {
                      indicator += ' ring-2 ring-sky-600 ring-offset-1';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`w-7 h-7 rounded-md border font-mono text-xs tabular-nums flex items-center justify-center cursor-pointer ${indicator}`}
                        aria-label={`Jump to question ${idx + 1}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {currentIndex < totalQuestions - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))}
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer min-h-[40px]"
                  >
                    <span>Next Question</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSummary(true)}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer min-h-[40px]"
                  >
                    <span>View Results</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
}
