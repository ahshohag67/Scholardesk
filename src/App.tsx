import { useEffect, useState } from 'react';
import { NoteSummarizerView } from './components/NoteSummarizerView';
import { QuizArenaView } from './components/QuizArenaView';
import { StudyLibraryView } from './components/StudyLibraryView';
import { TopBar } from './components/TopBar';
import { TopicTutorView } from './components/TopicTutorView';
import type {
  NoteSummary,
  OutputLanguage,
  QuizData,
  QuizDifficulty,
  SavedStudyItem,
  StudyDepth,
  SummaryFormat,
  TopicExplanation,
  WorkspaceMode,
} from './types/study';

const LIBRARY_STORAGE_KEY = 'scholardesk_study_library_v1';

function loadLibrary(): SavedStudyItem[] {
  try {
    const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedStudyItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('tutor');
  const [language, setLanguage] = useState<OutputLanguage>('english');

  // Topic Tutor state
  const [topicExplanation, setTopicExplanation] = useState<TopicExplanation | null>(null);
  const [topicQuery, setTopicQuery] = useState('');
  const [topicDepth, setTopicDepth] = useState<StudyDepth>('intermediate');
  const [tutorResetKey, setTutorResetKey] = useState(0);

  // Note Summarizer state
  const [noteSummary, setNoteSummary] = useState<NoteSummary | null>(null);
  const [summarizerResetKey, setSummarizerResetKey] = useState(0);

  // Quiz Arena state
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [quizPrefillSource, setQuizPrefillSource] = useState('');
  const [quizResetKey, setQuizResetKey] = useState(0);

  // Study Library state
  const [libraryItems, setLibraryItems] = useState<SavedStudyItem[]>(() => loadLibrary());

  useEffect(() => {
    try {
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(libraryItems));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [libraryItems]);

  function handleNewSession() {
    if (activeMode === 'tutor') {
      setTopicExplanation(null);
      setTopicQuery('');
      setTutorResetKey((k) => k + 1);
    } else if (activeMode === 'summarizer') {
      setNoteSummary(null);
      setSummarizerResetKey((k) => k + 1);
    } else if (activeMode === 'quiz') {
      setQuizData(null);
      setQuizPrefillSource('');
      setQuizResetKey((k) => k + 1);
    } else {
      setActiveMode('tutor');
      setTopicExplanation(null);
      setTopicQuery('');
      setTutorResetKey((k) => k + 1);
    }
  }

  function handleLaunchQuiz(sourceText: string) {
    setQuizData(null);
    setQuizPrefillSource(sourceText);
    setQuizResetKey((k) => k + 1);
    setActiveMode('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleExplainWeakConcept(concept: string) {
    setTopicQuery(concept);
    setTopicExplanation(null);
    setTutorResetKey((k) => k + 1);
    setActiveMode('tutor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function saveTopicToLibrary(
    data: TopicExplanation,
    depth: StudyDepth,
    lang: OutputLanguage
  ): boolean {
    const item: SavedStudyItem = {
      id: `topic-${Date.now()}`,
      type: 'topic',
      createdAt: new Date().toISOString(),
      language: lang,
      depth,
      data,
    };
    setLibraryItems((prev) => [item, ...prev].slice(0, 50));
    return true;
  }

  function saveSummaryToLibrary(
    data: NoteSummary,
    format: SummaryFormat,
    lang: OutputLanguage
  ): boolean {
    const item: SavedStudyItem = {
      id: `summary-${Date.now()}`,
      type: 'summary',
      createdAt: new Date().toISOString(),
      language: lang,
      format,
      data,
    };
    setLibraryItems((prev) => [item, ...prev].slice(0, 50));
    return true;
  }

  function saveQuizToLibrary(
    data: QuizData,
    difficulty: QuizDifficulty,
    lang: OutputLanguage,
    score?: { correct: number; total: number }
  ): boolean {
    const item: SavedStudyItem = {
      id: `quiz-${Date.now()}`,
      type: 'quiz',
      createdAt: new Date().toISOString(),
      language: lang,
      difficulty,
      score,
      data,
    };
    setLibraryItems((prev) => [item, ...prev].slice(0, 50));
    return true;
  }

  function handleOpenLibraryItem(item: SavedStudyItem) {
    setLanguage(item.language);
    if (item.type === 'topic') {
      setTopicExplanation(item.data);
      setTopicQuery(item.data.title);
      setTopicDepth(item.depth);
      setActiveMode('tutor');
    } else if (item.type === 'summary') {
      setNoteSummary(item.data);
      setActiveMode('summarizer');
    } else {
      setQuizData(item.data);
      setQuizPrefillSource(item.data.quizTitle);
      setActiveMode('quiz');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleDeleteLibraryItem(id: string) {
    setLibraryItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        onNewSession={handleNewSession}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
        {activeMode === 'tutor' && (
          <TopicTutorView
            key={tutorResetKey}
            language={language}
            onChangeLanguage={setLanguage}
            explanation={topicExplanation}
            activeTopicQuery={topicQuery}
            depth={topicDepth}
            onChangeDepth={setTopicDepth}
            onSetExplanation={(data, query) => {
              setTopicExplanation(data);
              setTopicQuery(query);
            }}
            onLaunchQuizFromTopic={handleLaunchQuiz}
            onSaveTopic={saveTopicToLibrary}
          />
        )}

        {activeMode === 'summarizer' && (
          <NoteSummarizerView
            key={summarizerResetKey}
            language={language}
            onChangeLanguage={setLanguage}
            summary={noteSummary}
            onSetSummary={setNoteSummary}
            onLaunchQuizFromNotes={handleLaunchQuiz}
            onSaveSummary={saveSummaryToLibrary}
          />
        )}

        {activeMode === 'quiz' && (
          <QuizArenaView
            key={quizResetKey}
            language={language}
            onChangeLanguage={setLanguage}
            quizData={quizData}
            prefillSource={quizPrefillSource}
            onSetQuizData={setQuizData}
            onExplainWeakConcept={handleExplainWeakConcept}
            onSaveQuiz={saveQuizToLibrary}
          />
        )}

        {activeMode === 'library' && (
          <StudyLibraryView
            items={libraryItems}
            onOpenItem={handleOpenLibraryItem}
            onDeleteItem={handleDeleteLibraryItem}
            onStartTutor={() => setActiveMode('tutor')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>ScholarDesk · Topic Tutor, Note Summarizer &amp; Adaptive Quiz Studio</span>
          <span>Saved study items persist locally in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
