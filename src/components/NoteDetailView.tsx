import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildAppleNotesHierarchyMarkdown,
  copyTextToClipboard,
  downloadTextFile,
  tryOpenAppleNotesShortcut,
} from '../services/exportService';
import { GeneratedTopicNote } from '../types/jee';
import { MathMarkdown } from './MathMarkdown';

interface NoteDetailViewProps {
  note: GeneratedTopicNote;
}

export const NoteDetailView: React.FC<NoteDetailViewProps> = ({ note }) => {
  const {
    regenerateNoteById,
    generationProgress,
    answerPracticeQuestion,
    recordMarkdownExportCount,
  } = useApp();

  const [expandConcept, setExpandConcept] = useState(true);
  const [expandExamples, setExpandExamples] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shortcutName, setShortcutName] = useState('JEE Daily Note');

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleCopyMarkdown = async () => {
    try {
      const md = buildAppleNotesHierarchyMarkdown(note);
      await copyTextToClipboard(md);
      recordMarkdownExportCount(1);
      showToast('Copied formatted Markdown to clipboard.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to copy Markdown.'
      );
    }
  };

  const handleDownloadMarkdown = () => {
    try {
      const md = buildAppleNotesHierarchyMarkdown(note);
      const safeName = `${note.subject}-${note.chapterName}-${note.topicName}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      downloadTextFile(`${safeName}.md`, md);
      recordMarkdownExportCount(1);
      showToast('Downloaded Markdown file.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Markdown export failed.'
      );
    }
  };

  const handleOpenShortcut = () => {
    try {
      const md = buildAppleNotesHierarchyMarkdown(note);
      const title = `${note.subject} · ${note.chapterName} — ${note.topicName}`;
      const res = tryOpenAppleNotesShortcut(shortcutName, title, md);
      showToast(res.note);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to invoke macOS Shortcuts URL.'
      );
    }
  };

  const handleRegenerate = async () => {
    setErrorMsg(null);
    try {
      await regenerateNoteById(note.id);
      showToast('Regenerated fresh topic notes.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Regeneration failed.'
      );
    }
  };

  const subjectAccent =
    note.subject === 'Physics'
      ? 'text-sky-700 dark:text-sky-400'
      : note.subject === 'Chemistry'
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-indigo-700 dark:text-indigo-400';

  return (
    <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-8 space-y-8">
      {/* Header & Action Toolbar */}
      <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span className={`font-semibold ${subjectAccent}`}>
            {note.subject}
          </span>
          <span aria-hidden="true">·</span>
          <span>{note.chapterName}</span>
          <span aria-hidden="true">·</span>
          <span>{note.date}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">
            {note.providerUsed} / {note.modelUsed}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            {note.topicName}
          </h2>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Markdown
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download .md
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              disabled={generationProgress.isRunning}
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  generationProgress.isRunning ? 'animate-spin' : ''
                }`}
              />
              Regenerate
            </button>
          </div>
        </div>

        {/* Apple Notes Shortcut Quick Trigger */}
        <div className="no-print flex flex-wrap items-center gap-2 pt-1 text-xs">
          <label
            htmlFor={`shortcut-${note.id}`}
            className="text-slate-500 dark:text-slate-400"
          >
            Apple Shortcut Name:
          </label>
          <input
            id={`shortcut-${note.id}`}
            type="text"
            value={shortcutName}
            onChange={(e) => setShortcutName(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-xs w-44"
          />
          <button
            type="button"
            onClick={handleOpenShortcut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            Send to Apple Notes Shortcut
          </button>
        </div>

        {feedback && (
          <div className="p-3 rounded-lg note-hl-formula text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg note-hl-warning text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </header>

      {/* Uncertainty / Grounding Warnings */}
      {note.uncertaintyWarnings.length > 0 && (
        <section className="p-4 rounded-lg note-hl-warning space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-red-800 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Verification & Grounding Notices</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-red-900 dark:text-red-200 space-y-1">
            {note.uncertaintyWarnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </section>
      )}

      {/* A. Topic Introduction */}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          A. Topic Introduction
        </h3>
        <div className="p-4 rounded-lg note-hl-concept space-y-2">
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            <strong className="underline underline-offset-4">
              Why It Matters for JEE Main:
            </strong>{' '}
            {note.introduction.whyImportant}
          </p>
          <p className="text-xs text-slate-700 dark:text-slate-300">
            <strong>Prerequisites:</strong>{' '}
            {note.introduction.prerequisites.length > 0
              ? note.introduction.prerequisites.join(' · ')
              : 'Fundamental algebra and physical units'}
          </p>
        </div>
      </section>

      {/* B. Complete Concept Explanation (Collapsible) */}
      <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-6">
        <button
          type="button"
          onClick={() => setExpandConcept((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            B. Complete Concept Explanation
          </h3>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            {expandConcept ? 'Collapse' : 'Expand'}
            {expandConcept ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>
        {expandConcept && (
          <MathMarkdown content={note.conceptExplanationMarkdown} />
        )}
      </section>

      {/* C. Important Definitions (Blue Highlighting) */}
      <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          C. Important Definitions, Laws & Principles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {note.definitions.map((def, i) => (
            <div
              key={i}
              className="p-4 rounded-lg note-hl-definition space-y-1.5 print-break-inside-avoid"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-sky-800 dark:text-sky-300">
                <span className="font-semibold underline underline-offset-4">
                  {def.term}
                </span>
                <span>{def.category}</span>
              </div>
              <MathMarkdown content={def.statement} className="text-xs sm:text-sm" />
              <p className="text-xs text-slate-600 dark:text-slate-400">
                <strong>Conditions:</strong> {def.conditions}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* D. Important Formulas (Green Highlighting) */}
      <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          D. Important Formulas & Symbol Units
        </h3>
        <div className="space-y-4">
          {note.formulas.map((f, idx) => (
            <div
              key={idx}
              className="p-4 sm:p-5 rounded-lg note-hl-formula space-y-3 print-break-inside-avoid"
            >
              <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">
                {idx + 1}. {f.name}
              </h4>
              <div className="bg-white/80 dark:bg-slate-950/60 rounded-md px-3 py-2 border border-emerald-200/70 dark:border-emerald-900/50">
                <MathMarkdown
                  content={`$$${f.latex.replace(/^\$\$|\$\$$/g, '')}$$`}
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-emerald-300/60 dark:border-emerald-800/60 text-slate-800 dark:text-slate-200">
                      <th className="py-1.5 pr-3">Symbol</th>
                      <th className="py-1.5 pr-3">Meaning</th>
                      <th className="py-1.5">SI Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {f.symbols.map((s, sIdx) => (
                      <tr
                        key={sIdx}
                        className="border-b border-emerald-200/40 dark:border-emerald-900/40"
                      >
                        <td className="py-1.5 pr-3 font-mono">
                          <MathMarkdown content={`$${s.symbol}$`} />
                        </td>
                        <td className="py-1.5 pr-3">{s.meaning}</td>
                        <td className="py-1.5 font-mono">{s.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
                <div>
                  <strong>Conditions of Application:</strong>{' '}
                  {f.conditionsOfApplication}
                </div>
                <div>
                  <strong>Derivation Summary:</strong> {f.derivationSummary}
                </div>
                <div className="text-red-800 dark:text-red-300">
                  <strong>Common Mistake:</strong> {f.commonMistake}
                </div>
                <div>
                  <strong>Example Application:</strong> {f.exampleApplication}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* E. Important JEE Main Points (Purple Tips + Red Warnings) */}
      <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          E. Important JEE Main Points & Traps
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg note-hl-tip space-y-2">
            <h4 className="text-xs font-semibold text-purple-900 dark:text-purple-300">
              High-Value Exam Tips & Concepts
            </h4>
            <ul className="list-disc pl-4 text-xs sm:text-sm space-y-1 text-slate-800 dark:text-slate-200">
              {note.jeeMainPoints.frequentlyTestedConcepts.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
              {note.jeeMainPoints.highValueFormulas.map((item, i) => (
                <li key={`hf-${i}`}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-lg note-hl-warning space-y-2">
            <h4 className="text-xs font-semibold text-red-900 dark:text-red-300">
              Common Traps, Exceptions & Confused Concepts
            </h4>
            <ul className="list-disc pl-4 text-xs sm:text-sm space-y-1 text-slate-800 dark:text-slate-200">
              {note.jeeMainPoints.importantExceptions.map((item, i) => (
                <li key={`ex-${i}`}>{item}</li>
              ))}
              {note.jeeMainPoints.commonTraps.map((item, i) => (
                <li key={`tr-${i}`}>{item}</li>
              ))}
              {note.jeeMainPoints.frequentlyConfusedConcepts.map((item, i) => (
                <li key={`cc-${i}`}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {note.jeeMainPoints.conceptualDifferencesTable.length > 0 && (
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                    Comparison Aspect
                  </th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                    Concept A
                  </th>
                  <th className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                    Concept B
                  </th>
                </tr>
              </thead>
              <tbody>
                {note.jeeMainPoints.conceptualDifferencesTable.map((row, i) => (
                  <tr
                    key={i}
                    className="border-b border-slate-200/70 dark:border-slate-800/70"
                  >
                    <td className="px-3 py-2 font-medium">{row.aspect}</td>
                    <td className="px-3 py-2">{row.conceptA}</td>
                    <td className="px-3 py-2">{row.conceptB}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* F. Solved Examples */}
      <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-6">
        <button
          type="button"
          onClick={() => setExpandExamples((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            F. Solved Examples ({note.solvedExamples.length})
          </h3>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            {expandExamples ? 'Collapse' : 'Expand'}
            {expandExamples ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {expandExamples && (
          <div className="space-y-4">
            {note.solvedExamples.map((ex, i) => (
              <div
                key={i}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-2.5 print-break-inside-avoid"
              >
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Example {i + 1} · {ex.level}
                </div>
                <MathMarkdown content={ex.problem} />
                <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {ex.solutionSteps.map((step, sIdx) => (
                    <li key={sIdx}>
                      <MathMarkdown content={step} />
                    </li>
                  ))}
                </ol>
                {ex.alternativeMethod && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                    <strong>Alternative Method:</strong> {ex.alternativeMethod}
                  </p>
                )}
                <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  Final Answer: {ex.finalAnswer}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* G. Quick Revision */}
      <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          G. Quick Revision & Formula Sheet
        </h3>
        <div className="p-4 rounded-lg note-hl-concept space-y-3">
          {note.quickRevision.formulaSheetMarkdown && (
            <MathMarkdown content={note.quickRevision.formulaSheetMarkdown} />
          )}
          <p className="text-sm text-slate-800 dark:text-slate-200">
            <strong>One-Page Summary:</strong>{' '}
            {note.quickRevision.onePageSummary}
          </p>
          {note.quickRevision.memoryTechniques.length > 0 && (
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <strong>Memory Techniques:</strong>
              <ul className="list-disc pl-5">
                {note.quickRevision.memoryTechniques.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}
          {note.quickRevision.shortcutsWithConditions.length > 0 && (
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <strong>Shortcuts (With Validity Conditions):</strong>
              <ul className="list-disc pl-5">
                {note.quickRevision.shortcutsWithConditions.map((s, i) => (
                  <li key={i}>
                    {s.shortcut} — <em>Valid when: {s.validWhen}</em>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* H. AI-Generated Practice Questions */}
      <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            H. Practice Questions ({note.practiceQuestions.length})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            AI-Generated Practice Set · Not Actual JEE Main PYQs
          </span>
        </div>

        <div className="space-y-4">
          {note.practiceQuestions.map((q, qIdx) => {
            const isCorrect =
              q.isChecked &&
              q.userSelectedAnswer?.trim().toLowerCase() ===
                q.correctAnswer.trim().toLowerCase();

            return (
              <div
                key={q.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3 print-break-inside-avoid"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Q{qIdx + 1} · {q.difficulty} · {q.questionType} · AI-Generated
                  </span>
                  <span>Concept: {q.conceptTested}</span>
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
                            answerPracticeQuestion(note.id, q.id, label, true)
                          }
                          className={`text-left px-3 py-2 rounded-lg border text-xs sm:text-sm transition-colors ${
                            selected
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-slate-900 dark:text-slate-100'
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
                      placeholder="Enter numerical answer"
                      value={q.userSelectedAnswer ?? ''}
                      onChange={(e) =>
                        answerPracticeQuestion(
                          note.id,
                          q.id,
                          e.target.value,
                          false
                        )
                      }
                      className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 w-52"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        answerPracticeQuestion(
                          note.id,
                          q.id,
                          q.userSelectedAnswer ?? '',
                          true
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                    >
                      Check Answer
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
                    </div>
                    <ol className="list-decimal pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                      {q.solutionSteps.map((step, sIdx) => (
                        <li key={sIdx}>
                          <MathMarkdown content={step} />
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* I. Source References */}
      <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          I. Source References
        </h3>
        {note.sourceReferences.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <BookOpen className="w-4 h-4 shrink-0" />
            No personal PDF or YouTube source was attached for this note; generated from syllabus definition and AI model knowledge.
          </p>
        ) : (
          <ul className="space-y-2 text-xs sm:text-sm">
            {note.sourceReferences.map((ref, idx) => (
              <li
                key={idx}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {ref.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {ref.detail} · Access:{' '}
                    {ref.accessStatus === 'accessed_in_memory'
                      ? 'Accessed in-memory PDF text'
                      : ref.accessStatus === 'metadata_fetched'
                      ? 'YouTube metadata fetched'
                      : 'Identified user resource link'}
                  </div>
                </div>
                {ref.url && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline shrink-0"
                  >
                    Open Link <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
};
