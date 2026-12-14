import React, { useState } from 'react';
import { Repeat } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTodayIsoDate } from '../services/plannerService';
import { Subject, TopicStatus } from '../types/jee';

export const RevisionPlannerView: React.FC = () => {
  const {
    revisionRecords,
    toggleRevisionMilestone,
    updateRevisionStatus,
    setActiveRoute,
  } = useApp();

  const [subjectFilter, setSubjectFilter] = useState<'All' | Subject>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'weak'>('all');
  const today = getTodayIsoDate();

  const weakTopics = revisionRecords.filter(
    (r) => r.status === 'difficult' || r.status === 'needs_revision'
  );

  const filtered = revisionRecords.filter((r) => {
    if (subjectFilter !== 'All' && r.subject !== subjectFilter) return false;
    if (
      statusFilter === 'weak' &&
      r.status !== 'difficult' &&
      r.status !== 'needs_revision'
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Spaced-Repetition Revision Planner
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Track 1st (+1d), 2nd (+4d), 3rd (+11d), and Final pre-exam revisions.
          Mastery is only recorded when you mark a topic explicitly—never
          assumed from generating or reading notes.
        </p>
      </header>

      {/* Weak-Topic Dashboard */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Topics in Revision Queue
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {revisionRecords.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-red-700 dark:text-red-400 font-medium">
            Weak / Difficult Topics
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {weakTopics.length}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            Mastered Topics
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {revisionRecords.filter((r) => r.status === 'mastered').length}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              statusFilter === 'all'
                ? 'bg-white dark:bg-slate-900 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All Tracked
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('weak')}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              statusFilter === 'weak'
                ? 'bg-white dark:bg-slate-900 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Weak &amp; Difficult ({weakTopics.length})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <Repeat className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            No Topics in Revision Queue Yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Update topic status (Learning, Completed, Needs Revision, Difficult,
            Mastered) in My Syllabus to start spaced-repetition tracking.
          </p>
          <button
            type="button"
            onClick={() => setActiveRoute('syllabus')}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            Open My Syllabus
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Subject &amp; Topic</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">1st Rev</th>
                <th className="px-4 py-3">2nd Rev</th>
                <th className="px-4 py-3">3rd Rev</th>
                <th className="px-4 py-3">Final Rev</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((rec) => {
                const isDue = (due?: string, done?: boolean) =>
                  Boolean(due && due <= today && !done);

                return (
                  <tr
                    key={rec.topicId}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {rec.topicName}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {rec.subject} · {rec.chapterName}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={rec.status}
                        onChange={(e) =>
                          updateRevisionStatus(
                            rec.topicId,
                            e.target.value as TopicStatus
                          )
                        }
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="not_started">Not started</option>
                        <option value="learning">Learning</option>
                        <option value="completed">Completed</option>
                        <option value="needs_revision">Needs revision</option>
                        <option value="difficult">Difficult</option>
                        <option value="mastered">Mastered</option>
                      </select>
                    </td>
                    {(
                      [
                        {
                          key: 'firstRevisionDone',
                          due: rec.firstRevisionDue,
                        },
                        {
                          key: 'secondRevisionDone',
                          due: rec.secondRevisionDue,
                        },
                        {
                          key: 'thirdRevisionDone',
                          due: rec.thirdRevisionDue,
                        },
                        {
                          key: 'finalRevisionDone',
                          due: rec.finalRevisionDue,
                        },
                      ] as const
                    ).map((m) => (
                      <td key={m.key} className="px-4 py-3 tabular-nums">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rec[m.key]}
                            onChange={() =>
                              toggleRevisionMilestone(rec.topicId, m.key)
                            }
                            className="rounded border-slate-300 dark:border-slate-700"
                          />
                          <span
                            className={
                              isDue(m.due, rec[m.key])
                                ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {m.due || '—'}
                          </span>
                        </label>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
