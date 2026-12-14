import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  FolderOpen,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PdfExtractedSnippet, Subject } from '../types/jee';

export const PdfLibraryView: React.FC = () => {
  const { pdfs, uploadPersonalPdfs, reassignPdfChapter, removePdf, syllabus } =
    useApp();

  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedPdfId, setSelectedPdfId] = useState<string | null>(null);
  const [inspectTab, setInspectTab] = useState<'snippets' | 'pages'>('snippets');
  const [snippetFilter, setSnippetFilter] = useState<
    'all' | PdfExtractedSnippet['type']
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);

  const activePdf =
    pdfs.find((p) => p.id === selectedPdfId) ?? pdfs[0] ?? null;

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setStatusMessage(null);
    try {
      const res = await uploadPersonalPdfs(files);
      if (res.errors.length > 0) {
        setStatusMessage({
          type: 'error',
          text: `Added ${res.added} PDF(s). Errors: ${res.errors.join(' | ')}`,
        });
      } else {
        setStatusMessage({
          type: 'info',
          text: `Processed ${res.added} PDF document(s) into in-memory knowledge base.`,
        });
      }
    } finally {
      setIsUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const filteredPdfs = pdfs.filter(
    (p) =>
      !searchQuery.trim() ||
      p.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.assignedChapterName ?? '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Personal PDF Knowledge Base
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Upload your formula sheets, derivations, chemical reaction notes,
            and study PDFs. Contents stay in memory only and act as priority
            grounding references during AI note generation.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,application/pdf"
            onChange={handleFiles}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {isUploading ? 'Parsing PDFs...' : 'Upload Study PDFs'}
          </button>
        </div>
      </header>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-lg text-xs ${
            statusMessage.type === 'error'
              ? 'note-hl-warning text-red-900 dark:text-red-200'
              : 'note-hl-formula text-emerald-900 dark:text-emerald-200'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {pdfs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <FolderOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            No Personal PDFs Uploaded
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
            Upload one or more PDF files containing definitions, formulas,
            derivations, shortcuts, or reaction mechanisms. Text-selectable PDFs
            are indexed automatically by PDF.js.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Document List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search uploaded PDFs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPdfs.map((pdf) => {
                const isSelected = activePdf?.id === pdf.id;
                return (
                  <div
                    key={pdf.id}
                    className={`py-3 px-2 rounded-lg transition-colors ${
                      isSelected ? 'bg-slate-100 dark:bg-slate-800/80' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPdfId(pdf.id)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {pdf.fileName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {pdf.pageCount} pages ·{' '}
                          {Math.round(pdf.fileSizeBytes / 1024)} KB ·{' '}
                          {pdf.assignedSubject}
                          {pdf.isLikelyScanned && ' · OCR Needed'}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removePdf(pdf.id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        title="Remove PDF from memory"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right PDF Inspector */}
          {activePdf && (
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {activePdf.pageCount} pages · {activePdf.snippets.length}{' '}
                    extracted snippets · Syllabus match:{' '}
                    {activePdf.syllabusMatchScore}%
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-0.5">
                    <FileText className="w-4 h-4 text-slate-500" />
                    {activePdf.fileName}
                  </h2>
                </div>
              </div>

              {/* Scanned PDF Warning */}
              {activePdf.isLikelyScanned && (
                <div className="p-4 rounded-lg note-hl-warning space-y-2 text-xs text-red-900 dark:text-red-200">
                  <div className="font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Scanned / Image-Only PDF Detected — OCR Unavailable
                  </div>
                  <p>
                    PDF.js found almost no selectable text in this file. Because
                    this app runs strictly in the browser without a backend OCR
                    engine, it will NOT pretend this PDF was read. To use this
                    document: run OCR locally (e.g., macOS Preview &ldquo;Export
                    as PDF&rdquo; with Live Text, Adobe Scan, or `ocrmypdf`) and
                    re-upload the text-searchable PDF.
                  </p>
                </div>
              )}

              {/* Subject & Chapter Association */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    Subject Association
                  </label>
                  <select
                    value={activePdf.assignedSubject}
                    onChange={(e) =>
                      reassignPdfChapter(
                        activePdf.id,
                        e.target.value as Subject | 'Unassigned',
                        undefined
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="Unassigned">Unassigned</option>
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    Chapter Association
                  </label>
                  <select
                    value={activePdf.assignedChapterId ?? ''}
                    onChange={(e) => {
                      const chId = e.target.value || undefined;
                      const ch = syllabus.chapters.find((c) => c.id === chId);
                      reassignPdfChapter(
                        activePdf.id,
                        ch?.subject ?? activePdf.assignedSubject,
                        chId
                      );
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="">No specific chapter</option>
                    {syllabus.chapters
                      .filter(
                        (c) =>
                          activePdf.assignedSubject === 'Unassigned' ||
                          c.subject === activePdf.assignedSubject
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.subject}: Unit {c.unitNumber} — {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {activePdf.matchedTopics.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <strong>Matched Syllabus Topics:</strong>{' '}
                  {activePdf.matchedTopics.join(' · ')}
                </div>
              )}

              {/* View Mode Switch */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setInspectTab('snippets')}
                    className={`px-3 py-1 text-xs font-medium rounded-md ${
                      inspectTab === 'snippets'
                        ? 'bg-white dark:bg-slate-900 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Extracted Knowledge ({activePdf.snippets.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectTab('pages')}
                    className={`px-3 py-1 text-xs font-medium rounded-md ${
                      inspectTab === 'pages'
                        ? 'bg-white dark:bg-slate-900 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Page-by-Page Text ({activePdf.pageCount})
                  </button>
                </div>

                {inspectTab === 'snippets' && (
                  <select
                    value={snippetFilter}
                    onChange={(e) =>
                      setSnippetFilter(
                        e.target.value as 'all' | PdfExtractedSnippet['type']
                      )
                    }
                    className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="all">All Types</option>
                    <option value="heading">Headings</option>
                    <option value="definition">Definitions</option>
                    <option value="formula">Formulas / Equations</option>
                    <option value="concept">Key Concepts</option>
                  </select>
                )}
              </div>

              {inspectTab === 'snippets' ? (
                <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                  {activePdf.snippets.filter(
                    (s) => snippetFilter === 'all' || s.type === snippetFilter
                  ).length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                      No structured snippets matched this filter. Switch to
                      Page-by-Page Text to inspect the raw extracted contents.
                    </p>
                  ) : (
                    activePdf.snippets
                      .filter(
                        (s) =>
                          snippetFilter === 'all' || s.type === snippetFilter
                      )
                      .map((snip) => (
                        <div
                          key={snip.id}
                          className={`p-3 rounded-lg text-xs space-y-1 ${
                            snip.type === 'formula'
                              ? 'note-hl-formula'
                              : snip.type === 'definition'
                              ? 'note-hl-definition'
                              : snip.type === 'concept'
                              ? 'note-hl-concept'
                              : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                          }`}
                        >
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 tabular-nums">
                            {snip.type} · Page {snip.pageNumber}
                          </div>
                          <div className="text-slate-900 dark:text-slate-100 font-mono text-xs">
                            {snip.content}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              ) : (
                <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                  {activePdf.pages.map((p) => (
                    <div
                      key={p.pageNumber}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        Page {p.pageNumber} · {p.charCount} characters
                      </div>
                      <pre className="text-xs whitespace-pre-wrap font-sans text-slate-700 dark:text-slate-300">
                        {p.text || '(No selectable text on this page)'}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
