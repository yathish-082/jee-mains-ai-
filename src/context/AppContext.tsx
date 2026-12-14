import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildOfficialJeeMainChapters } from '../data/officialJeeStructure';
import {
  generateTopicNotesWithAI,
  PROVIDER_MODELS,
  resolveSelectedModel,
  testProviderConnection,
} from '../services/aiService';
import { buildWorkspaceSnapshotJson } from '../services/exportService';
import {
  buildPdfDocumentRecord,
  detectSubjectAndChapterMatch,
  extractPdfTextFromFile,
  parseSyllabusPdfText,
} from '../services/pdfService';
import {
  addDaysIso,
  buildRevisionRecordForTopic,
  generateDailyStudyPlan,
  getTodayIsoDate,
} from '../services/plannerService';
import {
  fetchYouTubeMetadataForSource,
  inferSourceKindFromUrl,
} from '../services/youtubeService';
import {
  AIProviderId,
  AIProviderSettings,
  AutomationConfig,
  DailyPlanSlot,
  DailyReport,
  DailyStudyPlan,
  DifficultyLevel,
  EducationalSource,
  ExportableWorkspaceSnapshot,
  GeneratedTopicNote,
  NavRoute,
  PdfDocumentRecord,
  PlannerConfig,
  RevisionRecord,
  Subject,
  SyllabusChapter,
  SyllabusState,
  TopicStatus,
} from '../types/jee';

interface GenerationProgressState {
  isRunning: boolean;
  currentSlotLabel: string;
  completedCount: number;
  totalCount: number;
  lastError?: string;
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;

  // Syllabus
  syllabus: SyllabusState;
  uploadSyllabusPdf: (file: File) => Promise<{
    isLikelyScanned: boolean;
    chaptersFound: number;
  }>;
  importOfficialJeeReference: () => void;
  clearSyllabus: () => void;
  addChapter: (subject: Subject, name: string, branch?: SyllabusChapter['branch']) => void;
  removeChapter: (chapterId: string) => void;
  addTopic: (chapterId: string, topicName: string, difficulty?: DifficultyLevel) => void;
  updateTopicName: (chapterId: string, topicId: string, newName: string) => void;
  removeTopic: (chapterId: string, topicId: string) => void;
  toggleTopicCompleted: (chapterId: string, topicId: string) => void;
  updateTopicStatus: (
    chapterId: string,
    topicId: string,
    status: TopicStatus
  ) => void;

  // PDF Library
  pdfs: PdfDocumentRecord[];
  uploadPersonalPdfs: (files: FileList | File[]) => Promise<{
    added: number;
    errors: string[];
  }>;
  reassignPdfChapter: (
    pdfId: string,
    subject: Subject | 'Unassigned',
    chapterId?: string
  ) => void;
  removePdf: (pdfId: string) => void;

  // YouTube & Educational Sources
  youtubeApiKey: string;
  setYoutubeApiKey: (key: string) => void;
  sources: EducationalSource[];
  addSource: (
    source: Omit<EducationalSource, 'id' | 'videos'>
  ) => void;
  updateSource: (
    id: string,
    patch: Partial<EducationalSource>
  ) => void;
  removeSource: (id: string) => void;
  fetchSourceMetadata: (sourceId: string) => Promise<void>;

  // AI Provider Settings
  aiSettings: AIProviderSettings;
  setActiveProvider: (provider: AIProviderId) => void;
  updateProviderConfig: (
    provider: AIProviderId,
    patch: Partial<AIProviderSettings['gemini']>
  ) => void;
  runConnectionTest: (provider: AIProviderId) => Promise<void>;

  // Daily Study Planner
  plannerConfig: PlannerConfig;
  updatePlannerConfig: (patch: Partial<PlannerConfig>) => void;
  dailyPlan: DailyStudyPlan | null;
  regenerateDailyPlan: () => DailyStudyPlan;

  // AI Notes & Generation
  generatedNotes: GeneratedTopicNote[];
  selectedNoteId: string | null;
  setSelectedNoteId: (id: string | null) => void;
  generationProgress: GenerationProgressState;
  generateNotesForPlan: (subjectsFilter?: Subject[]) => Promise<void>;
  generateSingleTopicNote: (slot: DailyPlanSlot) => Promise<void>;
  regenerateNoteById: (noteId: string) => Promise<void>;
  answerPracticeQuestion: (
    noteId: string,
    questionId: string,
    selectedAnswer: string,
    checked?: boolean
  ) => void;

  // Revision System
  revisionRecords: RevisionRecord[];
  toggleRevisionMilestone: (
    topicId: string,
    milestone:
      | 'firstRevisionDone'
      | 'secondRevisionDone'
      | 'thirdRevisionDone'
      | 'finalRevisionDone'
  ) => void;
  updateRevisionStatus: (topicId: string, status: TopicStatus) => void;

  // Automation & Reports
  automationConfig: AutomationConfig;
  updateAutomationConfig: (patch: Partial<AutomationConfig>) => void;
  reports: DailyReport[];
  recordMarkdownExportCount: (count: number) => void;

  // Snapshot Export / Import (Key-free)
  exportWorkspaceSnapshot: () => string;
  importWorkspaceSnapshot: (rawJson: string) => void;
  hasUnsavedInMemoryData: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');

  const [syllabus, setSyllabus] = useState<SyllabusState>({
    isLoaded: false,
    sourceType: 'none',
    chapters: [],
  });

  const [pdfs, setPdfs] = useState<PdfDocumentRecord[]>([]);
  const [youtubeApiKey, setYoutubeApiKey] = useState<string>('');
  const [sources, setSources] = useState<EducationalSource[]>([]);

  const [aiSettings, setAiSettings] = useState<AIProviderSettings>({
    activeProvider: 'gemini',
    gemini: {
      apiKey: '',
      model: PROVIDER_MODELS.gemini[0].id,
      customModel: '',
      status: 'untested',
    },
    openai: {
      apiKey: '',
      model: PROVIDER_MODELS.openai[0].id,
      customModel: '',
      status: 'untested',
    },
    anthropic: {
      apiKey: '',
      model: PROVIDER_MODELS.anthropic[0].id,
      customModel: '',
      status: 'untested',
    },
  });

  const defaultExamDate = useMemo(
    () => addDaysIso(getTodayIsoDate(), 120),
    []
  );

  const [plannerConfig, setPlannerConfig] = useState<PlannerConfig>({
    targetExamDate: defaultExamDate,
    dailyStudyHours: 6,
    topicsPerDay: 4,
    subjectPriority: {
      Physics: 1,
      Chemistry: 2,
      Mathematics: 1,
    },
    preferredDifficulty: 'JEE Main Standard',
    weeklyRevisionDay: 'Sunday',
    practiceQuestionTarget: 30,
  });

  const [dailyPlan, setDailyPlan] = useState<DailyStudyPlan | null>(null);
  const [generatedNotes, setGeneratedNotes] = useState<GeneratedTopicNote[]>(
    []
  );
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] =
    useState<GenerationProgressState>({
      isRunning: false,
      currentSlotLabel: '',
      completedCount: 0,
      totalCount: 0,
    });

  const [revisionRecords, setRevisionRecords] = useState<RevisionRecord[]>([]);

  const [automationConfig, setAutomationConfig] = useState<AutomationConfig>({
    preferredTime: '06:30',
    includedSubjects: {
      Physics: true,
      Chemistry: true,
      Mathematics: true,
    },
    topicsPerSubject: 1,
    includePracticeQuestions: true,
    includeRevisionNotes: true,
    selectedSourceIds: [],
  });

  const [reports, setReports] = useState<DailyReport[]>([]);

  // Sync light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const hasUnsavedInMemoryData =
    syllabus.isLoaded ||
    pdfs.length > 0 ||
    sources.length > 0 ||
    generatedNotes.length > 0;

  // Warn before browser refresh/close if in-memory study data exists
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!hasUnsavedInMemoryData) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedInMemoryData]);

  const toggleTheme = () =>
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const syncRevisionRecord = (
    chapter: SyllabusChapter,
    topicId: string,
    newStatus: TopicStatus
  ) => {
    const topic = chapter.topics.find((t) => t.id === topicId);
    if (!topic) return;

    setRevisionRecords((prev) => {
      const idx = prev.findIndex((r) => r.topicId === topicId);
      const shouldTrack = newStatus !== 'not_started';

      if (!shouldTrack) {
        return idx >= 0 ? prev.filter((r) => r.topicId !== topicId) : prev;
      }

      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          status: newStatus,
          lastReviewedAt: new Date().toISOString(),
        };
        return updated;
      }

      return [
        ...prev,
        buildRevisionRecordForTopic(
          { ...topic, status: newStatus, lastStudiedAt: new Date().toISOString() },
          chapter.subject,
          chapter.name,
          plannerConfig.targetExamDate
        ),
      ];
    });
  };

  const rematchPdfsToSyllabus = (chapters: SyllabusChapter[]) => {
    setPdfs((prev) =>
      prev.map((pdf) => {
        if (pdf.isLikelyScanned) return pdf;
        const match = detectSubjectAndChapterMatch(pdf.fullText, chapters);
        return {
          ...pdf,
          assignedSubject: match.subject,
          assignedChapterId: match.chapterId,
          assignedChapterName: match.chapterName,
          syllabusMatchScore: match.matchScore,
          matchedTopics: match.matchedTopics,
        };
      })
    );
  };

  const uploadSyllabusPdf = async (file: File) => {
    const extraction = await extractPdfTextFromFile(file);
    if (extraction.isLikelyScanned) {
      setSyllabus({
        isLoaded: false,
        sourceType: 'none',
        sourceFileName: file.name,
        rawExtractedText: extraction.fullText,
        chapters: [],
      });
      return { isLikelyScanned: true, chaptersFound: 0 };
    }

    const parsedChapters = parseSyllabusPdfText(extraction.fullText);
    setSyllabus({
      isLoaded: parsedChapters.length > 0,
      sourceType: parsedChapters.length > 0 ? 'uploaded_pdf' : 'none',
      sourceFileName: file.name,
      loadedAt: new Date().toISOString(),
      rawExtractedText: extraction.fullText,
      chapters: parsedChapters,
    });
    if (parsedChapters.length > 0) {
      rematchPdfsToSyllabus(parsedChapters);
    }
    return { isLikelyScanned: false, chaptersFound: parsedChapters.length };
  };

  const importOfficialJeeReference = () => {
    const chapters = buildOfficialJeeMainChapters();
    setSyllabus({
      isLoaded: true,
      sourceType: 'official_reference',
      sourceFileName: 'Official JEE Main Reference Syllabus',
      loadedAt: new Date().toISOString(),
      chapters,
    });
    rematchPdfsToSyllabus(chapters);
  };

  const clearSyllabus = () => {
    setSyllabus({
      isLoaded: false,
      sourceType: 'none',
      chapters: [],
    });
    setDailyPlan(null);
  };

  const addChapter = (
    subject: Subject,
    name: string,
    branch?: SyllabusChapter['branch']
  ) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSyllabus((prev) => {
      const sameSubj = prev.chapters.filter((c) => c.subject === subject);
      const nextUnit =
        sameSubj.reduce((m, c) => Math.max(m, c.unitNumber), 0) + 1;
      const newChapter: SyllabusChapter = {
        id: `manual-${subject.toLowerCase().slice(0, 4)}-${Date.now()}`,
        subject,
        branch: subject === 'Chemistry' ? branch ?? 'Physical Chemistry' : undefined,
        unitNumber: nextUnit,
        name: trimmed,
        topics: [],
      };
      return {
        ...prev,
        isLoaded: true,
        sourceType: prev.sourceType === 'none' ? 'manual' : prev.sourceType,
        chapters: [...prev.chapters, newChapter],
      };
    });
  };

  const removeChapter = (chapterId: string) => {
    setSyllabus((prev) => {
      const next = prev.chapters.filter((c) => c.id !== chapterId);
      return {
        ...prev,
        isLoaded: next.length > 0,
        sourceType: next.length === 0 ? 'none' : prev.sourceType,
        chapters: next,
      };
    });
  };

  const addTopic = (
    chapterId: string,
    topicName: string,
    difficulty: DifficultyLevel = 'JEE Main Standard'
  ) => {
    const trimmed = topicName.trim();
    if (!trimmed) return;
    setSyllabus((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch) =>
        ch.id !== chapterId
          ? ch
          : {
              ...ch,
              topics: [
                ...ch.topics,
                {
                  id: `${chapterId}-t-${Date.now()}`,
                  name: trimmed,
                  completed: false,
                  status: 'not_started',
                  difficulty,
                  prerequisites: [],
                  notesGeneratedCount: 0,
                },
              ],
            }
      ),
    }));
  };

  const updateTopicName = (
    chapterId: string,
    topicId: string,
    newName: string
  ) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSyllabus((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch) =>
        ch.id !== chapterId
          ? ch
          : {
              ...ch,
              topics: ch.topics.map((t) =>
                t.id === topicId ? { ...t, name: trimmed } : t
              ),
            }
      ),
    }));
  };

  const removeTopic = (chapterId: string, topicId: string) => {
    setSyllabus((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch) =>
        ch.id !== chapterId
          ? ch
          : { ...ch, topics: ch.topics.filter((t) => t.id !== topicId) }
      ),
    }));
    setRevisionRecords((prev) => prev.filter((r) => r.topicId !== topicId));
  };

  const toggleTopicCompleted = (chapterId: string, topicId: string) => {
    setSyllabus((prev) => {
      const targetChapter = prev.chapters.find((c) => c.id === chapterId);
      const targetTopic = targetChapter?.topics.find((t) => t.id === topicId);
      if (!targetChapter || !targetTopic) return prev;
      const nextCompleted = !targetTopic.completed;
      const nextStatus: TopicStatus = nextCompleted
        ? 'completed'
        : 'not_started';
      syncRevisionRecord(targetChapter, topicId, nextStatus);

      return {
        ...prev,
        chapters: prev.chapters.map((ch) =>
          ch.id !== chapterId
            ? ch
            : {
                ...ch,
                topics: ch.topics.map((t) =>
                  t.id === topicId
                    ? {
                        ...t,
                        completed: nextCompleted,
                        status: nextStatus,
                        lastStudiedAt: nextCompleted
                          ? new Date().toISOString()
                          : t.lastStudiedAt,
                      }
                    : t
                ),
              }
        ),
      };
    });
  };

  const updateTopicStatus = (
    chapterId: string,
    topicId: string,
    status: TopicStatus
  ) => {
    setSyllabus((prev) => {
      const targetChapter = prev.chapters.find((c) => c.id === chapterId);
      if (targetChapter) {
        syncRevisionRecord(targetChapter, topicId, status);
      }
      return {
        ...prev,
        chapters: prev.chapters.map((ch) =>
          ch.id !== chapterId
            ? ch
            : {
                ...ch,
                topics: ch.topics.map((t) =>
                  t.id === topicId
                    ? {
                        ...t,
                        status,
                        completed:
                          status === 'completed' || status === 'mastered',
                        lastStudiedAt:
                          status !== 'not_started'
                            ? new Date().toISOString()
                            : t.lastStudiedAt,
                      }
                    : t
                ),
              }
        ),
      };
    });
  };

  const uploadPersonalPdfs = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    let added = 0;
    const errors: string[] = [];
    const newRecords: PdfDocumentRecord[] = [];

    for (const file of fileArray) {
      try {
        const extraction = await extractPdfTextFromFile(file);
        const record = buildPdfDocumentRecord(
          file,
          extraction,
          syllabus.chapters
        );
        newRecords.push(record);
        added += 1;
      } catch (err) {
        errors.push(
          err instanceof Error
            ? err.message
            : `Failed to process "${file.name}".`
        );
      }
    }

    if (newRecords.length > 0) {
      setPdfs((prev) => [...newRecords, ...prev]);
    }
    return { added, errors };
  };

  const reassignPdfChapter = (
    pdfId: string,
    subject: Subject | 'Unassigned',
    chapterId?: string
  ) => {
    const chapter = syllabus.chapters.find((c) => c.id === chapterId);
    setPdfs((prev) =>
      prev.map((p) =>
        p.id !== pdfId
          ? p
          : {
              ...p,
              assignedSubject: subject,
              assignedChapterId: chapter?.id,
              assignedChapterName: chapter?.name,
            }
      )
    );
  };

  const removePdf = (pdfId: string) => {
    setPdfs((prev) => prev.filter((p) => p.id !== pdfId));
  };

  const addSource = (source: Omit<EducationalSource, 'id' | 'videos'>) => {
    const id = `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const kind = source.kind || inferSourceKindFromUrl(source.url);
    setSources((prev) => [
      {
        ...source,
        id,
        kind,
        videos: [],
      },
      ...prev,
    ]);
  };

  const updateSource = (id: string, patch: Partial<EducationalSource>) => {
    setSources((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const removeSource = (id: string) => {
    setSources((prev) => prev.filter((s) => s.id !== id));
  };

  const fetchSourceMetadata = async (sourceId: string) => {
    const target = sources.find((s) => s.id === sourceId);
    if (!target) return;

    setSources((prev) =>
      prev.map((s) => (s.id === sourceId ? { ...s, fetchError: undefined } : s))
    );

    try {
      const videos = await fetchYouTubeMetadataForSource(
        target.url,
        youtubeApiKey
      );
      setSources((prev) =>
        prev.map((s) =>
          s.id === sourceId
            ? {
                ...s,
                videos,
                lastFetchedAt: new Date().toISOString(),
                fetchError: undefined,
              }
            : s
        )
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to load YouTube Data API metadata.';
      setSources((prev) =>
        prev.map((s) => (s.id === sourceId ? { ...s, fetchError: msg } : s))
      );
    }
  };

  const setActiveProvider = (provider: AIProviderId) => {
    setAiSettings((prev) => ({ ...prev, activeProvider: provider }));
  };

  const updateProviderConfig = (
    provider: AIProviderId,
    patch: Partial<AIProviderSettings['gemini']>
  ) => {
    setAiSettings((prev) => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        ...patch,
      },
    }));
  };

  const runConnectionTest = async (provider: AIProviderId) => {
    const cfg = aiSettings[provider];
    const model = resolveSelectedModel(aiSettings, provider);
    updateProviderConfig(provider, {
      status: 'testing',
      statusMessage: `Testing ${model}...`,
    });
    try {
      const msg = await testProviderConnection(provider, cfg.apiKey, model);
      updateProviderConfig(provider, {
        status: 'connected',
        statusMessage: msg,
        lastTestedAt: new Date().toISOString(),
      });
    } catch (err) {
      updateProviderConfig(provider, {
        status: 'error',
        statusMessage:
          err instanceof Error ? err.message : 'Connection test failed.',
        lastTestedAt: new Date().toISOString(),
      });
    }
  };

  const updatePlannerConfig = (patch: Partial<PlannerConfig>) => {
    setPlannerConfig((prev) => ({ ...prev, ...patch }));
  };

  const regenerateDailyPlan = () => {
    const plan = generateDailyStudyPlan({
      syllabus,
      config: plannerConfig,
      pdfs,
      sources,
      revisionRecords,
      includedSubjects: automationConfig.includedSubjects,
    });
    setDailyPlan(plan);
    return plan;
  };

  const updateReportForGeneratedNotes = (
    newlyGenerated: GeneratedTopicNote[],
    unavailableSources: string[]
  ) => {
    const today = getTodayIsoDate();
    const totalTopics = syllabus.chapters.reduce(
      (acc, c) => acc + c.topics.length,
      0
    );
    const completedTopics = syllabus.chapters.reduce(
      (acc, c) =>
        acc +
        c.topics.filter(
          (t) => t.completed || t.status === 'completed' || t.status === 'mastered'
        ).length,
      0
    );

    const accessed = Array.from(
      new Set(
        newlyGenerated.flatMap((n) =>
          n.sourceReferences
            .filter((r) => r.accessStatus !== 'identified_resource_only')
            .map((r) => r.label)
        )
      )
    );
    const identifiedOnly = Array.from(
      new Set([
        ...unavailableSources,
        ...newlyGenerated.flatMap((n) =>
          n.sourceReferences
            .filter((r) => r.accessStatus === 'identified_resource_only')
            .map((r) => `${r.label} (metadata not fetched)`)
        ),
      ])
    );

    const report: DailyReport = {
      date: today,
      generatedAt: new Date().toISOString(),
      physicsTopicsGenerated: newlyGenerated
        .filter((n) => n.subject === 'Physics')
        .map((n) => n.topicName),
      chemistryTopicsGenerated: newlyGenerated
        .filter((n) => n.subject === 'Chemistry')
        .map((n) => n.topicName),
      mathematicsTopicsGenerated: newlyGenerated
        .filter((n) => n.subject === 'Mathematics')
        .map((n) => n.topicName),
      conceptsCoveredCount: newlyGenerated.reduce(
        (acc, n) => acc + n.definitions.length + n.solvedExamples.length,
        0
      ),
      formulasExtractedCount: newlyGenerated.reduce(
        (acc, n) => acc + n.formulas.length,
        0
      ),
      questionsGeneratedCount: newlyGenerated.reduce(
        (acc, n) => acc + n.practiceQuestions.length,
        0
      ),
      sourcesAccessed: accessed,
      sourcesUnavailable: identifiedOnly,
      exportedToMarkdownCount: 0,
      remainingTopicsCount: Math.max(0, totalTopics - completedTopics),
    };

    setReports((prev) => [report, ...prev.filter((r) => r.date !== today)]);
  };

  const incrementTopicNoteCount = (chapterId: string, topicId: string) => {
    setSyllabus((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch) =>
        ch.id !== chapterId
          ? ch
          : {
              ...ch,
              topics: ch.topics.map((t) =>
                t.id === topicId
                  ? {
                      ...t,
                      notesGeneratedCount: t.notesGeneratedCount + 1,
                    }
                  : t
              ),
            }
      ),
    }));
  };

  const generateSingleTopicNote = async (slot: DailyPlanSlot) => {
    setGenerationProgress({
      isRunning: true,
      currentSlotLabel: `${slot.subject}: ${slot.topicName}`,
      completedCount: 0,
      totalCount: 1,
    });
    try {
      const note = await generateTopicNotesWithAI({
        settings: aiSettings,
        subject: slot.subject,
        chapterId: slot.chapterId,
        chapterName: slot.chapterName,
        topicId: slot.topicId,
        topicName: slot.topicName,
        date: getTodayIsoDate(),
        includePracticeQuestions: automationConfig.includePracticeQuestions,
        includeRevisionNotes: automationConfig.includeRevisionNotes,
        pdfs,
        sources,
      });

      setGeneratedNotes((prev) => {
        const next = [note, ...prev];
        updateReportForGeneratedNotes(
          next.filter((n) => n.date === getTodayIsoDate()),
          pdfs
            .filter((p) => p.isLikelyScanned)
            .map((p) => `${p.fileName} (scanned PDF without OCR)`)
        );
        return next;
      });
      setSelectedNoteId(note.id);
      incrementTopicNoteCount(slot.chapterId, slot.topicId);
      setGenerationProgress({
        isRunning: false,
        currentSlotLabel: 'Completed',
        completedCount: 1,
        totalCount: 1,
      });
    } catch (err) {
      setGenerationProgress({
        isRunning: false,
        currentSlotLabel: '',
        completedCount: 0,
        totalCount: 1,
        lastError:
          err instanceof Error ? err.message : 'Note generation failed.',
      });
      throw err;
    }
  };

  const generateNotesForPlan = async (subjectsFilter?: Subject[]) => {
    const activePlan = dailyPlan ?? regenerateDailyPlan();
    const targetSlots = activePlan.slots.filter(
      (s) => !subjectsFilter || subjectsFilter.includes(s.subject)
    );

    if (targetSlots.length === 0) {
      setGenerationProgress({
        isRunning: false,
        currentSlotLabel: '',
        completedCount: 0,
        totalCount: 0,
        lastError:
          'No scheduled topics match the selected subjects. Load a syllabus and generate a Daily Study Plan first.',
      });
      return;
    }

    setGenerationProgress({
      isRunning: true,
      currentSlotLabel: `Preparing ${targetSlots.length} topic(s)...`,
      completedCount: 0,
      totalCount: targetSlots.length,
    });

    const newlyCreated: GeneratedTopicNote[] = [];
    for (let i = 0; i < targetSlots.length; i++) {
      const slot = targetSlots[i];
      setGenerationProgress({
        isRunning: true,
        currentSlotLabel: `${slot.subject}: ${slot.topicName}`,
        completedCount: i,
        totalCount: targetSlots.length,
      });

      try {
        const note = await generateTopicNotesWithAI({
          settings: aiSettings,
          subject: slot.subject,
          chapterId: slot.chapterId,
          chapterName: slot.chapterName,
          topicId: slot.topicId,
          topicName: slot.topicName,
          date: getTodayIsoDate(),
          includePracticeQuestions: automationConfig.includePracticeQuestions,
          includeRevisionNotes: automationConfig.includeRevisionNotes,
          pdfs,
          sources,
        });
        newlyCreated.push(note);
        setGeneratedNotes((prev) => [note, ...prev]);
        setSelectedNoteId(note.id);
        incrementTopicNoteCount(slot.chapterId, slot.topicId);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'AI generation failed.';
        setGenerationProgress({
          isRunning: false,
          currentSlotLabel: '',
          completedCount: i,
          totalCount: targetSlots.length,
          lastError: `Stopped on "${slot.topicName}": ${message}`,
        });
        if (newlyCreated.length > 0) {
          updateReportForGeneratedNotes(
            newlyCreated,
            pdfs
              .filter((p) => p.isLikelyScanned)
              .map((p) => `${p.fileName} (scanned PDF without OCR)`)
          );
        }
        return;
      }
    }

    updateReportForGeneratedNotes(
      newlyCreated,
      pdfs
        .filter((p) => p.isLikelyScanned)
        .map((p) => `${p.fileName} (scanned PDF without OCR)`)
    );
    setGenerationProgress({
      isRunning: false,
      currentSlotLabel: 'Completed',
      completedCount: targetSlots.length,
      totalCount: targetSlots.length,
    });
  };

  const regenerateNoteById = async (noteId: string) => {
    const existing = generatedNotes.find((n) => n.id === noteId);
    if (!existing) return;

    await generateSingleTopicNote({
      id: `regen-${existing.topicId}`,
      subject: existing.subject,
      chapterId: existing.chapterId,
      chapterName: existing.chapterName,
      topicId: existing.topicId,
      topicName: existing.topicName,
      isRevision: false,
      estimatedMinutes: 60,
      matchedPdfRefs: [],
      matchedSources: [],
      rationale: 'Manual regeneration',
    });
  };

  const answerPracticeQuestion = (
    noteId: string,
    questionId: string,
    selectedAnswer: string,
    checked = true
  ) => {
    setGeneratedNotes((prev) =>
      prev.map((note) =>
        note.id !== noteId
          ? note
          : {
              ...note,
              practiceQuestions: note.practiceQuestions.map((q) =>
                q.id !== questionId
                  ? q
                  : {
                      ...q,
                      userSelectedAnswer: selectedAnswer,
                      isChecked: checked,
                    }
              ),
            }
      )
    );
  };

  const toggleRevisionMilestone = (
    topicId: string,
    milestone:
      | 'firstRevisionDone'
      | 'secondRevisionDone'
      | 'thirdRevisionDone'
      | 'finalRevisionDone'
  ) => {
    setRevisionRecords((prev) =>
      prev.map((r) =>
        r.topicId !== topicId
          ? r
          : {
              ...r,
              [milestone]: !r[milestone],
              lastReviewedAt: new Date().toISOString(),
            }
      )
    );
  };

  const updateRevisionStatus = (topicId: string, status: TopicStatus) => {
    const ch = syllabus.chapters.find((c) =>
      c.topics.some((t) => t.id === topicId)
    );
    if (ch) {
      updateTopicStatus(ch.id, topicId, status);
    } else {
      setRevisionRecords((prev) =>
        prev.map((r) => (r.topicId === topicId ? { ...r, status } : r))
      );
    }
  };

  const updateAutomationConfig = (patch: Partial<AutomationConfig>) => {
    setAutomationConfig((prev) => ({ ...prev, ...patch }));
  };

  const recordMarkdownExportCount = (count: number) => {
    const today = getTodayIsoDate();
    setReports((prev) => {
      const idx = prev.findIndex((r) => r.date === today);
      if (idx === -1) return prev;
      const updated = [...prev];
      updated[idx] = {
        ...updated[idx],
        exportedToMarkdownCount: updated[idx].exportedToMarkdownCount + count,
      };
      return updated;
    });
  };

  const exportWorkspaceSnapshot = () =>
    buildWorkspaceSnapshotJson({
      syllabus,
      plannerConfig,
      automationConfig,
      sources,
      revisionRecords,
      generatedNotes,
      reports,
    });

  const importWorkspaceSnapshot = (rawJson: string) => {
    const parsed = JSON.parse(rawJson) as ExportableWorkspaceSnapshot;
    if (!parsed || parsed.schemaVersion !== 1 || !parsed.syllabus) {
      throw new Error('Invalid JEE DAILY AI workspace snapshot JSON file.');
    }
    setSyllabus(parsed.syllabus);
    if (parsed.plannerConfig) setPlannerConfig(parsed.plannerConfig);
    if (parsed.automationConfig) setAutomationConfig(parsed.automationConfig);
    if (Array.isArray(parsed.sources)) setSources(parsed.sources);
    if (Array.isArray(parsed.revisionRecords))
      setRevisionRecords(parsed.revisionRecords);
    if (Array.isArray(parsed.generatedNotes))
      setGeneratedNotes(parsed.generatedNotes);
    if (Array.isArray(parsed.reports)) setReports(parsed.reports);
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        activeRoute,
        setActiveRoute,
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
        pdfs,
        uploadPersonalPdfs,
        reassignPdfChapter,
        removePdf,
        youtubeApiKey,
        setYoutubeApiKey,
        sources,
        addSource,
        updateSource,
        removeSource,
        fetchSourceMetadata,
        aiSettings,
        setActiveProvider,
        updateProviderConfig,
        runConnectionTest,
        plannerConfig,
        updatePlannerConfig,
        dailyPlan,
        regenerateDailyPlan,
        generatedNotes,
        selectedNoteId,
        setSelectedNoteId,
        generationProgress,
        generateNotesForPlan,
        generateSingleTopicNote,
        regenerateNoteById,
        answerPracticeQuestion,
        revisionRecords,
        toggleRevisionMilestone,
        updateRevisionStatus,
        automationConfig,
        updateAutomationConfig,
        reports,
        recordMarkdownExportCount,
        exportWorkspaceSnapshot,
        importWorkspaceSnapshot,
        hasUnsavedInMemoryData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return ctx;
}
