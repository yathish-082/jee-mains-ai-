import {
  AIProviderId,
  AIProviderSettings,
  EducationalSource,
  GeneratedTopicNote,
  NoteSourceReference,
  PdfDocumentRecord,
  PracticeQuestion,
  Subject,
} from '../types/jee';

export interface ProviderModelOption {
  id: string;
  label: string;
  note: string;
}

export const PROVIDER_MODELS: Record<AIProviderId, ProviderModelOption[]> = {
  gemini: [
    {
      id: 'gemini-4-hydrogen',
      label: 'Gemini 4 Hydrogen',
      note: 'Fast & balanced default for daily study notes',
    },
    {
      id: 'gemini-4-neon',
      label: 'Gemini 4 Neon',
      note: 'Recommended for complex STEM, math & derivations',
    },
    {
      id: 'gemini-4-carbon',
      label: 'Gemini 4 Carbon',
      note: 'Deep reasoning for intricate proofs & multi-step problems',
    },
    {
      id: 'gemini-3.5-flash-lite',
      label: 'Gemini 3.5 Flash Lite',
      note: 'Low-latency lightweight generation',
    },
  ],
  openai: [
    {
      id: 'gpt-4.1',
      label: 'GPT-4.1',
      note: 'High-accuracy structured STEM & instruction following',
    },
    {
      id: 'gpt-4.1-mini',
      label: 'GPT-4.1 Mini',
      note: 'Fast cost-efficient daily study notes',
    },
    {
      id: 'gpt-4o',
      label: 'GPT-4o',
      note: 'General-purpose flagship model',
    },
    {
      id: 'o4-mini',
      label: 'o4-mini',
      note: 'Reasoning model for physics & math derivations',
    },
  ],
  anthropic: [
    {
      id: 'claude-sonnet-4-20250514',
      label: 'Claude Sonnet 4',
      note: 'Balanced accuracy & clear pedagogical explanations',
    },
    {
      id: 'claude-3-7-sonnet-20250219',
      label: 'Claude 3.7 Sonnet',
      note: 'Strong multi-step reasoning & structured output',
    },
    {
      id: 'claude-3-5-haiku-20241022',
      label: 'Claude 3.5 Haiku',
      note: 'Fast generation for quick summaries',
    },
  ],
};

export function resolveSelectedModel(
  settings: AIProviderSettings,
  provider: AIProviderId = settings.activeProvider
): string {
  const cfg = settings[provider];
  return cfg.customModel.trim() || cfg.model;
}

function classifyHttpError(
  provider: AIProviderId,
  status: number,
  detail: string
): Error {
  const providerName =
    provider === 'gemini'
      ? 'Google Gemini'
      : provider === 'openai'
      ? 'OpenAI'
      : 'Anthropic Claude';

  if (status === 401 || status === 403) {
    return new Error(
      `${providerName} authentication failed (HTTP ${status}). Verify your API key and permissions. ${detail}`
    );
  }
  if (status === 404) {
    return new Error(
      `${providerName} model not found (HTTP 404). Check the selected model identifier. ${detail}`
    );
  }
  if (status === 429) {
    return new Error(
      `${providerName} rate limit or quota exceeded (HTTP 429). Wait briefly or switch provider/tier. ${detail}`
    );
  }
  if (status >= 500) {
    return new Error(
      `${providerName} service error (HTTP ${status}). Retry shortly. ${detail}`
    );
  }
  return new Error(`${providerName} error (HTTP ${status}): ${detail}`);
}

async function callProviderRaw(
  provider: AIProviderId,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  expectJson: boolean
): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error(`No API key entered for ${provider}.`);
  }

  if (provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;
    const body: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    };
    if (expectJson) {
      body.generationConfig = { responseMimeType: 'application/json' };
    }

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new Error(
        `Network failure reaching Gemini API: ${
          err instanceof Error ? err.message : 'Connection blocked or offline.'
        }`
      );
    }

    if (!res.ok) {
      const text = await res.text();
      throw classifyHttpError('gemini', res.status, text.slice(0, 260));
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const out = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();
    if (!out) {
      throw new Error('Gemini returned an empty response payload.');
    }
    return out;
  }

  if (provider === 'openai') {
    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    };
    if (expectJson) {
      body.response_format = { type: 'json_object' };
    }

    let res: Response;
    try {
      res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new Error(
        `Network failure reaching OpenAI API: ${
          err instanceof Error ? err.message : 'Connection blocked or offline.'
        }`
      );
    }

    if (!res.ok) {
      const text = await res.text();
      throw classifyHttpError('openai', res.status, text.slice(0, 260));
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const out = data.choices?.[0]?.message?.content?.trim();
    if (!out) {
      throw new Error('OpenAI returned an empty completion.');
    }
    return out;
  }

  // Anthropic Claude (official browser CORS header for user-supplied keys)
  let res: Response;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
  } catch (err) {
    throw new Error(
      `Network failure reaching Anthropic API: ${
        err instanceof Error ? err.message : 'Connection blocked or offline.'
      }`
    );
  }

  if (!res.ok) {
    const text = await res.text();
    throw classifyHttpError('anthropic', res.status, text.slice(0, 260));
  }

  const data = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const out = data.content
    ?.filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('')
    .trim();
  if (!out) {
    throw new Error('Anthropic returned an empty message.');
  }
  return out;
}

export async function testProviderConnection(
  provider: AIProviderId,
  apiKey: string,
  model: string
): Promise<string> {
  const reply = await callProviderRaw(
    provider,
    apiKey,
    model,
    'Respond with exactly: OK',
    'Connection verification ping. Reply with OK.',
    false
  );
  return `Verified (${model}) — "${reply.slice(0, 32)}"`;
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function buildGroundedPdfContext(
  subject: Subject,
  chapterName: string,
  topicName: string,
  pdfs: PdfDocumentRecord[]
): {
  contextText: string;
  pdfRefs: NoteSourceReference[];
  scannedWarnings: string[];
} {
  const scannedWarnings: string[] = [];
  const relevantPdfs = pdfs.filter((pdf) => {
    if (pdf.isLikelyScanned) {
      if (
        pdf.assignedSubject === subject ||
        pdf.assignedSubject === 'Unassigned'
      ) {
        scannedWarnings.push(
          `Uploaded PDF "${pdf.fileName}" appears to be scanned/image-only and was NOT used as readable text.`
        );
      }
      return false;
    }
    if (pdf.assignedChapterName === chapterName) return true;
    if (pdf.assignedSubject === subject) return true;
    const lower = pdf.fullText.toLowerCase();
    const keywords = topicName
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);
    return keywords.some((kw) => lower.includes(kw));
  });

  if (relevantPdfs.length === 0) {
    return {
      contextText:
        'No readable personal PDF matched this chapter/topic in memory.',
      pdfRefs: [],
      scannedWarnings,
    };
  }

  const pdfRefs: NoteSourceReference[] = [];
  const chunks: string[] = [];
  const topicWords = topicName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);

  for (const pdf of relevantPdfs.slice(0, 4)) {
    const scoredPages = pdf.pages
      .map((p) => {
        const lower = p.text.toLowerCase();
        const hits = topicWords.reduce(
          (acc, w) => (lower.includes(w) ? acc + 1 : acc),
          0
        );
        return { page: p, hits };
      })
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 3);

    const pageNumbers = scoredPages.map((sp) => sp.page.pageNumber);
    pdfRefs.push({
      kind: 'pdf',
      label: pdf.fileName,
      detail: `Matched pages: ${pageNumbers.join(', ')} (${pdf.snippets.length} extracted snippets)`,
      accessStatus: 'accessed_in_memory',
    });

    chunks.push(
      `[PDF: ${pdf.fileName} | Pages: ${pageNumbers.join(', ')}]\n` +
        scoredPages
          .map((sp) => `Page ${sp.page.pageNumber}: ${sp.page.text.slice(0, 1400)}`)
          .join('\n')
    );
  }

  return {
    contextText: chunks.join('\n\n'),
    pdfRefs,
    scannedWarnings,
  };
}

function buildGroundedSourceContext(
  subject: Subject,
  chapterId: string,
  topicName: string,
  sources: EducationalSource[]
): { contextText: string; sourceRefs: NoteSourceReference[] } {
  const subjectSources = sources.filter((s) => s.subject === subject);
  if (subjectSources.length === 0) {
    return {
      contextText: `No user YouTube channels or courses configured for ${subject}.`,
      sourceRefs: [],
    };
  }

  const prioritized = [...subjectSources].sort((a, b) => {
    const aChapter = a.chapterId === chapterId ? 2 : 0;
    const bChapter = b.chapterId === chapterId ? 2 : 0;
    return bChapter + (b.isPreferred ? 1 : 0) - (aChapter + (a.isPreferred ? 1 : 0));
  });

  const sourceRefs: NoteSourceReference[] = [];
  const lines: string[] = [];
  const keywords = topicName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);

  for (const src of prioritized.slice(0, 6)) {
    const matchingVideos = src.videos
      .filter((v) => {
        const hay = `${v.title} ${v.description}`.toLowerCase();
        return keywords.some((kw) => hay.includes(kw));
      })
      .slice(0, 3);

    if (matchingVideos.length > 0) {
      for (const vid of matchingVideos) {
        sourceRefs.push({
          kind: 'youtube',
          label: `${vid.title} (${vid.channelName})`,
          detail: vid.transcriptNote,
          url: vid.url,
          accessStatus: 'metadata_fetched',
        });
        lines.push(
          `Video: "${vid.title}" by ${vid.channelName} | URL: ${vid.url} | Description: ${vid.description.slice(
            0,
            280
          )}`
        );
      }
    } else {
      sourceRefs.push({
        kind: src.kind === 'course' ? 'course' : src.kind === 'website' ? 'website' : 'youtube',
        label: src.title,
        detail: src.description || `User-configured ${src.kind} source`,
        url: src.url,
        accessStatus:
          src.videos.length > 0 ? 'metadata_fetched' : 'identified_resource_only',
      });
      lines.push(
        `Source (${src.kind}): ${src.title} | URL: ${src.url} | Note: ${
          src.description || 'Identified resource'
        }`
      );
    }
  }

  return {
    contextText: lines.join('\n'),
    sourceRefs,
  };
}

interface RawAiNotePayload {
  uncertaintyWarnings?: string[];
  introduction?: { whyImportant?: string; prerequisites?: string[] };
  conceptExplanationMarkdown?: string;
  definitions?: Array<{
    term: string;
    statement: string;
    conditions: string;
    category: 'Definition' | 'Law' | 'Principle' | 'Condition';
  }>;
  formulas?: Array<{
    name: string;
    latex: string;
    symbols: Array<{ symbol: string; meaning: string; unit: string }>;
    conditionsOfApplication: string;
    derivationSummary: string;
    commonMistake: string;
    exampleApplication: string;
  }>;
  jeeMainPoints?: {
    frequentlyTestedConcepts?: string[];
    importantExceptions?: string[];
    commonTraps?: string[];
    conceptualDifferencesTable?: Array<{
      aspect: string;
      conceptA: string;
      conceptB: string;
    }>;
    highValueFormulas?: string[];
    frequentlyConfusedConcepts?: string[];
  };
  solvedExamples?: Array<{
    level: 'Basic' | 'Intermediate' | 'JEE Main-Level';
    problem: string;
    solutionSteps: string[];
    alternativeMethod?: string;
    finalAnswer: string;
  }>;
  quickRevision?: {
    formulaSheetMarkdown?: string;
    onePageSummary?: string;
    importantFacts?: string[];
    memoryTechniques?: string[];
    shortcutsWithConditions?: Array<{ shortcut: string; validWhen: string }>;
  };
  practiceQuestions?: Array<{
    difficulty: 'Basic' | 'Intermediate' | 'JEE Main-Level';
    questionType: 'MCQ' | 'Numerical';
    questionText: string;
    options?: string[];
    correctAnswer: string;
    solutionSteps: string[];
    conceptTested: string;
  }>;
}

function validateFormulasAndUnits(
  formulas: RawAiNotePayload['formulas']
): string[] {
  const warnings: string[] = [];
  if (!formulas || formulas.length === 0) {
    warnings.push(
      'No structured formulas were returned by the AI model for this topic; verify if formula coverage is expected.'
    );
    return warnings;
  }
  for (const f of formulas) {
    if (!f.latex || !f.latex.trim()) {
      warnings.push(`Formula "${f.name}" is missing mathematical notation.`);
    }
    if (!f.symbols || f.symbols.length === 0) {
      warnings.push(
        `Formula "${f.name}" lacks explicit symbol & SI unit definitions.`
      );
    } else if (f.symbols.some((s) => !s.unit || !s.unit.trim())) {
      warnings.push(
        `Formula "${f.name}" has one or more symbols without stated SI units or "dimensionless".`
      );
    }
  }
  return warnings;
}

export function compileNoteToMarkdown(note: GeneratedTopicNote): string {
  const lines: string[] = [];
  lines.push(`# ${note.topicName}`);
  lines.push(
    `**Subject:** ${note.subject} | **Chapter:** ${note.chapterName} | **Date:** ${note.date}`
  );
  lines.push(
    `**Generated by:** ${note.providerUsed.toUpperCase()} (${note.modelUsed})`
  );
  lines.push('');

  if (note.uncertaintyWarnings.length > 0) {
    lines.push('## Verification & Grounding Notices');
    note.uncertaintyWarnings.forEach((w) => lines.push(`- ${w}`));
    lines.push('');
  }

  lines.push('## A. Topic Introduction');
  lines.push(`**Why Important for JEE Main:** ${note.introduction.whyImportant}`);
  lines.push(
    `**Prerequisites:** ${
      note.introduction.prerequisites.join(', ') || 'None specified'
    }`
  );
  lines.push('');

  lines.push('## B. Complete Concept Explanation');
  lines.push(note.conceptExplanationMarkdown);
  lines.push('');

  lines.push('## C. Important Definitions, Laws & Principles');
  note.definitions.forEach((d) => {
    lines.push(
      `- **[${d.category}] ${d.term}:** ${d.statement} _(Conditions: ${d.conditions})_`
    );
  });
  lines.push('');

  lines.push('## D. Important Formulas');
  note.formulas.forEach((f, idx) => {
    lines.push(`### ${idx + 1}. ${f.name}`);
    lines.push(`$$${f.latex.replace(/^\$\$|\$\$$/g, '')}$$`);
    lines.push('| Symbol | Meaning | SI Unit |');
    lines.push('|---|---|---|');
    f.symbols.forEach((s) =>
      lines.push(`| $${s.symbol}$ | ${s.meaning} | ${s.unit} |`)
    );
    lines.push(`- **Conditions:** ${f.conditionsOfApplication}`);
    lines.push(`- **Derivation:** ${f.derivationSummary}`);
    lines.push(`- **Common Mistake:** ${f.commonMistake}`);
    lines.push(`- **Example Application:** ${f.exampleApplication}`);
    lines.push('');
  });

  lines.push('## E. Important JEE Main Points');
  if (note.jeeMainPoints.frequentlyTestedConcepts.length) {
    lines.push('### Key Exam Concepts');
    note.jeeMainPoints.frequentlyTestedConcepts.forEach((c) =>
      lines.push(`- ${c}`)
    );
  }
  if (note.jeeMainPoints.importantExceptions.length) {
    lines.push('### Important Exceptions');
    note.jeeMainPoints.importantExceptions.forEach((c) => lines.push(`- ${c}`));
  }
  if (note.jeeMainPoints.commonTraps.length) {
    lines.push('### Common Traps');
    note.jeeMainPoints.commonTraps.forEach((c) => lines.push(`- ${c}`));
  }
  if (note.jeeMainPoints.conceptualDifferencesTable.length) {
    lines.push('### Comparison Table');
    lines.push('| Aspect | Concept A | Concept B |');
    lines.push('|---|---|---|');
    note.jeeMainPoints.conceptualDifferencesTable.forEach((row) =>
      lines.push(`| ${row.aspect} | ${row.conceptA} | ${row.conceptB} |`)
    );
  }
  lines.push('');

  lines.push('## F. Solved Examples');
  note.solvedExamples.forEach((ex, i) => {
    lines.push(`### Example ${i + 1} (${ex.level})`);
    lines.push(ex.problem);
    ex.solutionSteps.forEach((step, sIdx) =>
      lines.push(`${sIdx + 1}. ${step}`)
    );
    if (ex.alternativeMethod) {
      lines.push(`**Alternative Method:** ${ex.alternativeMethod}`);
    }
    lines.push(`**Final Answer:** ${ex.finalAnswer}`);
    lines.push('');
  });

  lines.push('## G. Quick Revision & Formula Sheet');
  lines.push(note.quickRevision.formulaSheetMarkdown);
  lines.push('');
  lines.push(`**One-Page Summary:** ${note.quickRevision.onePageSummary}`);
  if (note.quickRevision.memoryTechniques.length) {
    lines.push('**Memory Techniques:**');
    note.quickRevision.memoryTechniques.forEach((m) => lines.push(`- ${m}`));
  }
  if (note.quickRevision.shortcutsWithConditions.length) {
    lines.push('**Shortcuts (with Validity Conditions):**');
    note.quickRevision.shortcutsWithConditions.forEach((sc) =>
      lines.push(`- ${sc.shortcut} — _Valid when:_ ${sc.validWhen}`)
    );
  }
  lines.push('');

  lines.push('## H. AI-Generated Practice Questions (Not Actual PYQs)');
  note.practiceQuestions.forEach((q, idx) => {
    lines.push(
      `### Q${idx + 1} [${q.difficulty} · ${q.questionType} · AI-Generated]`
    );
    lines.push(q.questionText);
    if (q.options && q.options.length) {
      q.options.forEach((opt, oIdx) =>
        lines.push(`- (${String.fromCharCode(65 + oIdx)}) ${opt}`)
      );
    }
    lines.push(`- **Answer:** ${q.correctAnswer}`);
    lines.push(`- **Concept Tested:** ${q.conceptTested}`);
    q.solutionSteps.forEach((st, sIdx) => lines.push(`  ${sIdx + 1}. ${st}`));
    lines.push('');
  });

  lines.push('## I. Source References');
  if (note.sourceReferences.length === 0) {
    lines.push('- No external PDF or YouTube source was attached for this note.');
  } else {
    note.sourceReferences.forEach((ref) => {
      const linkPart = ref.url ? ` (${ref.url})` : '';
      lines.push(
        `- [${ref.accessStatus}] **${ref.label}**${linkPart} — ${ref.detail}`
      );
    });
  }

  return lines.join('\n');
}

export async function generateTopicNotesWithAI(params: {
  settings: AIProviderSettings;
  subject: Subject;
  chapterId: string;
  chapterName: string;
  topicId: string;
  topicName: string;
  date: string;
  includePracticeQuestions: boolean;
  includeRevisionNotes: boolean;
  pdfs: PdfDocumentRecord[];
  sources: EducationalSource[];
}): Promise<GeneratedTopicNote> {
  const provider = params.settings.activeProvider;
  const apiKey = params.settings[provider].apiKey;
  const model = resolveSelectedModel(params.settings, provider);

  const pdfCtx = buildGroundedPdfContext(
    params.subject,
    params.chapterName,
    params.topicName,
    params.pdfs
  );
  const srcCtx = buildGroundedSourceContext(
    params.subject,
    params.chapterId,
    params.topicName,
    params.sources
  );

  const systemPrompt = `You are a rigorous JEE Main academic author for Physics, Chemistry, and Mathematics.
CRITICAL GROUNDING & HONESTY RULES:
1. Return ONLY valid JSON matching the exact requested schema. No markdown fences outside JSON strings.
2. Use LaTeX with $...$ for inline math and $$...$$ for display equations inside Markdown strings. In the formulas[].latex field, provide raw LaTeX without wrapping $$ signs.
3. NEVER invent PYQ frequency statistics (no fake "asked 12 times in 2019-2024" claims).
4. NEVER invent YouTube URLs, channel names, or PDF page numbers. Only cite sources from the provided grounded context.
5. All practice questions are AI-generated practice items, NOT actual JEE Main PYQs.
6. If any physical/chemical exception or unit condition is uncertain, add a clear warning inside uncertaintyWarnings.
7. Ensure every formula includes every symbol's meaning and SI unit (or "dimensionless").`;

  const questionInstruction = params.includePracticeQuestions
    ? `Generate 20 practiceQuestions: 5 "Basic", 5 "Intermediate", and 10 "JEE Main-Level" (mix of "MCQ" with 4 options and "Numerical" questions).`
    : `Generate 3 practiceQuestions (1 Basic, 1 Intermediate, 1 JEE Main-Level).`;

  const userPrompt = `Generate comprehensive JEE Main daily study notes for:
Subject: ${params.subject}
Chapter: ${params.chapterName}
Topic: ${params.topicName}

--- GROUNDED PERSONAL PDF CONTEXT ---
${pdfCtx.contextText}

--- GROUNDED USER EDUCATIONAL SOURCES ---
${srcCtx.contextText}

Return a single JSON object with these exact keys:
{
  "uncertaintyWarnings": ["string"],
  "introduction": {
    "whyImportant": "string",
    "prerequisites": ["string"]
  },
  "conceptExplanationMarkdown": "string (rich markdown with step-by-step fundamentals -> laws -> why/how formulas work -> simple examples -> advanced JEE Main applications, using clear headings and numbered derivation steps)",
  "definitions": [
    { "term": "string", "statement": "string", "conditions": "string", "category": "Definition|Law|Principle|Condition" }
  ],
  "formulas": [
    {
      "name": "string",
      "latex": "string (valid KaTeX LaTeX without $$)",
      "symbols": [{ "symbol": "string", "meaning": "string", "unit": "string" }],
      "conditionsOfApplication": "string",
      "derivationSummary": "string",
      "commonMistake": "string",
      "exampleApplication": "string"
    }
  ],
  "jeeMainPoints": {
    "frequentlyTestedConcepts": ["string"],
    "importantExceptions": ["string"],
    "commonTraps": ["string"],
    "conceptualDifferencesTable": [{ "aspect": "string", "conceptA": "string", "conceptB": "string" }],
    "highValueFormulas": ["string"],
    "frequentlyConfusedConcepts": ["string"]
  },
  "solvedExamples": [
    {
      "level": "Basic|Intermediate|JEE Main-Level",
      "problem": "string",
      "solutionSteps": ["string"],
      "alternativeMethod": "string",
      "finalAnswer": "string"
    }
  ],
  "quickRevision": {
    "formulaSheetMarkdown": "${
      params.includeRevisionNotes
        ? 'string (concise markdown formula & reaction table)'
        : 'string (brief key formulas)'
    }",
    "onePageSummary": "string",
    "importantFacts": ["string"],
    "memoryTechniques": ["string"],
    "shortcutsWithConditions": [{ "shortcut": "string", "validWhen": "string" }]
  },
  "practiceQuestions": [
    {
      "difficulty": "Basic|Intermediate|JEE Main-Level",
      "questionType": "MCQ|Numerical",
      "questionText": "string",
      "options": ["option A", "option B", "option C", "option D"],
      "correctAnswer": "string",
      "solutionSteps": ["string"],
      "conceptTested": "string"
    }
  ]
}

Requirement for solvedExamples: include at least 1 Basic, 1 Intermediate, and 1 JEE Main-Level solved example.
Requirement for practiceQuestions: ${questionInstruction}`;

  const rawReply = await callProviderRaw(
    provider,
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    provider !== 'anthropic'
  );

  let parsed: RawAiNotePayload;
  try {
    parsed = JSON.parse(stripJsonFence(rawReply)) as RawAiNotePayload;
  } catch (err) {
    throw new Error(
      `The AI model returned malformed JSON that could not be parsed safely: ${
        err instanceof Error ? err.message : 'Parse error'
      }`
    );
  }

  if (
    !parsed.conceptExplanationMarkdown ||
    !parsed.introduction?.whyImportant
  ) {
    throw new Error(
      'The AI response was missing required note sections (introduction or concept explanation).'
    );
  }

  const formulaWarnings = validateFormulasAndUnits(parsed.formulas);
  const combinedWarnings = Array.from(
    new Set([
      ...(parsed.uncertaintyWarnings ?? []),
      ...pdfCtx.scannedWarnings,
      ...formulaWarnings,
    ])
  );

  const noteId = `note-${params.topicId}-${Date.now()}`;
  const practiceQuestions: PracticeQuestion[] = (
    parsed.practiceQuestions ?? []
  ).map((q, idx) => ({
    id: `${noteId}-q${idx + 1}`,
    subject: params.subject,
    chapterName: params.chapterName,
    topicName: params.topicName,
    difficulty: q.difficulty || 'JEE Main-Level',
    questionType: q.questionType || 'MCQ',
    questionText: q.questionText,
    options: q.questionType === 'Numerical' ? undefined : q.options,
    correctAnswer: q.correctAnswer,
    solutionSteps: q.solutionSteps ?? [],
    conceptTested: q.conceptTested || params.topicName,
    isAiGenerated: true,
  }));

  const note: GeneratedTopicNote = {
    id: noteId,
    date: params.date,
    subject: params.subject,
    chapterId: params.chapterId,
    chapterName: params.chapterName,
    topicId: params.topicId,
    topicName: params.topicName,
    providerUsed: provider,
    modelUsed: model,
    generatedAt: new Date().toISOString(),
    uncertaintyWarnings: combinedWarnings,
    introduction: {
      whyImportant: parsed.introduction.whyImportant,
      prerequisites: parsed.introduction.prerequisites ?? [],
    },
    conceptExplanationMarkdown: parsed.conceptExplanationMarkdown,
    definitions: parsed.definitions ?? [],
    formulas: parsed.formulas ?? [],
    jeeMainPoints: {
      frequentlyTestedConcepts:
        parsed.jeeMainPoints?.frequentlyTestedConcepts ?? [],
      importantExceptions: parsed.jeeMainPoints?.importantExceptions ?? [],
      commonTraps: parsed.jeeMainPoints?.commonTraps ?? [],
      conceptualDifferencesTable:
        parsed.jeeMainPoints?.conceptualDifferencesTable ?? [],
      highValueFormulas: parsed.jeeMainPoints?.highValueFormulas ?? [],
      frequentlyConfusedConcepts:
        parsed.jeeMainPoints?.frequentlyConfusedConcepts ?? [],
    },
    solvedExamples: parsed.solvedExamples ?? [],
    quickRevision: {
      formulaSheetMarkdown: parsed.quickRevision?.formulaSheetMarkdown ?? '',
      onePageSummary: parsed.quickRevision?.onePageSummary ?? '',
      importantFacts: parsed.quickRevision?.importantFacts ?? [],
      memoryTechniques: parsed.quickRevision?.memoryTechniques ?? [],
      shortcutsWithConditions:
        parsed.quickRevision?.shortcutsWithConditions ?? [],
    },
    practiceQuestions,
    sourceReferences: [...pdfCtx.pdfRefs, ...srcCtx.sourceRefs],
    rawMarkdown: '',
  };

  note.rawMarkdown = compileNoteToMarkdown(note);
  return note;
}
