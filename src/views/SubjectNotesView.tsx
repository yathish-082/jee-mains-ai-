import React, { useState } from 'react';
import { BookOpen, Download, Search, Sparkles } from 'lucide-react';
import { NoteDetailView } from '../components/NoteDetailView';
import { useApp } from '../context/AppContext';
import {
  buildSubjectBundleMarkdown,
  downloadTextFile,
} from '../services/exportService';
import { Subject } from '../types/jee';

interface SubjectNotesViewProps {
  subject: Subject;
}

export const SubjectNotesView: React.FC<SubjectNotesViewProps> = ({
  subject,
}) => {
  const {
    generatedNotes,
    selectedNoteId,
    setSelectedNoteId,
    setActiveRoute,
    recordMarkdownExportCount,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const subjectNotes = generatedNotes.filter((n) => n.subject === subject);
  const filteredNotes = subjectNotes.filter(
    (n) =>
      !searchQuery.trim() ||
      n.topicName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.chapterName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeNote =
    filteredNotes.find((n) => n.id === selectedNoteId) ??
    filteredNotes[0] ??
    null;

  const handleExportSubject = () => {
    try {
      const md = buildSubjectBundleMarkdown(subject, generatedNotes);
      downloadTextFile(
        `jee-main-${subject.toLowerCase()}-notes.md`,
        md
      );
      recordMarkdownExportCount(subjectNotes.length);
      setExportMsg(`Exported ${subjectNotes.length} ${subject} note(s) as Markdown.`);
    } catch (err) {
      setExportMsg(
        err instanceof Error ? err.message : 'Export failed.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {subject} Notes
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {subjectNotes.length} generated study note(s) in current session
            memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={subjectNotes.length === 0}
            onClick={handleExportSubject}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export {subject} Notes (.md)
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('ai-generator')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Generate New Note
          </button>
        </div>
      </header>

      {exportMsg && (
        <div className="p-3 rounded-lg note-hl-formula text-xs text-slate-800 dark:text-slate-200">
          {exportMsg}
        </div>
      )}

      {subjectNotes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            No {subject} Notes Generated Yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Head to AI Notes Generator to generate structured {subject} notes
            from your daily study plan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={`Filter ${subject} notes...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredNotes.map((note) => {
                const isActive = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedNoteId(note.id)}
                    className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors ${
                      isActive ? 'bg-slate-100 dark:bg-slate-800' : ''
                    }`}
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {note.chapterName} · {note.date}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {note.topicName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-3">
            {activeNote && <NoteDetailView note={activeNote} />}
          </div>
        </div>
      )}
    </div>
  );
};
