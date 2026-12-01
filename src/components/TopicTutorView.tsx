import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  Send,
  AlertTriangle,
} from 'lucide-react';
import { askTutorFollowUp, explainTopic } from '../services/studyApi';
import type {
  ChatMessage,
  OutputLanguage,
  StudyDepth,
  TopicExplanation,
} from '../types/study';
import { RichText } from './RichText';

interface TopicTutorViewProps {
  language: OutputLanguage;
  onChangeLanguage: (lang: OutputLanguage) => void;
  explanation: TopicExplanation | null;
  activeTopicQuery: string;
  depth: StudyDepth;
  onChangeDepth: (depth: StudyDepth) => void;
  onSetExplanation: (data: TopicExplanation | null, query: string) => void;
  onLaunchQuizFromTopic: (topicText: string) => void;
  onSaveTopic: (data: TopicExplanation, depth: StudyDepth, language: OutputLanguage) => boolean;
}

const STARTER_TOPICS = [
  'Photosynthesis & Light Reactions',
  'Newton’s Laws of Motion',
  'How Recursion Works in Programming',
  'Supply, Demand & Market Equilibrium',
  'সালোকসংশ্লেষণ (Photosynthesis)',
  'DNA Replication Step-by-Step',
];

const DEPTH_OPTIONS: Array<{ id: StudyDepth; label: string }> = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'exam', label: 'Exam Prep' },
];

const LANGUAGE_OPTIONS: Array<{ id: OutputLanguage; label: string }> = [
  { id: 'english', label: 'English' },
  { id: 'bengali', label: 'বাংলা' },
  { id: 'bilingual', label: 'Bilingual' },
];

export function TopicTutorView({
  language,
  onChangeLanguage,
  explanation,
  activeTopicQuery,
  depth,
  onChangeDepth,
  onSetExplanation,
  onLaunchQuizFromTopic,
  onSaveTopic,
}: TopicTutorViewProps) {
  const [topicInput, setTopicInput] = useState(activeTopicQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  async function handleExplain(customTopic?: string) {
    const query = (customTopic ?? topicInput).trim();
    if (query.length < 2) {
      setError('Enter any concept, chapter, or question (at least 2 characters).');
      return;
    }

    setTopicInput(query);
    setError(null);
    setChatError(null);
    setSavedNotice(false);
    setIsLoading(true);

    try {
      const result = await explainTopic({
        topic: query,
        depth,
        language,
      });
      onSetExplanation(result, query);
      setActiveStageIdx(0);
      setChatHistory([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not explain this topic.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFollowUp(questionText?: string) {
    if (!explanation) return;
    const question = (questionText ?? followUpInput).trim();
    if (question.length < 2 || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: question,
    };

    const nextHistory = [...chatHistory, userMsg];
    setChatHistory(nextHistory);
    setFollowUpInput('');
    setChatError(null);
    setIsChatLoading(true);

    try {
      const contextSummary = `${explanation.title}: ${explanation.overview} Stages: ${explanation.stages
        .map((s) => `${s.heading} — ${s.keyTakeaway}`)
        .join('; ')}`;
      const { answer } = await askTutorFollowUp({
        topic: explanation.title,
        contextSummary,
        history: nextHistory,
        question,
        language,
      });

      setChatHistory((prev) => [
        ...prev,
        {
          id: `${Date.now()}-t`,
          role: 'tutor',
          content: answer,
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach tutor right now.');
    } finally {
      setIsChatLoading(false);
    }
  }

  function handleSave() {
    if (!explanation) return;
    const ok = onSaveTopic(explanation, depth, language);
    if (ok) {
      setSavedNotice(true);
    }
  }

  const currentStage = explanation?.stages?.[activeStageIdx];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Control & Concept Input Deck */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 text-balance">
            Topic Tutor
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Break down any concept into progressive learning steps, analogies, and follow-up Q&amp;A.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleExplain();
          }}
          className="space-y-5"
        >
          <div>
            <label htmlFor="topic-input" className="block text-sm font-medium text-slate-800 mb-2">
              What do you want to learn?
            </label>
            <textarea
              id="topic-input"
              rows={3}
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="e.g., How does cellular respiration produce ATP? Or ask in বাংলা..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 resize-none"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-2">
              Explanation Depth
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeDepth(opt.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    depth === opt.id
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
            <span className="block text-sm font-medium text-slate-800 mb-2">
              Study Language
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
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-sm font-medium transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Building Lesson...</span>
              </>
            ) : (
              <>
                <span>Explain Concept</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-5 border-t border-slate-200">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Try a sample topic
          </p>
          <div className="space-y-1.5">
            {STARTER_TOPICS.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={isLoading}
                onClick={() => handleExplain(sample)}
                className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-sky-700 transition-colors flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate">{sample}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Interactive Study Stage */}
      <section className="lg:col-span-8 min-w-0">
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600 mx-auto" />
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Structuring your lesson
              </h2>
              <p className="text-sm text-slate-600">
                Organizing intuition, step-by-step stages, analogies, and key vocabulary...
              </p>
            </div>
          </div>
        ) : !explanation ? (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="aspect-[16/9] w-full bg-slate-100 relative overflow-hidden">
              {!imageFailed ? (
                <img
                  src="/src/assets/images/scholar_study_diagram_1796106702297.jpg"
                  alt="Editorial scientific study notebooks showing optical prism diagrams, orbital curves, and drafting tools"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 to-sky-50 text-slate-600">
                  <BookOpen className="w-10 h-10 text-sky-600 mb-3" />
                  <p className="font-display text-lg font-semibold text-slate-800">
                    Interactive Concept Workspace
                  </p>
                </div>
              )}
            </div>
            <div className="p-8 space-y-6">
              <div>
                <p className="text-xs text-slate-500">
                  Interactive Study Stage · Guided Concept Breakdown
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-slate-900 text-balance">
                  Understand complex ideas one clear stage at a time
                </h2>
                <p className="mt-2 text-base text-slate-600 leading-relaxed max-w-2xl">
                  Enter a topic on the left—or click any sample subject—to generate a structured lesson with everyday analogies, step-by-step stages, key definitions, and live follow-up tutoring.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
                <div>
                  <p className="font-mono text-xs text-sky-700 font-medium">01. Progressive Stages</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Step through core mechanisms sequentially without overwhelming textbook walls.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-sky-700 font-medium">02. Bilingual Ready</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Study comfortably in English, বাংলা (Bengali), or side-by-side bilingual mode.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-sky-700 font-medium">03. Instant Practice</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Convert any explained topic into an adaptive multiple-choice quiz in one click.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8">
            {/* Header & Unboxed Metadata */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{explanation.subjectTag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{depth} depth</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{explanation.stages.length} learning stages</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 text-balance">
                  {explanation.title}
                </h2>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSave}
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
                      <span>Save Lesson</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchQuizFromTopic(
                      `${explanation.title}\n\n${explanation.overview}\n\nKey concepts:\n${explanation.stages
                        .map((s) => `${s.heading}: ${s.summary} (${s.keyTakeaway})`)
                        .join('\n')}`
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  <span>Quiz Me on This</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Core Intuition + Real-World Analogy */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">Core Intuition</h3>
                <p className="text-[15px] text-slate-700 leading-relaxed">
                  {explanation.overview}
                </p>
              </div>
              <div className="md:col-span-5 rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                <p className="text-xs font-medium text-sky-700">
                  Real-World Analogy · {explanation.analogy.title}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {explanation.analogy.explanation}
                </p>
              </div>
            </div>

            {/* Interactive Progressive Stage Navigator */}
            {explanation.stages.length > 0 && currentStage && (
              <div className="pt-6 border-t border-slate-200 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Guided Concept Breakdown
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select a stage to inspect the mechanism and key takeaway
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={activeStageIdx === 0}
                      onClick={() => setActiveStageIdx((i) => Math.max(0, i - 1))}
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                      aria-label="Previous learning stage"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-xs text-slate-600 tabular-nums px-1">
                      {activeStageIdx + 1} / {explanation.stages.length}
                    </span>
                    <button
                      type="button"
                      disabled={activeStageIdx === explanation.stages.length - 1}
                      onClick={() =>
                        setActiveStageIdx((i) => Math.min(explanation.stages.length - 1, i + 1))
                      }
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                      aria-label="Next learning stage"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Stage Step Selector Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {explanation.stages.map((stage, idx) => {
                    const active = idx === activeStageIdx;
                    return (
                      <button
                        key={stage.stepNumber + idx}
                        type="button"
                        onClick={() => setActiveStageIdx(idx)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                          active
                            ? 'bg-sky-50 border-sky-200 text-sky-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-mono tabular-nums mr-1.5">{stage.stepNumber}.</span>
                        <span>{stage.heading}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Stage Content */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 space-y-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <h4 className="font-display text-xl font-semibold text-slate-900">
                      {currentStage.stepNumber}. {currentStage.heading}
                    </h4>
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {currentStage.summary}
                  </p>
                  {currentStage.formulaOrExample && (
                    <div className="rounded-lg bg-white border border-slate-200 px-4 py-3 font-mono text-xs sm:text-sm text-slate-800 overflow-x-auto">
                      {currentStage.formulaOrExample}
                    </div>
                  )}
                  <div className="pt-3 border-t border-slate-200/80 flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <p className="text-sm text-slate-800">
                      <span className="font-semibold">Key Takeaway: </span>
                      {currentStage.keyTakeaway}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Key Terms & Common Pitfall */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-7 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Essential Vocabulary</h3>
                <dl className="divide-y divide-slate-200/80 border-t border-slate-200/80">
                  {explanation.keyTerms.map((item) => (
                    <div key={item.term} className="py-3 space-y-0.5">
                      <dt className="text-sm font-semibold text-slate-900">{item.term}</dt>
                      <dd className="text-sm text-slate-600 leading-relaxed">{item.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="md:col-span-5">
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-2">
                  <div className="flex items-center gap-2 text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <h3 className="text-sm font-semibold">Common Pitfall to Watch</h3>
                  </div>
                  <p className="text-sm text-amber-950/90 leading-relaxed">
                    {explanation.commonMistake}
                  </p>
                </div>
              </div>
            </div>

            {/* Follow-up Tutor Q&A */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Ask a Follow-Up Question
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Clarify any step, ask for another example, or test your intuition
                </p>
              </div>

              {explanation.suggestedQuestions?.length > 0 && chatHistory.length === 0 && (
                <div className="flex flex-wrap gap-2">
                  {explanation.suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleFollowUp(q)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-800 text-xs text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-left">{q}</span>
                    </button>
                  ))}
                </div>
              )}

              {chatHistory.length > 0 && (
                <div className="space-y-4 py-2">
                  {chatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-4 ${
                        msg.role === 'user'
                          ? 'bg-sky-50 border border-sky-100 ml-6 sm:ml-12'
                          : 'bg-slate-50 border border-slate-200 mr-2 sm:mr-8'
                      }`}
                    >
                      <p className="text-xs font-medium text-slate-500 mb-1.5">
                        {msg.role === 'user' ? 'You' : 'Tutor'}
                      </p>
                      {msg.role === 'user' ? (
                        <p className="text-sm text-slate-900">{msg.content}</p>
                      ) : (
                        <RichText text={msg.content} />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {chatError && (
                <p role="alert" className="text-xs text-red-700">
                  {chatError}
                </p>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleFollowUp();
                }}
                className="flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                  placeholder="Ask a doubt about this lesson..."
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 min-h-[42px]"
                />
                <button
                  type="submit"
                  disabled={isChatLoading || followUpInput.trim().length < 2}
                  className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
                >
                  {isChatLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Ask</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
