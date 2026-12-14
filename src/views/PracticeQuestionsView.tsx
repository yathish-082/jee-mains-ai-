import React, { useState } from 'react';
import { HelpCircle, Search } from 'lucide-react';
import { MathMarkdown } from '../components/MathMarkdown';
import { useApp } from '../context/AppContext';
import { Subject } from '../types/jee';

export const PracticeQuestionsView: React.FC = () => {
  const { generatedNotes, answerPracticeQuestion, setActiveRoute } = useApp();

  const [subjectFilter, setSubjectFilter] = useState<'All' | Subject>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<
    'All' | 'Basic' | 'Intermediate' | 'JEE Main-Level'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');

  const allItems = generatedNotes.flatMap((note) =>
    note.practiceQuestions.map((q) => ({ noteId: note.id, q }))
  );

  const filtered = allItems.filter(({ q }) => {
    if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
    if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter)
      return false;
    if (searchQuery.trim()) {
      const s = searchQuery.toLowerCase();
      return (
        q.topicName.toLowerCase().includes(s) ||
        q.chapterName.toLowerCase().includes(s) ||
        q.questionText.toLowerCase().includes(s) ||
        q.conceptTested.toLowerCase().includes(s)
      );
    }
    return true;
  });

  const checkedCount = filtered.filter((x) => x.q.isChecked).length;
  const correctCount = filtered.filter(
    (x) =>
      x.q.isChecked &&
      x.q.userSelectedAnswer?.trim().toLowerCase() ===
        x.q.correctAnswer.trim().toLowerCase()
  ).length;

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Practice Questions Bank
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            AI-generated conceptual, intermediate, and JEE Main-level questions
            from your generated daily notes (explicitly labeled as AI-generated,
            not actual PYQs).
          </p>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
          Total: <strong>{filtered.length}</strong> · Checked:{' '}
          <strong>{checkedCount}</strong> · Correct:{' '}
          <strong>{correctCount}</strong>
        </div>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {(['All', 'Physics', 'Chemistry', 'Mathematics'] as const).map(
              (subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    subjectFilter === subj
                      ? 'bg-white dark:bg-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {subj}
                </button>
              )
            )}
          </div>

          <select
            value={difficultyFilter}
            onChange={(e) =>
              setDifficultyFilter(
                e.target.value as
                  | 'All'
                  | 'Basic'
                  | 'Intermediate'
                  | 'JEE Main-Level'
              )
            }
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="All">All Difficulties</option>
            <option value="Basic">Basic Conceptual</option>
            <option value="Intermediate">Intermediate</option>
            <option value="JEE Main-Level">JEE Main-Level</option>
          </select>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search topic or concept..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-56"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <HelpCircle className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            No Practice Questions Available
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Generate daily study notes in AI Notes Generator to populate
            concept-aligned Basic, Intermediate, and JEE Main-level practice
            sets.
          </p>
          <button
            type="button"
            onClick={() => setActiveRoute('ai-generator')}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            Go to AI Notes Generator
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ noteId, q }, idx) => {
            const isCorrect =
              q.isChecked &&
              q.userSelectedAnswer?.trim().toLowerCase() ===
                q.correctAnswer.trim().toLowerCase();

            return (
              <div
                key={q.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Q{idx + 1} · {q.subject} · {q.chapterName} · {q.topicName}
                  </span>
                  <span>
                    {q.difficulty} · {q.questionType} · AI-Generated (Not PYQ)
                  </span>
                </div>

                <MathMarkdown content={q.questionText} />

                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const label = String.fromCharCode(65 + oIdx);
                      const selected = q.userSelectedAnswer === label;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            answerPracticeQuestion(noteId, q.id, label, true)
                          }
                          className={`text-left px-3 py-2 rounded-lg border text-xs sm:text-sm transition-colors ${
                            selected
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span className="font-semibold mr-2">({label})</span>
                          <span className="inline-block align-top">
                            <MathMarkdown content={opt} className="inline" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Numerical answer"
                      value={q.userSelectedAnswer ?? ''}
                      onChange={(e) =>
                        answerPracticeQuestion(
                          noteId,
                          q.id,
                          e.target.value,
                          false
                        )
                      }
                      className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 w-48"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        answerPracticeQuestion(
                          noteId,
                          q.id,
                          q.userSelectedAnswer ?? '',
                          true
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                    >
                      Check
                    </button>
                  </div>
                )}

                {q.isChecked && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <div
                      className={`font-semibold ${
                        isCorrect
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isCorrect
                        ? `Correct (${q.correctAnswer})`
                        : `Expected Answer: ${q.correctAnswer}`}
                      {' · '}Concept: {q.conceptTested}
                    </div>
                    <ol className="list-decimal pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                      {q.solutionSteps.map((st, sIdx) => (
                        <li key={sIdx}>
                          <MathMarkdown content={st} />
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
