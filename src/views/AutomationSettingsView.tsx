import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Download,
  Play,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROVIDER_MODELS, resolveSelectedModel } from '../services/aiService';
import {
  buildAllSubjectsBundleMarkdown,
  buildShortcutScheduleManifest,
  buildSubjectBundleMarkdown,
  downloadTextFile,
} from '../services/exportService';
import { AIProviderId, Subject } from '../types/jee';

export const AutomationSettingsView: React.FC = () => {
  const {
    automationConfig,
    updateAutomationConfig,
    aiSettings,
    setActiveProvider,
    updateProviderConfig,
    sources,
    syllabus,
    regenerateDailyPlan,
    generateNotesForPlan,
    generationProgress,
    generatedNotes,
    exportWorkspaceSnapshot,
    importWorkspaceSnapshot,
    setActiveRoute,
  } = useApp();

  const snapshotInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const activeProvider = aiSettings.activeProvider;
  const activeModel = resolveSelectedModel(aiSettings, activeProvider);

  const handleDownloadScheduleManifest = () => {
    try {
      const json = buildShortcutScheduleManifest({
        provider: activeProvider,
        model: activeModel,
        automationConfig,
        syllabus,
        sources,
      });
      downloadTextFile(
        'jee-daily-ai-shortcut-schedule.json',
        json,
        'application/json;charset=utf-8'
      );
      setFeedback({
        type: 'success',
        text: 'Downloaded macOS Shortcuts schedule manifest (API keys excluded). Save it in iCloud Drive / Shortcuts folder for your daily automation.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not generate schedule manifest.',
      });
    }
  };

  const handleExportWorkspaceBackup = () => {
    try {
      const json = exportWorkspaceSnapshot();
      downloadTextFile(
        `jee-daily-ai-workspace-${new Date().toISOString().slice(0, 10)}.json`,
        json,
        'application/json;charset=utf-8'
      );
      setFeedback({
        type: 'success',
        text: 'Exported workspace JSON backup (syllabus, sources, revision records, and generated notes; API keys excluded).',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Backup export failed.',
      });
    }
  };

  const handleImportWorkspaceBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importWorkspaceSnapshot(text);
      setFeedback({
        type: 'success',
        text: `Restored workspace data from "${file.name}". Re-enter your API keys in memory when ready to generate.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Failed to import backup JSON.',
      });
    } finally {
      if (snapshotInputRef.current) snapshotInputRef.current.value = '';
    }
  };

  const handleExportAllNotes = () => {
    try {
      const md = buildAllSubjectsBundleMarkdown(generatedNotes);
      downloadTextFile('jee-main-daily-notes-all.md', md);
      setFeedback({
        type: 'success',
        text: `Exported all ${generatedNotes.length} notes as Markdown.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  const handleExportSubject = (subj: Subject) => {
    try {
      const md = buildSubjectBundleMarkdown(subj, generatedNotes);
      downloadTextFile(`jee-main-${subj.toLowerCase()}-notes.md`, md);
      setFeedback({
        type: 'success',
        text: `Exported ${subj} notes as Markdown.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Daily Automation &amp; Workspace Export
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Configure your daily automation defaults, run batch note
              generation, and set up macOS Shortcuts for unattended daily Apple
              Notes creation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                regenerateDailyPlan();
                setActiveRoute('daily-planner');
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Preview Today&apos;s Plan
            </button>
            <button
              type="button"
              disabled={generationProgress.isRunning}
              onClick={() => generateNotesForPlan()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-50 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Generate Today&apos;s Notes
            </button>
            <button
              type="button"
              disabled={generationProgress.isRunning}
              onClick={() =>
                generateNotesForPlan(['Physics', 'Chemistry', 'Mathematics'])
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-900 dark:border-slate-200 disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate All 3 Subjects
            </button>
          </div>
        </div>

        {/* Honest Frontend Scheduling Limitation */}
        <div className="p-4 rounded-lg note-hl-warning text-xs text-red-900 dark:text-red-200 space-y-1.5">
          <div className="font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Technical Limitation: Why Browsers Cannot Run Background Cron Jobs
          </div>
          <p>
            A pure frontend web application without a backend server cannot wake
            up or execute scheduled API requests once this browser tab is
            closed, nor can it read in-memory state after the tab closes. For
            true daily unattended execution at your preferred time, export the
            schedule manifest JSON below and run the macOS Shortcuts Time-of-Day
            automation workflow directly against your AI provider API and Apple
            Notes.
          </p>
        </div>
      </header>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg text-xs flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'note-hl-formula text-emerald-900 dark:text-emerald-200'
              : 'note-hl-warning text-red-900 dark:text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Automation Preferences */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          Daily Generation Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Preferred Generation Time
            </label>
            <input
              type="time"
              value={automationConfig.preferredTime}
              onChange={(e) =>
                updateAutomationConfig({ preferredTime: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Topics Per Subject
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={automationConfig.topicsPerSubject}
              onChange={(e) =>
                updateAutomationConfig({
                  topicsPerSubject: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Preferred AI Provider
            </label>
            <select
              value={activeProvider}
              onChange={(e) =>
                setActiveProvider(e.target.value as AIProviderId)
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic Claude</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Preferred AI Model
            </label>
            <select
              value={aiSettings[activeProvider].model}
              onChange={(e) =>
                updateProviderConfig(activeProvider, { model: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {PROVIDER_MODELS[activeProvider].map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs pt-2">
          {(['Physics', 'Chemistry', 'Mathematics'] as Subject[]).map((subj) => (
            <label key={subj} className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={automationConfig.includedSubjects[subj]}
                onChange={(e) =>
                  updateAutomationConfig({
                    includedSubjects: {
                      ...automationConfig.includedSubjects,
                      [subj]: e.target.checked,
                    },
                  })
                }
                className="rounded border-slate-300 dark:border-slate-700"
              />
              Include {subj}
            </label>
          ))}

          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={automationConfig.includePracticeQuestions}
              onChange={(e) =>
                updateAutomationConfig({
                  includePracticeQuestions: e.target.checked,
                })
              }
              className="rounded border-slate-300 dark:border-slate-700"
            />
            Include Full 20-Question Practice Set
          </label>

          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={automationConfig.includeRevisionNotes}
              onChange={(e) =>
                updateAutomationConfig({
                  includeRevisionNotes: e.target.checked,
                })
              }
              className="rounded border-slate-300 dark:border-slate-700"
            />
            Include Quick Revision Formula Sheet
          </label>
        </div>
      </section>

      {/* macOS Shortcuts Unattended Daily Workflow */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              macOS Shortcuts Daily Automation Blueprint
            </h2>
            <button
              type="button"
              onClick={handleDownloadScheduleManifest}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Schedule JSON
            </button>
          </div>
          <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              Click <strong>Export Schedule JSON</strong> and save{' '}
              <code className="font-mono">
                jee-daily-ai-shortcut-schedule.json
              </code>{' '}
              inside <code className="font-mono">iCloud Drive/Shortcuts/</code>.
            </li>
            <li>
              In Apple Shortcuts (macOS/iOS), create an automation triggered
              daily at{' '}
              <strong className="tabular-nums">
                {automationConfig.preferredTime}
              </strong>{' '}
              (or a recurring Calendar/LaunchAgent trigger on macOS).
            </li>
            <li>
              Action 1: <strong>Get File</strong> to read the exported JSON
              queue, pick the next Physics, Chemistry, and Mathematics topic,
              and track the index in a local text file in iCloud Drive.
            </li>
            <li>
              Action 2: <strong>Get Contents of URL</strong> (POST) directly to{' '}
              <code className="font-mono">{activeProvider}</code> API using your
              key stored safely inside Apple Keychain / Shortcut Text action.
            </li>
            <li>
              Action 3: <strong>Make Rich Text from Markdown</strong> and{' '}
              <strong>Create Note</strong> under{' '}
              <code className="font-mono">
                JEE MAIN PREPARATION / SUBJECT / Chapter Name
              </code>
              .
            </li>
          </ol>
        </div>

        {/* Manual File Backup & Notes Export */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Session Backup &amp; Quick Markdown Exports
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Because this app stores zero data in cookies, localStorage,
            IndexedDB, or any database, refreshing or closing this tab clears
            your session. Export your workspace JSON file to restore your
            syllabus, sources, revision progress, and generated notes later
            (API keys are never exported).
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportWorkspaceBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              Export Workspace JSON
            </button>
            <input
              ref={snapshotInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportWorkspaceBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => snapshotInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore Workspace JSON
            </button>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={generatedNotes.length === 0}
              onClick={handleExportAllNotes}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-50"
            >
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
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-50"
                >
                  {subj} (.md)
                </button>
              )
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
