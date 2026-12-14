import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Edit3,
  FileUp,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChemistryBranch, Subject, TopicStatus } from '../types/jee';

export const SyllabusView: React.FC = () => {
  const {
    syllabus,
    uploadSyllabusPdf,
    importOfficialJeeReference,
    clearSyllabus,
    addChapter,
    removeChapter,
    addTopic,
    updateTopicName,
    removeTopic,
    toggleTopicCompleted,
    updateTopicStatus,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeSubject, setActiveSubject] = useState<Subject>('Physics');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const [newChapterName, setNewChapterName] = useState('');
  const [newChemBranch, setNewChemBranch] =
    useState<ChemistryBranch>('Physical Chemistry');
  const [newTopicInputs, setNewTopicInputs] = useState<Record<string, string>>(
    {}
  );
  const [editingTopic, setEditingTopic] = useState<{
    chapterId: string;
    topicId: string;
    value: string;
  } | null>(null);
  const [showRawText, setShowRawText] = useState(false);

  const handleSyllabusFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    setUploadStatus(null);
    try {
      const res = await uploadSyllabusPdf(file);
      if (res.isLikelyScanned) {
        setUploadStatus({
          type: 'warning',
          message: `"${file.name}" appears to be a scanned/image-only PDF without selectable text. OCR is not available in browser-only mode. Please upload a text-selectable official PDF or import the Official JEE Main Reference Syllabus and customize it.`,
        });
      } else if (res.chaptersFound === 0) {
        setUploadStatus({
          type: 'warning',
          message: `Extracted text from "${file.name}", but no standard "UNIT N" headings were matched automatically. You can inspect the extracted text below, import the Official JEE Main Reference Syllabus, or add chapters manually.`,
        });
      } else {
        setUploadStatus({
          type: 'success',
          message: `Parsed "${file.name}" into ${res.chaptersFound} chapters using PDF.js. You can edit any chapter or subtopic below.`,
        });
      }
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Could not extract text from syllabus PDF.',
      });
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const subjectChapters = syllabus.chapters
    .filter((c) => c.subject === activeSubject)
    .sort((a, b) => a.unitNumber - b.unitNumber);

  const filteredChapters = subjectChapters
    .map((ch) => {
      const matchingTopics = ch.topics.filter((t) => {
        const matchesSearch =
          !searchQuery.trim() ||
          t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          ch.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter =
          filterMode === 'all' ||
          (filterMode === 'completed' &&
            (t.completed || t.status === 'completed' || t.status === 'mastered')) ||
          (filterMode === 'pending' &&
            !t.completed &&
            t.status !== 'completed' &&
            t.status !== 'mastered');
        return matchesSearch && matchesFilter;
      });
      return { ...ch, topics: matchingTopics };
    })
    .filter(
      (ch) =>
        ch.topics.length > 0 ||
        (!searchQuery.trim() && filterMode === 'all')
    );

  const getSubjectTotals = (subj: Subject) => {
    const chs = syllabus.chapters.filter((c) => c.subject === subj);
    const total = chs.reduce((acc, c) => acc + c.topics.length, 0);
    const done = chs.reduce(
      (acc, c) =>
        acc +
        c.topics.filter(
          (t) => t.completed || t.status === 'completed' || t.status === 'mastered'
        ).length,
      0
    );
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterName.trim()) return;
    addChapter(
      activeSubject,
      newChapterName,
      activeSubject === 'Chemistry' ? newChemBranch : undefined
    );
    setNewChapterName('');
  };

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              My Syllabus
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Your uploaded official JEE Main syllabus is the primary source of
              truth for planning, PDF matching, and daily note generation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleSyllabusFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={isParsing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {isParsing ? 'Extracting PDF...' : 'Upload Syllabus PDF'}
            </button>
            <button
              type="button"
              onClick={() => {
                importOfficialJeeReference();
                setUploadStatus({
                  type: 'success',
                  message:
                    'Imported the Official JEE Main Reference Syllabus (Physics 20 units, Chemistry 20 units across Physical/Inorganic/Organic, Mathematics 14 units). Customize any unit or topic below.',
                });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Import Official JEE Structure
            </button>
            {syllabus.isLoaded && (
              <button
                type="button"
                onClick={clearSyllabus}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
              >
                Clear Syllabus
              </button>
            )}
          </div>
        </div>

        {syllabus.isLoaded && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3 tabular-nums">
            <span>
              Source:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {syllabus.sourceFileName || syllabus.sourceType}
              </strong>
            </span>
            <span>·</span>
            <span>Chapters: {syllabus.chapters.length}</span>
            <span>·</span>
            <span>
              Physics {getSubjectTotals('Physics').done}/
              {getSubjectTotals('Physics').total} ({getSubjectTotals('Physics').pct}%)
            </span>
            <span>·</span>
            <span>
              Chemistry {getSubjectTotals('Chemistry').done}/
              {getSubjectTotals('Chemistry').total} ({getSubjectTotals('Chemistry').pct}%)
            </span>
            <span>·</span>
            <span>
              Mathematics {getSubjectTotals('Mathematics').done}/
              {getSubjectTotals('Mathematics').total} ({getSubjectTotals('Mathematics').pct}%)
            </span>
            {syllabus.rawExtractedText && (
              <button
                type="button"
                onClick={() => setShowRawText((v) => !v)}
                className="text-sky-700 dark:text-sky-400 hover:underline ml-auto"
              >
                {showRawText ? 'Hide Extracted PDF Text' : 'Inspect Extracted PDF Text'}
              </button>
            )}
          </div>
        )}

        {uploadStatus && (
          <div
            className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
              uploadStatus.type === 'success'
                ? 'note-hl-formula text-emerald-900 dark:text-emerald-200'
                : 'note-hl-warning text-red-900 dark:text-red-200'
            }`}
          >
            {uploadStatus.type === 'success' ? (
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{uploadStatus.message}</span>
          </div>
        )}

        {showRawText && syllabus.rawExtractedText && (
          <pre className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono max-h-64 overflow-y-auto whitespace-pre-wrap">
            {syllabus.rawExtractedText}
          </pre>
        )}
      </header>

      {/* Empty State when no syllabus is uploaded */}
      {!syllabus.isLoaded ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
          <FileUp className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="space-y-1 max-w-lg mx-auto">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              No Syllabus Loaded Yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This workspace does not assume a syllabus until you upload your
              official JEE Main PDF or explicitly import the JEE Main reference
              structure.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
            >
              Upload Official Syllabus PDF
            </button>
            <button
              type="button"
              onClick={importOfficialJeeReference}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
            >
              Import JEE Main Reference Syllabus
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Subject Tabs, Filter Bar, Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
              {(['Physics', 'Chemistry', 'Mathematics'] as Subject[]).map(
                (subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setActiveSubject(subj)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeSubject === subj
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {subj}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter chapters or topics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-56"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
                {(['all', 'pending', 'completed'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilterMode(mode)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                      filterMode === mode
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Add New Chapter Form */}
          <form
            onSubmit={handleAddChapter}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3"
          >
            <input
              type="text"
              placeholder={`Add a new ${activeSubject} chapter...`}
              value={newChapterName}
              onChange={(e) => setNewChapterName(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            {activeSubject === 'Chemistry' && (
              <select
                value={newChemBranch}
                onChange={(e) =>
                  setNewChemBranch(e.target.value as ChemistryBranch)
                }
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Physical Chemistry">Physical Chemistry</option>
                <option value="Inorganic Chemistry">Inorganic Chemistry</option>
                <option value="Organic Chemistry">Organic Chemistry</option>
              </select>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Chapter
            </button>
          </form>

          {/* Chapters List */}
          <div className="space-y-4">
            {filteredChapters.map((ch) => {
              const doneCount = ch.topics.filter(
                (t) =>
                  t.completed ||
                  t.status === 'completed' ||
                  t.status === 'mastered'
              ).length;
              const chPct =
                ch.topics.length > 0
                  ? Math.round((doneCount / ch.topics.length) * 100)
                  : 0;

              return (
                <div
                  key={ch.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Unit {ch.unitNumber}
                        {ch.branch ? ` · ${ch.branch}` : ''} · {doneCount}/
                        {ch.topics.length} completed ({chPct}%)
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {ch.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeChapter(ch.id)}
                      className="text-xs text-slate-400 hover:text-red-600 p-1.5"
                      title="Remove chapter"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ch.topics.map((topic) => {
                      const isEditing =
                        editingTopic?.chapterId === ch.id &&
                        editingTopic?.topicId === topic.id;

                      return (
                        <div
                          key={topic.id}
                          className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="flex items-start gap-2.5 flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={topic.completed}
                              onChange={() =>
                                toggleTopicCompleted(ch.id, topic.id)
                              }
                              className="mt-1 rounded border-slate-300 dark:border-slate-700"
                            />
                            {isEditing ? (
                              <div className="flex items-center gap-2 flex-1">
                                <input
                                  type="text"
                                  value={editingTopic.value}
                                  onChange={(e) =>
                                    setEditingTopic({
                                      ...editingTopic,
                                      value: e.target.value,
                                    })
                                  }
                                  className="flex-1 px-2 py-1 text-sm rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateTopicName(
                                      ch.id,
                                      topic.id,
                                      editingTopic.value
                                    );
                                    setEditingTopic(null);
                                  }}
                                  className="px-2.5 py-1 text-xs rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0">
                                <div
                                  className={`text-sm ${
                                    topic.completed
                                      ? 'line-through text-slate-400 dark:text-slate-500'
                                      : 'text-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  {topic.name}
                                </div>
                                {topic.notesGeneratedCount > 0 && (
                                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                    Notes generated {topic.notesGeneratedCount}{' '}
                                    time(s) · Completion tracked manually
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                            <select
                              value={topic.status}
                              onChange={(e) =>
                                updateTopicStatus(
                                  ch.id,
                                  topic.id,
                                  e.target.value as TopicStatus
                                )
                              }
                              className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                            >
                              <option value="not_started">Not started</option>
                              <option value="learning">Learning</option>
                              <option value="completed">Completed</option>
                              <option value="needs_revision">
                                Needs revision
                              </option>
                              <option value="difficult">Difficult</option>
                              <option value="mastered">Mastered</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                setEditingTopic({
                                  chapterId: ch.id,
                                  topicId: topic.id,
                                  value: topic.name,
                                })
                              }
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              title="Edit topic"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTopic(ch.id, topic.id)}
                              className="p-1 text-slate-400 hover:text-red-600"
                              title="Remove topic"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add subtopic inline */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = newTopicInputs[ch.id] || '';
                      if (!val.trim()) return;
                      addTopic(ch.id, val);
                      setNewTopicInputs((prev) => ({ ...prev, [ch.id]: '' }));
                    }}
                    className="flex items-center gap-2 pt-2"
                  >
                    <input
                      type="text"
                      placeholder="Add subtopic to this chapter..."
                      value={newTopicInputs[ch.id] || ''}
                      onChange={(e) =>
                        setNewTopicInputs((prev) => ({
                          ...prev,
                          [ch.id]: e.target.value,
                        }))
                      }
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Topic
                    </button>
                  </form>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
