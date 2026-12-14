import {
  DailyPlanSlot,
  DailyStudyPlan,
  EducationalSource,
  PdfDocumentRecord,
  PlannerConfig,
  RevisionRecord,
  Subject,
  SyllabusChapter,
  SyllabusState,
  SyllabusTopic,
} from '../types/jee';

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeDaysRemaining(targetDate: string): number {
  const today = new Date(`${getTodayIsoDate()}T00:00:00`);
  const target = new Date(`${targetDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const diffMs = target.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function getDayName(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00`);
  return dt.toLocaleDateString('en-US', { weekday: 'long' });
}

function findMatchingPdfRefs(
  subject: Subject,
  chapterName: string,
  topicName: string,
  pdfs: PdfDocumentRecord[]
): Array<{ fileName: string; pages: number[] }> {
  const refs: Array<{ fileName: string; pages: number[] }> = [];
  const words = topicName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);

  for (const pdf of pdfs) {
    if (pdf.isLikelyScanned) continue;
    const matchesChapter = pdf.assignedChapterName === chapterName;
    const matchesSubject = pdf.assignedSubject === subject;
    const matchedPages = pdf.pages
      .filter((p) => {
        const lower = p.text.toLowerCase();
        return words.some((w) => lower.includes(w));
      })
      .map((p) => p.pageNumber)
      .slice(0, 4);

    if (matchesChapter || (matchesSubject && matchedPages.length > 0)) {
      refs.push({
        fileName: pdf.fileName,
        pages: matchedPages.length > 0 ? matchedPages : [1],
      });
    }
  }
  return refs;
}

function findMatchingSources(
  subject: Subject,
  chapterId: string,
  sources: EducationalSource[]
): Array<{ title: string; url: string; kind: EducationalSource['kind'] }> {
  return sources
    .filter((s) => s.subject === subject)
    .sort((a, b) => {
      const aScore = (a.chapterId === chapterId ? 2 : 0) + (a.isPreferred ? 1 : 0);
      const bScore = (b.chapterId === chapterId ? 2 : 0) + (b.isPreferred ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, 3)
    .map((s) => ({ title: s.title, url: s.url, kind: s.kind }));
}

function arePrerequisitesSatisfied(
  topic: SyllabusTopic,
  completedTopicNames: Set<string>
): boolean {
  if (!topic.prerequisites || topic.prerequisites.length === 0) return true;
  return topic.prerequisites.every((req) => completedTopicNames.has(req));
}

export function generateDailyStudyPlan(params: {
  syllabus: SyllabusState;
  config: PlannerConfig;
  pdfs: PdfDocumentRecord[];
  sources: EducationalSource[];
  revisionRecords: RevisionRecord[];
  includedSubjects?: Record<Subject, boolean>;
}): DailyStudyPlan {
  const today = getTodayIsoDate();
  const daysRemaining = computeDaysRemaining(params.config.targetExamDate);
  const isWeeklyRevisionDay = getDayName(today) === params.config.weeklyRevisionDay;
  const warnings: string[] = [];

  if (!params.syllabus.isLoaded || params.syllabus.chapters.length === 0) {
    return {
      date: today,
      generatedAt: new Date().toISOString(),
      daysRemaining,
      isWeeklyRevisionDay,
      practiceTarget: params.config.practiceQuestionTarget,
      slots: [],
      warnings: [
        'No syllabus is loaded yet. Upload your JEE Main syllabus PDF or import the official JEE Main structure in My Syllabus before generating a study plan.',
      ],
    };
  }

  const completedNames = new Set<string>();
  for (const ch of params.syllabus.chapters) {
    for (const t of ch.topics) {
      if (t.completed || t.status === 'completed' || t.status === 'mastered') {
        completedNames.add(t.name);
      }
    }
  }

  const subjects: Subject[] = ['Physics', 'Chemistry', 'Mathematics']
    .filter((s) => !params.includedSubjects || params.includedSubjects[s as Subject])
    .sort(
      (a, b) =>
        params.config.subjectPriority[a as Subject] -
        params.config.subjectPriority[b as Subject]
    ) as Subject[];

  if (subjects.length === 0) {
    return {
      date: today,
      generatedAt: new Date().toISOString(),
      daysRemaining,
      isWeeklyRevisionDay,
      practiceTarget: params.config.practiceQuestionTarget,
      slots: [],
      warnings: ['No subjects are enabled in your study configuration.'],
    };
  }

  const pickNextTopicForSubject = (
    subj: Subject,
    usedTopicIds: Set<string>
  ): { chapter: SyllabusChapter; topic: SyllabusTopic; rationale: string } | null => {
    const subjChapters = params.syllabus.chapters
      .filter((c) => c.subject === subj)
      .sort((a, b) => a.unitNumber - b.unitNumber);

    // Prefer in-progress / ready-prerequisite pending topics first
    const candidates: Array<{
      chapter: SyllabusChapter;
      topic: SyllabusTopic;
      score: number;
      rationale: string;
    }> = [];

    for (const ch of subjChapters) {
      for (const topic of ch.topics) {
        if (usedTopicIds.has(topic.id)) continue;
        if (
          topic.completed ||
          topic.status === 'completed' ||
          topic.status === 'mastered'
        ) {
          continue;
        }
        const prereqsOk = arePrerequisitesSatisfied(topic, completedNames);
        const hasPdf =
          findMatchingPdfRefs(subj, ch.name, topic.name, params.pdfs).length > 0;
        let score = 0;
        if (topic.status === 'learning') score += 12;
        if (prereqsOk) score += 10;
        if (hasPdf) score += 4;
        if (topic.difficulty === params.config.preferredDifficulty) score += 3;
        score -= ch.unitNumber * 0.1;

        const rationale = prereqsOk
          ? topic.status === 'learning'
            ? 'Continuing active topic'
            : 'Next pending syllabus topic (prerequisites met)'
          : 'Pending topic (prerequisite recommended first)';

        candidates.push({ chapter: ch, topic, score, rationale });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates[0];
    return {
      chapter: chosen.chapter,
      topic: chosen.topic,
      rationale: chosen.rationale,
    };
  };

  const slots: DailyPlanSlot[] = [];
  const usedIds = new Set<string>();
  const totalSlotsTarget = Math.max(subjects.length, params.config.topicsPerDay);
  const totalMinutes = Math.max(60, Math.round(params.config.dailyStudyHours * 60));

  // Distribute new topics across subjects
  let cursor = 0;
  let attempts = 0;
  while (slots.length < totalSlotsTarget && attempts < totalSlotsTarget * 3) {
    const subj = subjects[cursor % subjects.length];
    cursor += 1;
    attempts += 1;

    const picked = pickNextTopicForSubject(subj, usedIds);
    if (!picked) continue;

    usedIds.add(picked.topic.id);
    slots.push({
      id: `slot-${picked.topic.id}`,
      subject: subj,
      chapterId: picked.chapter.id,
      chapterName: picked.chapter.name,
      topicId: picked.topic.id,
      topicName: picked.topic.name,
      isRevision: false,
      estimatedMinutes: 0,
      matchedPdfRefs: findMatchingPdfRefs(
        subj,
        picked.chapter.name,
        picked.topic.name,
        params.pdfs
      ),
      matchedSources: findMatchingSources(subj, picked.chapter.id, params.sources),
      rationale: picked.rationale,
    });
  }

  // Pick a revision topic (needs_revision, difficult, or overdue spaced repetition)
  const revisionCandidates = params.revisionRecords
    .filter((r) => !usedIds.has(r.topicId))
    .map((r) => {
      let priority = 0;
      if (r.status === 'difficult') priority += 20;
      if (r.status === 'needs_revision') priority += 16;
      if (r.firstRevisionDue && r.firstRevisionDue <= today && !r.firstRevisionDone)
        priority += 14;
      if (r.secondRevisionDue && r.secondRevisionDue <= today && !r.secondRevisionDone)
        priority += 12;
      if (r.thirdRevisionDue && r.thirdRevisionDue <= today && !r.thirdRevisionDone)
        priority += 10;
      if (r.status === 'completed') priority += 4;
      return { rec: r, priority };
    })
    .filter((x) => x.priority > 0)
    .sort((a, b) => b.priority - a.priority);

  if (revisionCandidates.length > 0) {
    const rev = revisionCandidates[0].rec;
    const ch = params.syllabus.chapters.find(
      (c) => c.subject === rev.subject && c.name === rev.chapterName
    );
    slots.push({
      id: `rev-${rev.topicId}`,
      subject: rev.subject,
      chapterId: ch?.id ?? '',
      chapterName: rev.chapterName,
      topicId: rev.topicId,
      topicName: rev.topicName,
      isRevision: true,
      estimatedMinutes: 0,
      matchedPdfRefs: findMatchingPdfRefs(
        rev.subject,
        rev.chapterName,
        rev.topicName,
        params.pdfs
      ),
      matchedSources: ch
        ? findMatchingSources(rev.subject, ch.id, params.sources)
        : [],
      rationale:
        rev.status === 'difficult'
          ? 'Spaced-repetition revision: marked Difficult'
          : rev.status === 'needs_revision'
          ? 'Spaced-repetition revision: marked Needs Revision'
          : 'Due spaced-repetition review',
    });
  } else {
    warnings.push(
      'No completed or difficult topics are queued for revision yet. Mark studied topics in My Syllabus or Revision Planner to populate daily revision slots.'
    );
  }

  if (slots.length === 0) {
    warnings.push(
      'All topics in the selected subjects are already marked completed or mastered.'
    );
  } else {
    const perSlotMinutes = Math.max(30, Math.round(totalMinutes / slots.length));
    slots.forEach((s) => {
      s.estimatedMinutes = s.isRevision
        ? Math.max(25, Math.round(perSlotMinutes * 0.75))
        : perSlotMinutes;
    });
  }

  if (params.pdfs.some((p) => p.isLikelyScanned)) {
    warnings.push(
      'One or more uploaded PDFs appear scanned/image-only and cannot be read without OCR.'
    );
  }

  return {
    date: today,
    generatedAt: new Date().toISOString(),
    daysRemaining,
    isWeeklyRevisionDay,
    practiceTarget: params.config.practiceQuestionTarget,
    slots,
    warnings,
  };
}

export function buildRevisionRecordForTopic(
  topic: SyllabusTopic,
  subject: Subject,
  chapterName: string,
  targetExamDate: string
): RevisionRecord {
  const baseDate = topic.lastStudiedAt
    ? topic.lastStudiedAt.slice(0, 10)
    : getTodayIsoDate();
  const finalPreExam = addDaysIso(targetExamDate, -10);

  return {
    topicId: topic.id,
    subject,
    chapterName,
    topicName: topic.name,
    status: topic.status,
    firstRevisionDone: false,
    firstRevisionDue: addDaysIso(baseDate, 1),
    secondRevisionDone: false,
    secondRevisionDue: addDaysIso(baseDate, 4),
    thirdRevisionDone: false,
    thirdRevisionDue: addDaysIso(baseDate, 11),
    finalRevisionDone: false,
    finalRevisionDue: finalPreExam,
    lastReviewedAt: topic.lastStudiedAt,
  };
}
