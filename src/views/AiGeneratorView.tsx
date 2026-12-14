import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { NoteDetailView } from '../components/NoteDetailView';
import { useApp } from '../context/AppContext';
import { PROVIDER_MODELS, resolveSelectedModel } from '../services/aiService';
import { getTodayIsoDate } from '../services/plannerService';
import { AIProviderId } from '../types/jee';

export const AiGeneratorView: React.FC = () => {
  const {
    aiSettings,
    setActiveProvider,
    updateProviderConfig,
    runConnectionTest,
    dailyPlan,
    regenerateDailyPlan,
    generationProgress,
    generateNotesForPlan,
    generateSingleTopicNote,
    generatedNotes,
    selectedNoteId,
    setSelectedNoteId,
    reports,
  } = useApp();

  const [showKeys, setShowKeys] = useState<Record<AIProviderId, boolean>>({
    gemini: false,
    openai: false,
    anthropic: false,
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeProvider = aiSettings.activeProvider;
  const activeCfg = aiSettings[activeProvider];
  const todayReport = reports.find((r) => r.date === getTodayIsoDate());
  const selectedNote =
    generatedNotes.find((n) => n.id === selectedNoteId) ??
    generatedNotes[0] ??
    null;

  const ensurePlanAndRun = async (subjects?: ('Physics' | 'Chemistry' | 'Mathematics')[]) => {
    setActionError(null);
    if (!activeCfg.apiKey.trim()) {
      setActionError(
        `Enter an API key for ${activeProvider.toUpperCase()} before generating notes.`
      );
      return;
    }
    const plan = dailyPlan ?? regenerateDailyPlan();
    if (plan.slots.length === 0) {
      setActionError(
        plan.warnings[0] ||
          'No scheduled topics found. Load a syllabus and check your Daily Study Plan.'
      );
      return;
    }
    await generateNotesForPlan(subjects);
  };

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              AI Notes Generator & Provider Adapters
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Connect Google Gemini, OpenAI, or Anthropic Claude directly from
              the browser using in-memory API keys to generate structured,
              source-grounded JEE Main notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                regenerateDailyPlan();
                setPreviewOpen((v) => !v);
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {previewOpen ? 'Hide Plan Preview' : "Preview Today's Plan"}
            </button>
            <button
              type="button"
              disabled={generationProgress.isRunning}
              onClick={() => ensurePlanAndRun()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              {generationProgress.isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Generate Today&apos;s Notes
            </button>
            <button
              type="button"
              disabled={generationProgress.isRunning}
              onClick={() =>
                ensurePlanAndRun(['Physics', 'Chemistry', 'Mathematics'])
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-900 dark:border-slate-200 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate All 3 Subjects
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-lg border border-amber-300/70 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Security Disclosure (Frontend-Only Architecture):</strong>{' '}
            Browser-side API calls send your API key directly from your browser
            to the chosen AI provider endpoint, which exposes credentials in
            the browser runtime environment and is not suitable for protecting
            production secrets. Keys are kept strictly in React memory, never
            logged, and never included in exported files.
          </div>
        </div>
      </header>

      {/* Provider Selection Screen */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(
          [
            { id: 'gemini', title: 'Google Gemini' },
            { id: 'openai', title: 'OpenAI' },
            { id: 'anthropic', title: 'Anthropic Claude' },
          ] as const
        ).map((item) => {
          const cfg = aiSettings[item.id];
          const isSelected = activeProvider === item.id;
          const resolvedModel = resolveSelectedModel(aiSettings, item.id);

          return (
            <div
              key={item.id}
              className={`bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4 border transition-colors ${
                isSelected
                  ? 'border-slate-900 dark:border-slate-200'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h2>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {resolvedModel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProvider(item.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isSelected ? 'Active Provider' : 'Select'}
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    API Key (Memory Only)
                  </label>
                  <div className="relative">
                    <input
                      type={showKeys[item.id] ? 'text' : 'password'}
                      value={cfg.apiKey}
                      onChange={(e) =>
                        updateProviderConfig(item.id, {
                          apiKey: e.target.value,
                          status: 'untested',
                          statusMessage: undefined,
                        })
                      }
                      placeholder={`Enter ${item.title} API key`}
                      autoComplete="off"
                      className="w-full pr-9 pl-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowKeys((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showKeys[item.id] ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    Supported Model
                  </label>
                  <select
                    value={cfg.model}
                    onChange={(e) =>
                      updateProviderConfig(item.id, {
                        model: e.target.value,
                        status: 'untested',
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {PROVIDER_MODELS[item.id].map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} ({m.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1">
                    Custom Model Override (Optional)
                  </label>
                  <input
                    type="text"
                    value={cfg.customModel}
                    onChange={(e) =>
                      updateProviderConfig(item.id, {
                        customModel: e.target.value,
                      })
                    }
                    placeholder="Leave empty to use selected model"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={cfg.status === 'testing' || !cfg.apiKey.trim()}
                  onClick={() => runConnectionTest(item.id)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  {cfg.status === 'testing' ? 'Testing...' : 'Test Connection'}
                </button>
                <span
                  className={`text-xs font-medium ${
                    cfg.status === 'connected'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : cfg.status === 'error'
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {cfg.status === 'connected'
                    ? 'Connected'
                    : cfg.status === 'error'
                    ? 'Connection Error'
                    : cfg.status === 'testing'
                    ? 'Checking...'
                    : 'Untested'}
                </span>
              </div>

              {cfg.statusMessage && (
                <div
                  className={`text-[11px] p-2.5 rounded-lg ${
                    cfg.status === 'connected'
                      ? 'note-hl-formula text-emerald-900 dark:text-emerald-200'
                      : 'note-hl-warning text-red-900 dark:text-red-200'
                  }`}
                >
                  {cfg.statusMessage}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Plan Preview Drawer */}
      {previewOpen && dailyPlan && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Today&apos;s Scheduled Topics ({dailyPlan.slots.length})
          </h2>
          {dailyPlan.slots.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dailyPlan.warnings.join(' ')}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {dailyPlan.slots.map((slot) => (
                <div
                  key={slot.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-semibold">{slot.subject}</span> ·{' '}
                    {slot.chapterName} ·{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {slot.topicName}
                    </strong>
                  </div>
                  <button
                    type="button"
                    disabled={generationProgress.isRunning}
                    onClick={() => generateSingleTopicNote(slot)}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Generate Single Topic
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Progress / Error Feedback */}
      {generationProgress.isRunning && (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
            <span>
              Generating: <strong>{generationProgress.currentSlotLabel}</strong>
            </span>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            {generationProgress.completedCount} / {generationProgress.totalCount}
          </div>
        </div>
      )}

      {(actionError || generationProgress.lastError) && (
        <div className="p-4 rounded-xl note-hl-warning text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError || generationProgress.lastError}</span>
        </div>
      )}

      {/* Daily Generation Report */}
      {todayReport && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              Daily Generation Report ({todayReport.date})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Remaining Syllabus Topics: {todayReport.remainingTopicsCount}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs tabular-nums">
            <div>
              <div className="text-slate-500 dark:text-slate-400">
                Concepts &amp; Examples
              </div>
              <div className="text-lg font-bold">
                {todayReport.conceptsCoveredCount}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">
                Formulas Extracted
              </div>
              <div className="text-lg font-bold">
                {todayReport.formulasExtractedCount}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">
                Practice Questions
              </div>
              <div className="text-lg font-bold">
                {todayReport.questionsGeneratedCount}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">
                Markdown Exports
              </div>
              <div className="text-lg font-bold">
                {todayReport.exportedToMarkdownCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <strong className="text-sky-700 dark:text-sky-400">
                Physics Generated:
              </strong>{' '}
              {todayReport.physicsTopicsGenerated.join(', ') || 'None'}
            </div>
            <div>
              <strong className="text-emerald-700 dark:text-emerald-400">
                Chemistry Generated:
              </strong>{' '}
              {todayReport.chemistryTopicsGenerated.join(', ') || 'None'}
            </div>
            <div>
              <strong className="text-indigo-700 dark:text-indigo-400">
                Mathematics Generated:
              </strong>{' '}
              {todayReport.mathematicsTopicsGenerated.join(', ') || 'None'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <strong>Sources Successfully Accessed:</strong>{' '}
              {todayReport.sourcesAccessed.join(' · ') || 'None attached'}
            </div>
            <div>
              <strong>Sources Unavailable / Metadata Only:</strong>{' '}
              {todayReport.sourcesUnavailable.join(' · ') || 'None'}
            </div>
          </div>
        </section>
      )}

      {/* Generated Notes Preview */}
      {selectedNote && (
        <div className="space-y-3">
          {generatedNotes.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Inspect Generated Note:
              </span>
              <select
                value={selectedNote.id}
                onChange={(e) => setSelectedNoteId(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {generatedNotes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.subject} · {n.chapterName} — {n.topicName} ({n.date})
                  </option>
                ))}
              </select>
            </div>
          )}
          <NoteDetailView note={selectedNote} />
        </div>
      )}
    </div>
  );
};
