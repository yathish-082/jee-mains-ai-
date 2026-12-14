export type Subject = 'Physics' | 'Chemistry' | 'Mathematics';

export type ChemistryBranch =
  | 'Physical Chemistry'
  | 'Inorganic Chemistry'
  | 'Organic Chemistry';

export type TopicStatus =
  | 'not_started'
  | 'learning'
  | 'completed'
  | 'needs_revision'
  | 'difficult'
  | 'mastered';

export type DifficultyLevel = 'Foundation' | 'JEE Main Standard' | 'Advanced Stretch';

export type NavRoute =
  | 'dashboard'
  | 'syllabus'
  | 'pdf-library'
  | 'youtube-sources'
  | 'daily-planner'
  | 'ai-generator'
  | 'physics-notes'
  | 'chemistry-notes'
  | 'mathematics-notes'
  | 'practice-questions'
  | 'revision-planner'
  | 'apple-notes'
  | 'automation-settings';

export interface SyllabusTopic {
  id: string;
  name: string;
  completed: boolean;
  status: TopicStatus;
  difficulty: DifficultyLevel;
  prerequisites: string[];
  notesGeneratedCount: number;
  lastStudiedAt?: string;
}

export interface SyllabusChapter {
  id: string;
  subject: Subject;
  branch?: ChemistryBranch;
  unitNumber: number;
  name: string;
  topics: SyllabusTopic[];
}

export interface SyllabusState {
  isLoaded: boolean;
  sourceType: 'none' | 'uploaded_pdf' | 'official_reference' | 'manual';
  sourceFileName?: string;
  loadedAt?: string;
  rawExtractedText?: string;
  chapters: SyllabusChapter[];
}

export interface PdfPageText {
  pageNumber: number;
  text: string;
  charCount: number;
}

export interface PdfExtractedSnippet {
  id: string;
  type: 'heading' | 'definition' | 'formula' | 'concept';
  content: string;
  pageNumber: number;
}

export interface PdfDocumentRecord {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  uploadedAt: string;
  pageCount: number;
  pages: PdfPageText[];
  fullText: string;
  isLikelyScanned: boolean;
  parseError?: string;
  assignedSubject: Subject | 'Unassigned';
  assignedChapterId?: string;
  assignedChapterName?: string;
  snippets: PdfExtractedSnippet[];
  syllabusMatchScore: number;
  matchedTopics: string[];
}

export type ResourceSourceKind =
  | 'channel'
  | 'playlist'
  | 'video'
  | 'course'
  | 'website';

export interface YouTubeVideoItem {
  id: string;
  title: string;
  channelName: string;
  thumbnailUrl?: string;
  duration?: string;
  publishedAt?: string;
  description: string;
  url: string;
  transcriptAvailable: boolean;
  transcriptNote: string;
}

export interface EducationalSource {
  id: string;
  subject: Subject;
  kind: ResourceSourceKind;
  title: string;
  url: string;
  description: string;
  chapterId?: string;
  chapterName?: string;
  topicTags: string[];
  isPreferred: boolean;
  videos: YouTubeVideoItem[];
  lastFetchedAt?: string;
  fetchError?: string;
}

export type AIProviderId = 'gemini' | 'openai' | 'anthropic';

export type ConnectionState = 'untested' | 'testing' | 'connected' | 'error';

export interface AIProviderSettings {
  activeProvider: AIProviderId;
  gemini: {
    apiKey: string;
    model: string;
    customModel: string;
    status: ConnectionState;
    statusMessage?: string;
    lastTestedAt?: string;
  };
  openai: {
    apiKey: string;
    model: string;
    customModel: string;
    status: ConnectionState;
    statusMessage?: string;
    lastTestedAt?: string;
  };
  anthropic: {
    apiKey: string;
    model: string;
    customModel: string;
    status: ConnectionState;
    statusMessage?: string;
    lastTestedAt?: string;
  };
}

export interface PlannerConfig {
  targetExamDate: string; // YYYY-MM-DD
  dailyStudyHours: number;
  topicsPerDay: number;
  subjectPriority: Record<Subject, number>; // 1 (High), 2 (Medium), 3 (Normal)
  preferredDifficulty: DifficultyLevel;
  weeklyRevisionDay:
    | 'Sunday'
    | 'Monday'
    | 'Tuesday'
    | 'Wednesday'
    | 'Thursday'
    | 'Friday'
    | 'Saturday';
  practiceQuestionTarget: number;
}

export interface DailyPlanSlot {
  id: string;
  subject: Subject;
  chapterId: string;
  chapterName: string;
  topicId: string;
  topicName: string;
  isRevision: boolean;
  estimatedMinutes: number;
  matchedPdfRefs: Array<{ fileName: string; pages: number[] }>;
  matchedSources: Array<{ title: string; url: string; kind: ResourceSourceKind }>;
  rationale: string;
}

export interface DailyStudyPlan {
  date: string; // YYYY-MM-DD
  generatedAt: string;
  daysRemaining: number;
  isWeeklyRevisionDay: boolean;
  practiceTarget: number;
  slots: DailyPlanSlot[];
  warnings: string[];
}

export interface NoteDefinitionItem {
  term: string;
  statement: string;
  conditions: string;
  category: 'Definition' | 'Law' | 'Principle' | 'Condition';
}

export interface NoteFormulaItem {
  name: string;
  latex: string;
  symbols: Array<{ symbol: string; meaning: string; unit: string }>;
  conditionsOfApplication: string;
  derivationSummary: string;
  commonMistake: string;
  exampleApplication: string;
}

export interface NoteSolvedExample {
  level: 'Basic' | 'Intermediate' | 'JEE Main-Level';
  problem: string;
  solutionSteps: string[];
  alternativeMethod?: string;
  finalAnswer: string;
}

export interface PracticeQuestion {
  id: string;
  subject: Subject;
  chapterName: string;
  topicName: string;
  difficulty: 'Basic' | 'Intermediate' | 'JEE Main-Level';
  questionType: 'MCQ' | 'Numerical';
  questionText: string;
  options?: string[];
  correctAnswer: string;
  solutionSteps: string[];
  conceptTested: string;
  isAiGenerated: true;
  userSelectedAnswer?: string;
  isChecked?: boolean;
}

export interface NoteSourceReference {
  kind: 'pdf' | 'youtube' | 'course' | 'website';
  label: string;
  detail: string;
  url?: string;
  accessStatus: 'accessed_in_memory' | 'metadata_fetched' | 'identified_resource_only';
}

export interface GeneratedTopicNote {
  id: string;
  date: string;
  subject: Subject;
  chapterId: string;
  chapterName: string;
  topicId: string;
  topicName: string;
  providerUsed: AIProviderId;
  modelUsed: string;
  generatedAt: string;
  uncertaintyWarnings: string[];
  // Section A
  introduction: {
    whyImportant: string;
    prerequisites: string[];
  };
  // Section B
  conceptExplanationMarkdown: string;
  // Section C
  definitions: NoteDefinitionItem[];
  // Section D
  formulas: NoteFormulaItem[];
  // Section E
  jeeMainPoints: {
    frequentlyTestedConcepts: string[];
    importantExceptions: string[];
    commonTraps: string[];
    conceptualDifferencesTable: Array<{
      aspect: string;
      conceptA: string;
      conceptB: string;
    }>;
    highValueFormulas: string[];
    frequentlyConfusedConcepts: string[];
  };
  // Section F
  solvedExamples: NoteSolvedExample[];
  // Section G
  quickRevision: {
    formulaSheetMarkdown: string;
    onePageSummary: string;
    importantFacts: string[];
    memoryTechniques: string[];
    shortcutsWithConditions: Array<{ shortcut: string; validWhen: string }>;
  };
  // Section H
  practiceQuestions: PracticeQuestion[];
  // Section I
  sourceReferences: NoteSourceReference[];
  rawMarkdown: string;
}

export interface RevisionRecord {
  topicId: string;
  subject: Subject;
  chapterName: string;
  topicName: string;
  status: TopicStatus;
  firstRevisionDone: boolean;
  firstRevisionDue?: string;
  secondRevisionDone: boolean;
  secondRevisionDue?: string;
  thirdRevisionDone: boolean;
  thirdRevisionDue?: string;
  finalRevisionDone: boolean;
  finalRevisionDue?: string;
  lastReviewedAt?: string;
}

export interface AutomationConfig {
  preferredTime: string; // HH:mm
  includedSubjects: Record<Subject, boolean>;
  topicsPerSubject: number;
  includePracticeQuestions: boolean;
  includeRevisionNotes: boolean;
  selectedSourceIds: string[];
}

export interface DailyReport {
  date: string;
  generatedAt: string;
  physicsTopicsGenerated: string[];
  chemistryTopicsGenerated: string[];
  mathematicsTopicsGenerated: string[];
  conceptsCoveredCount: number;
  formulasExtractedCount: number;
  questionsGeneratedCount: number;
  sourcesAccessed: string[];
  sourcesUnavailable: string[];
  exportedToMarkdownCount: number;
  remainingTopicsCount: number;
}

export interface ExportableWorkspaceSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  notice: 'API keys are intentionally excluded from this export for security.';
  syllabus: SyllabusState;
  plannerConfig: PlannerConfig;
  automationConfig: AutomationConfig;
  sources: EducationalSource[];
  revisionRecords: RevisionRecord[];
  generatedNotes: GeneratedTopicNote[];
  reports: DailyReport[];
}
