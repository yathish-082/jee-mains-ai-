import React from 'react';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeDaysRemaining } from '../services/plannerService';
import { DifficultyLevel, Subject } from '../types/jee';

const WEEK_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const DailyPlannerView: React.FC = () => {
  const {
    syllabus,
    plannerConfig,
    updatePlannerConfig,
    dailyPlan,
    regenerateDailyPlan,
    setActiveRoute,
    generateSingleTopicNote,
    generationProgress,
  } = useApp();

  const daysRemaining = computeDaysRemaining(plannerConfig.targetExamDate);

  const handlePriorityChange = (subject: Subject, val: number) => {
    updatePlannerConfig({
      subjectPriority: {
        ...plannerConfig.subjectPriority,
        [subject]: val,
      },
    });
  };

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Daily AI Topic Planner
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Schedules pending Physics, Chemistry, and Mathematics topics with
            prerequisites, PDF references, and spaced-repetition revision.
            Generating notes never auto-marks a topic completed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={regenerateDailyPlan}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Generate Today&apos;s Study Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('ai-generator')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" />
            Open AI Generator
          </button>
        </div>
      </header>

      {/* Scheduler Configuration */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Schedule Parameters
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Remaining Study Days: <strong>{daysRemaining}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Target JEE Main Date
            </label>
            <input
              type="date"
              value={plannerConfig.targetExamDate}
              onChange={(e) =>
                updatePlannerConfig({ targetExamDate: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Daily Study Hours
            </label>
            <input
              type="number"
              min={1}
              max={16}
              step={0.5}
              value={plannerConfig.dailyStudyHours}
              onChange={(e) =>
                updatePlannerConfig({
                  dailyStudyHours: Number(e.target.value) || 4,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              New Topics Per Day
            </label>
            <input
              type="number"
              min={1}
              max={12}
              value={plannerConfig.topicsPerDay}
              onChange={(e) =>
                updatePlannerConfig({
                  topicsPerDay: Math.max(1, Number(e.target.value) || 3),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Practice Question Target / Day
            </label>
            <input
              type="number"
              min={5}
              max={150}
              step={5}
              value={plannerConfig.practiceQuestionTarget}
              onChange={(e) =>
                updatePlannerConfig({
                  practiceQuestionTarget:
                    Math.max(5, Number(e.target.value) || 20),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Difficulty Preference
            </label>
            <select
              value={plannerConfig.preferredDifficulty}
              onChange={(e) =>
                updatePlannerConfig({
                  preferredDifficulty: e.target.value as DifficultyLevel,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="Foundation">Foundation</option>
              <option value="JEE Main Standard">JEE Main Standard</option>
              <option value="Advanced Stretch">Advanced Stretch</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">
              Weekly Revision Day
            </label>
            <select
              value={plannerConfig.weeklyRevisionDay}
              onChange={(e) =>
                updatePlannerConfig({
                  weeklyRevisionDay: e.target
                    .value as typeof plannerConfig.weeklyRevisionDay,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              {WEEK_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {(['Physics', 'Chemistry', 'Mathematics'] as Subject[]).map(
            (subj) => (
              <div key={subj}>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">
                  {subj} Priority
                </label>
                <select
                  value={plannerConfig.subjectPriority[subj]}
                  onChange={(e) =>
                    handlePriorityChange(subj, Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value={1}>High Priority (1)</option>
                  <option value={2}>Medium Priority (2)</option>
                  <option value={3}>Standard Priority (3)</option>
                </select>
              </div>
            )
          )}
        </div>
      </section>

      {/* Plan Output */}
      {!syllabus.isLoaded ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
          <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Syllabus Required for Scheduling
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Upload your JEE Main syllabus PDF or import the official reference
            structure in My Syllabus first.
          </p>
          <button
            type="button"
            onClick={() => setActiveRoute('syllabus')}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            Go to My Syllabus
          </button>
        </div>
      ) : !dailyPlan ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click <strong>Generate Today&apos;s Study Plan</strong> above to
            calculate today&apos;s Physics, Chemistry, Mathematics, and Revision
            slots.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          {dailyPlan.warnings.length > 0 && (
            <div className="p-4 rounded-lg note-hl-warning text-xs text-red-900 dark:text-red-200 space-y-1">
              {dailyPlan.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                Plan Date: <strong className="text-slate-900 dark:text-slate-100">{dailyPlan.date}</strong> ·{' '}
                {dailyPlan.isWeeklyRevisionDay
                  ? 'Weekly Revision Day Active'
                  : 'Standard Study Day'}
              </span>
              <span>
                Target Practice Questions:{' '}
                <strong className="text-slate-900 dark:text-slate-100">
                  {dailyPlan.practiceTarget}
                </strong>
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {dailyPlan.slots.map((slot) => (
                <div
                  key={slot.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {slot.subject}
                      </span>{' '}
                      · {slot.chapterName} · {slot.estimatedMinutes} min
                      {slot.isRevision ? ' · Revision Slot' : ' · New Topic'}
                    </div>
                    <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {slot.topicName}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {slot.rationale}
                    </div>

                    {slot.matchedPdfRefs.length > 0 && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-400">
                        Matched PDFs:{' '}
                        {slot.matchedPdfRefs
                          .map((r) => `${r.fileName} (p. ${r.pages.join(', ')})`)
                          .join(' · ')}
                      </div>
                    )}

                    {slot.matchedSources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          Sources:
                        </span>
                        {slot.matchedSources.map((src, i) => (
                          <a
                            key={i}
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 hover:underline"
                          >
                            {src.title}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={generationProgress.isRunning}
                    onClick={async () => {
                      await generateSingleTopicNote(slot);
                      setActiveRoute('ai-generator');
                    }}
                    className="self-start lg:self-center px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    Generate Notes for Topic
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
