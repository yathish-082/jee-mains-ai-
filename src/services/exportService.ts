import {
  AIProviderId,
  AutomationConfig,
  DailyReport,
  EducationalSource,
  ExportableWorkspaceSnapshot,
  GeneratedTopicNote,
  PlannerConfig,
  RevisionRecord,
  Subject,
  SyllabusState,
} from '../types/jee';

export function buildAppleNotesHierarchyMarkdown(
  note: GeneratedTopicNote
): string {
  const subjectFolder = note.subject.toUpperCase();
  const isChem = note.subject === 'Chemistry';
  const sectionsHeader = isChem
    ? 'Daily Topic Notes · Formula Sheets · Reactions · Practice Questions'
    : 'Daily Topic Notes · Formula Sheets · Practice Questions';

  return [
    `> **Apple Notes Path:** JEE MAIN PREPARATION / ${subjectFolder} / ${note.chapterName}`,
    `> **Sections:** ${sectionsHeader}`,
    `> **Study Date:** ${note.date}`,
    '',
    note.rawMarkdown,
  ].join('\n');
}

export function buildSubjectBundleMarkdown(
  subject: Subject,
  notes: GeneratedTopicNote[]
): string {
  const subjectNotes = notes.filter((n) => n.subject === subject);
  if (subjectNotes.length === 0) {
    throw new Error(`No generated ${subject} notes are available to export.`);
  }

  const header = [
    `# JEE MAIN PREPARATION — ${subject.toUpperCase()}`,
    `Exported on ${new Date().toISOString().slice(0, 10)} · ${subjectNotes.length} topic note(s)`,
    '',
    '---',
    '',
  ].join('\n');

  const body = subjectNotes
    .map((n) => buildAppleNotesHierarchyMarkdown(n))
    .join('\n\n---\n\n');

  return header + body;
}

export function buildAllSubjectsBundleMarkdown(
  notes: GeneratedTopicNote[]
): string {
  if (notes.length === 0) {
    throw new Error('No generated notes exist in memory yet.');
  }
  const subjects: Subject[] = ['Physics', 'Chemistry', 'Mathematics'];
  const parts: string[] = [
    `# JEE MAIN PREPARATION — COMPLETE DAILY NOTES BUNDLE`,
    `Exported on ${new Date().toISOString().slice(0, 10)} · Total Notes: ${notes.length}`,
    '',
  ];

  for (const subj of subjects) {
    const subjNotes = notes.filter((n) => n.subject === subj);
    if (subjNotes.length === 0) continue;
    parts.push(`# ${subj.toUpperCase()}`);
    parts.push('');
    subjNotes.forEach((n) => {
      parts.push(buildAppleNotesHierarchyMarkdown(n));
      parts.push('\n---\n');
    });
  }

  return parts.join('\n');
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/markdown;charset=utf-8'
): void {
  if (!content || !content.trim()) {
    throw new Error('Cannot export an empty document.');
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (!text || !text.trim()) {
    throw new Error('Nothing to copy to clipboard.');
  }
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    throw new Error(
      'Clipboard API is unavailable in this browser context. Use Download Markdown instead.'
    );
  }
  await navigator.clipboard.writeText(text);
}

export function buildWorkspaceSnapshotJson(params: {
  syllabus: SyllabusState;
  plannerConfig: PlannerConfig;
  automationConfig: AutomationConfig;
  sources: EducationalSource[];
  revisionRecords: RevisionRecord[];
  generatedNotes: GeneratedTopicNote[];
  reports: DailyReport[];
}): string {
  // Strictly excludes AI and YouTube API keys!
  const snapshot: ExportableWorkspaceSnapshot = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    notice: 'API keys are intentionally excluded from this export for security.',
    syllabus: params.syllabus,
    plannerConfig: params.plannerConfig,
    automationConfig: params.automationConfig,
    sources: params.sources,
    revisionRecords: params.revisionRecords,
    generatedNotes: params.generatedNotes,
    reports: params.reports,
  };
  return JSON.stringify(snapshot, null, 2);
}

export function buildShortcutScheduleManifest(params: {
  provider: AIProviderId;
  model: string;
  automationConfig: AutomationConfig;
  syllabus: SyllabusState;
  sources: EducationalSource[];
}): string {
  const pendingTopics: Array<{
    subject: Subject;
    chapter: string;
    topic: string;
    sources: string[];
  }> = [];

  const subjects: Subject[] = (['Physics', 'Chemistry', 'Mathematics'] as Subject[]).filter(
    (s) => params.automationConfig.includedSubjects[s]
  );

  for (const subj of subjects) {
    const pending = params.syllabus.chapters
      .filter((c) => c.subject === subj)
      .flatMap((c) =>
        c.topics
          .filter((t) => !t.completed && t.status !== 'mastered')
          .map((t) => ({
            subject: subj,
            chapter: c.name,
            topic: t.name,
            sources: params.sources
              .filter((src) => src.subject === subj)
              .slice(0, 3)
              .map((src) => `${src.title} (${src.url})`),
          }))
      )
      .slice(0, 15);
    pendingTopics.push(...pending);
  }

  return JSON.stringify(
    {
      purpose:
        'macOS Shortcuts Daily JEE Main Automation Schedule (No API keys included)',
      generatedAt: new Date().toISOString(),
      preferredRunTime: params.automationConfig.preferredTime,
      aiProvider: params.provider,
      model: params.model,
      topicsPerSubject: params.automationConfig.topicsPerSubject,
      includePracticeQuestions: params.automationConfig.includePracticeQuestions,
      includeRevisionNotes: params.automationConfig.includeRevisionNotes,
      appleNotesRootFolder: 'JEE MAIN PREPARATION',
      upcomingTopicQueue: pendingTopics,
    },
    null,
    2
  );
}

export function tryOpenAppleNotesShortcut(shortcutName: string, noteTitle: string, markdown: string): {
  launchedUrl: string;
  note: string;
} {
  const encodedName = encodeURIComponent(shortcutName);
  const encodedInput = encodeURIComponent(
    `${noteTitle}\n\n${markdown.slice(0, 12000)}`
  );
  const launchedUrl = `shortcuts://run-shortcut?name=${encodedName}&input=text&text=${encodedInput}`;
  window.location.href = launchedUrl;
  return {
    launchedUrl,
    note: 'Triggered macOS shortcuts:// URL scheme. Requires the matching Shortcut to be installed in Apple Shortcuts on macOS/iOS.',
  };
}
