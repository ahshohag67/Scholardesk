import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  FileText,
  Loader2,
  RotateCw,
  Upload,
} from 'lucide-react';
import { summarizeNotes } from '../services/studyApi';
import type {
  NoteSummary,
  OutputLanguage,
  SummaryFormat,
  SummaryLength,
} from '../types/study';

interface NoteSummarizerViewProps {
  language: OutputLanguage;
  onChangeLanguage: (lang: OutputLanguage) => void;
  summary: NoteSummary | null;
  onSetSummary: (data: NoteSummary | null) => void;
  onLaunchQuizFromNotes: (notesText: string) => void;
  onSaveSummary: (
    data: NoteSummary,
    format: SummaryFormat,
    language: OutputLanguage
  ) => boolean;
}

const SAMPLE_NOTES = `Lecture 4: Cell Membrane Transport & Osmosis
Cells maintain homeostasis by regulating what enters and leaves through the phospholipid bilayer. Small nonpolar molecules like O2 and CO2 cross freely via simple diffusion down their concentration gradient without ATP. Polar molecules and ions require channel or carrier proteins in facilitated diffusion, which is still passive transport.

Osmosis is the diffusion of water across a selectively permeable membrane from a region of lower solute concentration (hypotonic) to higher solute concentration (hypertonic). In an isotonic solution, water moves equally in both directions and cell volume stays stable. Animal cells placed in pure water swell and may lyse, whereas plant cells develop turgor pressure against their cell wall.

Active transport moves solutes against their concentration gradient (from low to high concentration) and requires energy, usually from ATP hydrolysis. A classic example is the sodium-potassium pump (Na+/K+ ATPase), which exports 3 Na+ ions and imports 2 K+ ions per ATP molecule, maintaining the electrochemical gradient needed for nerve impulses.`;

const FORMAT_OPTIONS: Array<{ id: SummaryFormat; label: string }> = [
  { id: 'bullets', label: 'Key Takeaways' },
  { id: 'cornell', label: 'Cornell Notes' },
  { id: 'flashcards', label: 'Flashcards' },
];

const LENGTH_OPTIONS: Array<{ id: SummaryLength; label: string }> = [
  { id: 'concise', label: 'Concise' },
  { id: 'detailed', label: 'Detailed' },
];

const LANGUAGE_OPTIONS: Array<{ id: OutputLanguage; label: string }> = [
  { id: 'english', label: 'English' },
  { id: 'bengali', label: 'বাংলা' },
  { id: 'bilingual', label: 'Bilingual' },
];

export function NoteSummarizerView({
  language,
  onChangeLanguage,
  summary,
  onSetSummary,
  onLaunchQuizFromNotes,
  onSaveSummary,
}: NoteSummarizerViewProps) {
  const [notesInput, setNotesInput] = useState('');
  const [titleHint, setTitleHint] = useState('');
  const [format, setFormat] = useState<SummaryFormat>('cornell');
  const [length, setLength] = useState<SummaryLength>('concise');
  const [viewMode, setViewMode] = useState<SummaryFormat>('cornell');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wordCount = notesInput.trim() ? notesInput.trim().split(/\s+/).length : 0;

  async function handleSummarize(customNotes?: string) {
    const content = (customNotes ?? notesInput).trim();
    if (content.length < 30) {
      setError('Paste at least 30 characters of lecture notes or textbook content.');
      return;
    }

    setError(null);
    setSavedNotice(false);
    setIsLoading(true);
    try {
      const result = await summarizeNotes({
        notes: content,
        title: titleHint.trim() || undefined,
        format,
        length,
        language,
      });
      onSetSummary(result);
      setViewMode(format);
      setFlippedIds({});
      setMasteredIds({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to summarize notes right now.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 200_000) {
      setError('Please upload a text or markdown file smaller than 200 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (text.trim()) {
        setNotesInput(text);
        if (!titleHint) {
          setTitleHint(file.name.replace(/\.[^.]+$/, ''));
        }
        setError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function toggleFlip(id: string) {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleMastered(id: string) {
    setMasteredIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSave() {
    if (!summary) return;
    if (onSaveSummary(summary, viewMode, language)) {
      setSavedNotice(true);
    }
  }

  const masteredCount = summary
    ? summary.flashcards.filter((fc) => masteredIds[fc.id]).length
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Input & Controls */}
      <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900">
              Note Summarizer
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Turn messy lecture notes into crisp takeaways, Cornell study sheets, and flashcards.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="notes-title" className="block text-sm font-medium text-slate-800 mb-1.5">
              Subject or Chapter Title (optional)
            </label>
            <input
              id="notes-title"
              type="text"
              value={titleHint}
              onChange={(e) => setTitleHint(e.target.value)}
              placeholder="e.g., Membrane Transport — Biology 101"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 min-h-[40px]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="notes-textarea" className="text-sm font-medium text-slate-800">
                Paste Study Notes
              </label>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setNotesInput(SAMPLE_NOTES);
                    setTitleHint('Cell Membrane Transport & Osmosis');
                    setError(null);
                  }}
                  className="text-sky-700 hover:underline font-medium cursor-pointer"
                >
                  Load sample notes
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload .txt/.md</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,text/plain,text/markdown"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>
            <textarea
              id="notes-textarea"
              rows={8}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Paste lecture transcripts, textbook paragraphs, or class notes here..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 resize-y leading-relaxed"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
              <span>{wordCount} words</span>
              <span>{notesInput.length} / 25,000 chars</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-sm font-medium text-slate-800 mb-1.5">
                Primary View
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id)}
                    className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      format === opt.id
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
                Detail Level
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                {LENGTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLength(opt.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      length === opt.id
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

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">
              Output Language
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            onClick={() => handleSummarize()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-sm font-medium transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Synthesizing Notes...</span>
              </>
            ) : (
              <>
                <span>Summarize &amp; Build Cards</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Right Summary & Flashcard Stage */}
      <section className="lg:col-span-7 min-w-0">
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <Loader2 className="w-7 h-7 animate-spin text-sky-600 mx-auto" />
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Distilling key concepts
              </h2>
              <p className="text-sm text-slate-600">
                Extracting Cornell recall cues, definitions, and active-recall flashcards...
              </p>
            </div>
          </div>
        ) : !summary ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-6">
            <div className="w-11 h-11 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700">
              <FileText className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-slate-500">Note Synthesizer · Active Recall Deck</p>
              <h2 className="font-display text-2xl font-semibold text-slate-900 text-balance">
                Paste long notes once, study three ways
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Every summary builds structured takeaways, a two-column Cornell cue sheet for self-testing, and interactive flashcards—so you can switch views anytime without re-generating.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-slate-200 text-sm">
              <div>
                <p className="font-semibold text-slate-900">Key Takeaways</p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  High-signal bullet synthesis and clean glossary definitions.
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Cornell Layout</p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  Recall cues paired beside detailed explanations for fast exam revision.
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900">Flip Flashcards</p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  Tap to reveal answers and track which cards you have mastered.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
            {/* Summary Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{summary.subjectTag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{summary.takeaways.length} key points</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{summary.flashcards.length} flashcards</span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 text-balance">
                  {summary.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  {savedNotice ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 text-emerald-600" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4 text-slate-500" />
                      <span>Save Notes</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchQuizFromNotes(
                      `${summary.title}\n\n${summary.executiveSummary}\n\n${summary.takeaways
                        .map((t) => `${t.heading}: ${t.detail}`)
                        .join('\n')}`
                    )
                  }
                  className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  <span>Quiz from Notes</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Executive Abstract */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-1.5">
              <h3 className="text-xs font-semibold text-slate-500">Executive Summary</h3>
              <p className="text-[15px] text-slate-800 leading-relaxed">
                {summary.executiveSummary}
              </p>
            </div>

            {/* View Switcher Tabs */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setViewMode(opt.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {viewMode === 'flashcards' && (
                <p className="text-xs font-mono text-slate-600 tabular-nums">
                  Mastered: {masteredCount} / {summary.flashcards.length}
                </p>
              )}
            </div>

            {/* View 1: Key Takeaways */}
            {viewMode === 'bullets' && (
              <div className="space-y-6">
                <ol className="divide-y divide-slate-200 border-t border-b border-slate-200">
                  {summary.takeaways.map((item, idx) => (
                    <li key={idx} className="py-4 flex items-start gap-4">
                      <span className="font-mono text-xs text-sky-700 font-medium tabular-nums pt-0.5 shrink-0">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-sm font-semibold text-slate-900">{item.heading}</h4>
                        <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                {summary.definitions.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">Key Definitions</h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {summary.definitions.map((def) => (
                        <div
                          key={def.term}
                          className="rounded-lg border border-slate-200 p-4 space-y-1"
                        >
                          <dt className="text-sm font-semibold text-slate-900">{def.term}</dt>
                          <dd className="text-xs text-slate-600 leading-relaxed">
                            {def.definition}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}

            {/* View 2: Cornell Notes */}
            {viewMode === 'cornell' && (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <div className="col-span-4 px-4 py-2.5 border-r border-slate-200">
                    Recall Cue / Question
                  </div>
                  <div className="col-span-8 px-4 py-2.5">Structured Notes</div>
                </div>
                <div className="divide-y divide-slate-200">
                  {summary.takeaways.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12">
                      <div className="sm:col-span-4 p-4 sm:border-r border-b sm:border-b-0 border-slate-200 bg-slate-50/40">
                        <p className="text-xs font-medium text-sky-800 leading-relaxed">
                          {item.cue}
                        </p>
                      </div>
                      <div className="sm:col-span-8 p-4 space-y-1">
                        <p className="text-sm font-semibold text-slate-900">{item.heading}</p>
                        <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* View 3: Interactive Flip Flashcards */}
            {viewMode === 'flashcards' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {summary.flashcards.map((card, idx) => {
                  const isFlipped = Boolean(flippedIds[card.id]);
                  const isMastered = Boolean(masteredIds[card.id]);

                  return (
                    <div
                      key={card.id}
                      className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors min-h-[200px] ${
                        isMastered
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : isFlipped
                            ? 'border-sky-200 bg-sky-50/40'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleFlip(card.id)}
                        className="text-left flex-1 flex flex-col justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">
                            Card {String(idx + 1).padStart(2, '0')} · {isFlipped ? 'Answer' : 'Prompt'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                            <RotateCw className="w-3 h-3" />
                            <span>Flip</span>
                          </span>
                        </div>

                        <div className="py-1">
                          {!isFlipped ? (
                            <p className="text-base font-semibold text-slate-900 leading-snug">
                              {card.front}
                            </p>
                          ) : (
                            <p className="text-sm text-slate-800 leading-relaxed">{card.back}</p>
                          )}
                        </div>

                        {!isFlipped && card.hint && (
                          <p className="text-xs text-slate-500">Hint: {card.hint}</p>
                        )}
                      </button>

                      <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500">
                          {isMastered ? 'Marked mastered' : 'Still reviewing'}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleMastered(card.id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isMastered
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isMastered ? 'Mastered' : 'Got It'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
