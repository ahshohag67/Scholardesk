import { useState } from 'react';
import { ArrowRight, BookOpen, Search, Trash2 } from 'lucide-react';
import type { SavedStudyItem } from '../types/study';

interface StudyLibraryViewProps {
  items: SavedStudyItem[];
  onOpenItem: (item: SavedStudyItem) => void;
  onDeleteItem: (id: string) => void;
  onStartTutor: () => void;
}

type LibraryFilter = 'all' | 'topic' | 'summary' | 'quiz';

const FILTER_OPTIONS: Array<{ id: LibraryFilter; label: string }> = [
  { id: 'all', label: 'All Items' },
  { id: 'topic', label: 'Lessons' },
  { id: 'summary', label: 'Notes' },
  { id: 'quiz', label: 'Quizzes' },
];

export function StudyLibraryView({
  items,
  onOpenItem,
  onDeleteItem,
  onStartTutor,
}: StudyLibraryViewProps) {
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = items.filter((item) => {
    if (filter !== 'all' && item.type !== filter) return false;
    if (!query.trim()) return true;
    const title =
      item.type === 'topic'
        ? item.data.title
        : item.type === 'summary'
          ? item.data.title
          : item.data.quizTitle;
    return title.toLowerCase().includes(query.trim().toLowerCase());
  });

  function formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Saved';
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Study Library
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Reopen saved lessons, Cornell summaries, flashcards, and quiz reviews stored in this browser.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved items..."
              className="pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 min-h-[40px] w-full sm:w-56"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center space-y-4">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {items.length === 0 ? 'Your study library is empty' : 'No matching items found'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {items.length === 0
                ? 'Save any lesson, note summary, or quiz result to revisit it later.'
                : 'Try adjusting your search query or switching category filters.'}
            </p>
          </div>
          {items.length === 0 && (
            <button
              type="button"
              onClick={onStartTutor}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
            >
              <span>Start a Topic Lesson</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {filtered.map((item) => {
            const title =
              item.type === 'topic'
                ? item.data.title
                : item.type === 'summary'
                  ? item.data.title
                  : item.data.quizTitle;

            const typeLabel =
              item.type === 'topic'
                ? 'Lesson'
                : item.type === 'summary'
                  ? 'Note Summary'
                  : 'Quiz';

            const subMeta =
              item.type === 'topic'
                ? `${item.data.subjectTag} · ${item.data.stages.length} stages`
                : item.type === 'summary'
                  ? `${item.data.subjectTag} · ${item.data.flashcards.length} flashcards`
                  : item.score
                    ? `${item.data.topicTag} · Score ${item.score.correct}/${item.score.total}`
                    : `${item.data.topicTag} · ${item.data.questions.length} questions`;

            return (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-sky-700">{typeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{subMeta}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 truncate">{title}</h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50 text-xs font-medium text-slate-800 hover:text-sky-800 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete ${title}`}
                    className="p-2 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-500 hover:text-red-700 transition-colors cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
