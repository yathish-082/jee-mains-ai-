import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FolderTree,
  Share2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildAllSubjectsBundleMarkdown,
  buildAppleNotesHierarchyMarkdown,
  buildSubjectBundleMarkdown,
  copyTextToClipboard,
  downloadTextFile,
  tryOpenAppleNotesShortcut,
} from '../services/exportService';
import { Subject } from '../types/jee';

export const AppleNotesExportView: React.FC = () => {
  const { generatedNotes, recordMarkdownExportCount } = useApp();
  const [shortcutName, setShortcutName] = useState('JEE Daily Note');
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleExportAll = () => {
    try {
      const md = buildAllSubjectsBundleMarkdown(generatedNotes);
      downloadTextFile('jee-main-all-notes.md', md);
      recordMarkdownExportCount(generatedNotes.length);
      setStatus({
        type: 'success',
        text: `Downloaded Markdown bundle containing ${generatedNotes.length} topic note(s).`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleExportSubject = (subj: Subject) => {
    try {
      const md = buildSubjectBundleMarkdown(subj, generatedNotes);
      const count = generatedNotes.filter((n) => n.subject === subj).length;
      downloadTextFile(`jee-main-${subj.toLowerCase()}-notes.md`, md);
      recordMarkdownExportCount(count);
      setStatus({
        type: 'success',
        text: `Downloaded ${subj} Markdown bundle (${count} note(s)).`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Subject export failed.',
      });
    }
  };

  const handleCopySingle = async (noteId: string) => {
    const note = generatedNotes.find((n) => n.id === noteId);
    if (!note) return;
    try {
      const md = buildAppleNotesHierarchyMarkdown(note);
      await copyTextToClipboard(md);
      recordMarkdownExportCount(1);
      setStatus({
        type: 'success',
        text: `Copied "${note.topicName}" Markdown to clipboard.`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Clipboard copy failed.',
      });
    }
  };

  const handleDownloadSingle = (noteId: string) => {
    const note = generatedNotes.find((n) => n.id === noteId);
    if (!note) return;
    try {
      const md = buildAppleNotesHierarchyMarkdown(note);
      const slug = `${note.subject}-${note.chapterName}-${note.topicName}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      downloadTextFile(`${slug}.md`, md);
      recordMarkdownExportCount(1);
      setStatus({
        type: 'success',
        text: `Downloaded "${slug}.md".`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Download failed.',
      });
    }
  };

  const handleSendToShortcut = (noteId: string) => {
    const note = generatedNotes.find((n) => n.id === noteId);
    if (!note) return;
    try {
      const md = buildAppleNotesHierarchyMarkdown(note);
      const title = `${note.subject} · ${note.chapterName} — ${note.topicName}`;
      const res = tryOpenAppleNotesShortcut(shortcutName, title, md);
      setStatus({ type: 'success', text: res.note });
    } catch (err) {
      setStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to invoke Apple Shortcuts.',
      });
    }
  };

  // Group notes by Subject -> Chapter
  const groupedByChapter = new Map<
    string,
    { subject: Subject; chapterName: string; notes: typeof generatedNotes }
  >();
  for (const n of generatedNotes) {
    const key = `${n.subject}::${n.chapterName}`;
    const existing = groupedByChapter.get(key);
    if (existing) {
      existing.notes.push(n);
    } else {
      groupedByChapter.set(key, {
        subject: n.subject,
        chapterName: n.chapterName,
        notes: [n],
      });
    }
  }

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Apple Notes Export &amp; macOS Shortcuts
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Export structured JEE Main notes as clean Markdown or trigger a
              macOS Apple Shortcuts workflow to create notes inside Apple Notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={generatedNotes.length === 0}
              onClick={handleExportAll}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export All Notes (.md)
            </button>
            {(['Physics', 'Chemistry', 'Mathematics'] as Subject[]).map(
              (subj) => (
                <button
                  key={subj}
                  type="button"
                  disabled={
                    generatedNotes.filter((n) => n.subject === subj).length === 0
                  }
                  onClick={() => handleExportSubject(subj)}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  {subj} (.md)
                </button>
              )
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-400">
          <strong>Browser Integration Limitation:</strong> Web browsers are
          sandboxed and cannot write directly to the macOS/iOS Apple Notes
          database. Export uses standard Markdown downloads, Clipboard copy, or
          the <code className="font-mono">shortcuts://run-shortcut</code> URL
          scheme handled by the Apple Shortcuts app.
        </div>
      </header>

      {status && (
        <div
          className={`p-3.5 rounded-lg text-xs flex items-start gap-2 ${
            status.type === 'success'
              ? 'note-hl-formula text-emerald-900 dark:text-emerald-200'
              : 'note-hl-warning text-red-900 dark:text-red-200'
          }`}
        >
          {status.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {/* Apple Notes Hierarchy & Shortcut Instructions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-slate-500" />
            Apple Notes Target Organization
          </h2>
          <pre className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono leading-relaxed overflow-x-auto">
{`JEE MAIN PREPARATION
├── PHYSICS
│   └── Chapter Name
│       ├── Daily Topic Notes
│       ├── Formula Sheets
│       └── Practice Questions
├── CHEMISTRY
│   └── Chapter Name
│       ├── Daily Topic Notes
│       ├── Formula Sheets
│       ├── Reactions
│       └── Practice Questions
└── MATHEMATICS
    └── Chapter Name
        ├── Daily Topic Notes
        ├── Formula Sheets
        └── Practice Questions`}
          </pre>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            macOS Apple Shortcuts Setup
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <label
              htmlFor="apple-shortcut-name"
              className="text-slate-500 dark:text-slate-400"
            >
              Shortcut Name:
            </label>
            <input
              id="apple-shortcut-name"
              type="text"
              value={shortcutName}
              onChange={(e) => setShortcutName(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs w-48"
            />
          </div>
          <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              Open the <strong>Shortcuts</strong> app on macOS and create a new
              Shortcut named <strong className="font-mono">{shortcutName}</strong>.
            </li>
            <li>
              Enable <strong>Receive Any Input</strong> from Shortcut Input.
            </li>
            <li>
              Add <strong>Make Rich Text from Markdown</strong> (Input: Shortcut
              Input) so headings, tables, and lists render cleanly in Apple
              Notes.
            </li>
            <li>
              Add <strong>Create Note</strong> in folder{' '}
              <strong className="font-mono">JEE MAIN PREPARATION</strong> (or
              subfolder by subject).
            </li>
            <li>
              Click <strong>Send to Apple Notes</strong> on any generated topic
              below to pass the Markdown directly into Apple Notes.
            </li>
          </ol>
        </div>
      </section>

      {/* Individual Chapters & Topics Export */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Individual Chapter &amp; Topic Exports ({generatedNotes.length} notes)
        </h2>

        {generatedNotes.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No generated notes are in memory yet. Generate daily notes first,
            then return here to export individual chapters or send them to Apple
            Notes.
          </p>
        ) : (
          <div className="space-y-4">
            {Array.from(groupedByChapter.values()).map((grp) => (
              <div
                key={`${grp.subject}-${grp.chapterName}`}
                className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {grp.subject}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {grp.chapterName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const md = grp.notes
                        .map((n) => buildAppleNotesHierarchyMarkdown(n))
                        .join('\n\n---\n\n');
                      downloadTextFile(
                        `${grp.subject}-${grp.chapterName}`
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-') + '.md',
                        md
                      );
                      recordMarkdownExportCount(grp.notes.length);
                      setStatus({
                        type: 'success',
                        text: `Exported chapter "${grp.chapterName}" (${grp.notes.length} note(s)).`,
                      });
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Export Chapter (.md)
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {grp.notes.map((note) => (
                    <div
                      key={note.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="text-xs">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {note.topicName}
                        </span>{' '}
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          · {note.date} · {note.formulas.length} formulas ·{' '}
                          {note.practiceQuestions.length} questions
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopySingle(note.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-3 h-3" />
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingle(note.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Download className="w-3 h-3" />
                          .md
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendToShortcut(note.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                        >
                          <Share2 className="w-3 h-3" />
                          Apple Notes
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
