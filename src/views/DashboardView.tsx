import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  ExternalLink,
  FileText,
  Layers,
  PlayCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  computeDaysRemaining,
  getTodayIsoDate,
} from '../services/plannerService';
import { Subject } from '../types/jee';

export const DashboardView: React.FC = () => {
  const {
    syllabus,
    pdfs,
    sources,
    plannerConfig,
    dailyPlan,
    regenerateDailyPlan,
    generatedNotes,
    setSelectedNoteId,
    setActiveRoute,
    revisionRecords,
    generationProgress,
    aiSettings,
  } = useApp();

  const today = getTodayIsoDate();
  const formattedToday = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const daysRemaining = computeDaysRemaining(plannerConfig.targetExamDate);

  const calcSubjectStats = (subj: Subject) => {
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
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  };

  const phy = calcSubjectStats('Physics');
  const chem = calcSubjectStats('Chemistry');
  const math = calcSubjectStats('Mathematics');

  const totalTopics = phy.total + chem.total + math.total;
  const completedTopics = phy.done + chem.done + math.done;
  const remainingTopics = Math.max(0, totalTopics - completedTopics);

  const todaysNotes = generatedNotes.filter((n) => n.date === today);
  const dailyPlannedCount = dailyPlan?.slots.length ?? 0;
  const dailyProgressPct =
    dailyPlannedCount > 0
      ? Math.min(100, Math.round((todaysNotes.length / dailyPlannedCount) * 100))
      : 0;

  const dueRevisions = revisionRecords.filter(
    (r) =>
      r.status === 'difficult' ||
      r.status === 'needs_revision' ||
      (r.firstRevisionDue && r.firstRevisionDue <= today && !r.firstRevisionDone) ||
      (r.secondRevisionDue && r.secondRevisionDue <= today && !r.secondRevisionDone) ||
      (r.thirdRevisionDue && r.thirdRevisionDue <= today && !r.thirdRevisionDone)
  );

  const activeProviderCfg = aiSettings[aiSettings.activeProvider];
  const hasAiKey = activeProviderCfg.apiKey.trim().length > 0;

  return (
    <div className="space-y-8">
      {/* Welcome & Countdown Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formattedToday} · In-Memory Session Only
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
            JEE DAILY AI Workspace
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Automated daily JEE Main preparation across Physics, Chemistry, and
            Mathematics grounded in your uploaded syllabus, PDF library, and
            curated educational channels.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {!syllabus.isLoaded ? (
              <button
                type="button"
                onClick={() => setActiveRoute('syllabus')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
              >
                Upload Syllabus PDF
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  regenerateDailyPlan();
                  setActiveRoute('ai-generator');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
              >
                <Zap className="w-3.5 h-3.5" />
                Open Daily AI Generator
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveRoute('pdf-library')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Add Study PDFs ({pdfs.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-4 shrink-0">
          <div className="px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 min-w-[160px]">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              JEE Main Countdown
            </div>
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {daysRemaining}d
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              Target {plannerConfig.targetExamDate}
            </div>
          </div>

          <div className="px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 min-w-[160px]">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Today&apos;s Generation
            </div>
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {dailyProgressPct}%
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {todaysNotes.length} / {dailyPlannedCount || 0} topics ready
            </div>
          </div>
        </div>
      </section>

      {/* Subject Completion & Overall Totals */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
            Physics Completion
          </div>
          <div className="text-2xl font-bold tabular-nums">{phy.pct}%</div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all"
              style={{ width: `${phy.pct}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {phy.done} of {phy.total} topics
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Chemistry Completion
          </div>
          <div className="text-2xl font-bold tabular-nums">{chem.pct}%</div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${chem.pct}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {chem.done} of {chem.total} topics
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
            Mathematics Completion
          </div>
          <div className="text-2xl font-bold tabular-nums">{math.pct}%</div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all"
              style={{ width: `${math.pct}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {math.done} of {math.total} topics
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Topics Completed
          </div>
          <div className="text-2xl font-bold tabular-nums">
            {completedTopics}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Marked manually in syllabus
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Topics Remaining
          </div>
          <div className="text-2xl font-bold tabular-nums">
            {remainingTopics}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {syllabus.isLoaded
              ? `Across ${syllabus.chapters.length} chapters`
              : 'No syllabus loaded'}
          </div>
        </div>
      </section>

      {/* Main 2-column Operational Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Study Plan */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Study Plan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scheduled topics, practice target, and matched PDF/YouTube references
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={regenerateDailyPlan}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {dailyPlan ? 'Refresh Plan' : 'Build Today Plan'}
              </button>
              <button
                type="button"
                onClick={() => setActiveRoute('daily-planner')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg text-sky-700 dark:text-sky-400 hover:underline"
              >
                Configure
              </button>
            </div>
          </div>

          {!dailyPlan ? (
            <div className="py-8 text-center space-y-3">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No study plan generated for today yet
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Load your JEE Main syllabus first, then click Build Today Plan to
                schedule Physics, Chemistry, Mathematics, and Revision topics.
              </p>
            </div>
          ) : dailyPlan.slots.length === 0 ? (
            <div className="p-4 rounded-lg note-hl-warning text-xs text-red-800 dark:text-red-200 space-y-1">
              {dailyPlan.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {dailyPlan.slots.map((slot) => (
                <div
                  key={slot.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span
                        className={
                          slot.subject === 'Physics'
                            ? 'text-sky-700 dark:text-sky-400 font-semibold'
                            : slot.subject === 'Chemistry'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-indigo-700 dark:text-indigo-400 font-semibold'
                        }
                      >
                        {slot.subject}
                      </span>
                      {' · '}
                      <span>{slot.chapterName}</span>
                      {' · '}
                      <span>{slot.estimatedMinutes} min</span>
                      {slot.isRevision && ' · Revision Slot'}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {slot.topicName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {slot.rationale} · PDFs: {slot.matchedPdfRefs.length} ·
                      Sources: {slot.matchedSources.length}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('ai-generator')}
                    className="self-start sm:self-center px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Generate Notes
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Status, Revision Reminders & Quick Readiness */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily Generation Status
            </h2>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Syllabus Loaded</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {syllabus.isLoaded ? syllabus.sourceType.replace('_', ' ') : 'Not loaded'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Personal PDFs</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {pdfs.length} file(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span>Educational Sources</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {sources.length} source(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span>Active AI Provider</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {aiSettings.activeProvider.toUpperCase()} ({hasAiKey ? 'Key Set' : 'No Key'})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Pipeline State</span>
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {generationProgress.isRunning
                    ? `Generating (${generationProgress.completedCount}/${generationProgress.totalCount})`
                    : todaysNotes.length > 0
                    ? `${todaysNotes.length} generated today`
                    : 'Idle'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Revision Reminders
              </h2>
              <button
                type="button"
                onClick={() => setActiveRoute('revision-planner')}
                className="text-xs text-sky-700 dark:text-sky-400 hover:underline"
              >
                View All
              </button>
            </div>
            {dueRevisions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No topics due for spaced-repetition revision right now. Mark
                studied topics in My Syllabus to schedule 1st, 2nd, 3rd, and
                final revisions.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {dueRevisions.slice(0, 5).map((r) => (
                  <li
                    key={r.topicId}
                    className="py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {r.topicName}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {r.subject} · {r.chapterName} · Status: {r.status.replace('_', ' ')}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Today's Generated Notes & Selected YouTube Resources */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              Today&apos;s Generated Notes ({todaysNotes.length})
            </h2>
            <button
              type="button"
              onClick={() => setActiveRoute('apple-notes')}
              className="text-xs text-sky-700 dark:text-sky-400 hover:underline"
            >
              Export All
            </button>
          </div>
          {todaysNotes.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No study notes generated today yet. Configure your AI provider
                in AI Notes Generator to produce structured notes.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {todaysNotes.map((note) => (
                <li
                  key={note.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {note.subject} · {note.chapterName}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {note.topicName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(note.id);
                      setActiveRoute(
                        note.subject === 'Physics'
                          ? 'physics-notes'
                          : note.subject === 'Chemistry'
                          ? 'chemistry-notes'
                          : 'mathematics-notes'
                      );
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                  >
                    Read Note
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-slate-500" />
              Selected Educational Resources ({sources.length})
            </h2>
            <button
              type="button"
              onClick={() => setActiveRoute('youtube-sources')}
              className="text-xs text-sky-700 dark:text-sky-400 hover:underline"
            >
              Manage Sources
            </button>
          </div>
          {sources.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <Layers className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No YouTube channels, playlists, or courses added yet. Add your
                preferred channels for Physics, Chemistry, and Mathematics.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {sources.slice(0, 6).map((src) => (
                <li
                  key={src.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {src.subject} · {src.kind}
                      {src.videos.length > 0 && ` · ${src.videos.length} videos`}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {src.title}
                    </div>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline shrink-0"
                  >
                    Open <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Quick Workflow Guide */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-slate-500" />
          Daily Automated Workflow Checklist
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              01. Load Syllabus
            </div>
            <p>
              Upload your official JEE Main syllabus PDF in My Syllabus (or
              import the reference structure).
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              02. Upload PDFs & Channels
            </div>
            <p>
              Add formula sheets/notes in PDF Library and your trusted YouTube
              channels in YouTube Sources.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              03. Generate Daily Plan & Notes
            </div>
            <p>
              Configure your AI provider key in memory, build today&apos;s plan,
              and batch-generate all subjects.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1">
              <CheckSquare className="w-3.5 h-3.5" />
              04. Export & Revise
            </div>
            <p>
              Export Markdown to Apple Notes via macOS Shortcuts and review
              weak topics in Revision Planner.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
