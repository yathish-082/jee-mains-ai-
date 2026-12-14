import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChemistryBranch,
  PdfDocumentRecord,
  PdfExtractedSnippet,
  PdfPageText,
  Subject,
  SyllabusChapter,
} from '../types/jee';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfExtractionResult {
  pageCount: number;
  pages: PdfPageText[];
  fullText: string;
  isLikelyScanned: boolean;
}

export async function extractPdfTextFromFile(
  file: File
): Promise<PdfExtractionResult> {
  if (!file) {
    throw new Error('No file was provided.');
  }
  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error(
      `Unsupported file "${file.name}". Please upload a valid .pdf document.`
    );
  }
  if (file.size === 0) {
    throw new Error(`File "${file.name}" is empty (0 bytes).`);
  }

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    throw new Error(`Could not read "${file.name}" from disk.`);
  }

  let pdfDocument: pdfjsLib.PDFDocumentProxy;
  try {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    pdfDocument = await loadingTask.promise;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Invalid or corrupted PDF structure.';
    throw new Error(`PDF.js could not open "${file.name}": ${message}`);
  }

  const pageCount = pdfDocument.numPages;
  if (pageCount === 0) {
    throw new Error(`"${file.name}" contains 0 pages.`);
  }

  const pages: PdfPageText[] = [];
  let totalChars = 0;

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdfDocument.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = item.str;
      } else {
        currentLine += (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
      }
      if (item.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = '';
      }
      lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageText = lines.join('\n').replace(/\s+\n/g, '\n').trim();
    totalChars += pageText.length;
    pages.push({
      pageNumber: pageNum,
      text: pageText,
      charCount: pageText.length,
    });
  }

  const avgCharsPerPage = totalChars / pageCount;
  const isLikelyScanned = avgCharsPerPage < 35;

  const fullText = pages
    .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
    .join('\n\n');

  return {
    pageCount,
    pages,
    fullText,
    isLikelyScanned,
  };
}

export function extractStructuredSnippets(
  pages: PdfPageText[]
): PdfExtractedSnippet[] {
  const snippets: PdfExtractedSnippet[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    const lines = page.text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 3);

    for (const line of lines) {
      let type: PdfExtractedSnippet['type'] | null = null;

      if (
        /^(unit|chapter|section|topic|\d+(\.\d+)?)\s*[:.-]?\s+[A-Z]/i.test(line) &&
        line.length < 95
      ) {
        type = 'heading';
      } else if (
        /\b(defined as|is called|law states|principle states|theorem|definition)\b/i.test(
          line
        )
      ) {
        type = 'definition';
      } else if (
        /[=≈∝±×÷∑∫√∆∇→⇌]/.test(line) &&
        line.length < 160 &&
        /[a-zA-Z0-9]/.test(line)
      ) {
        type = 'formula';
      } else if (
        /\b(note|important|shortcut|trick|key point|exception|remember)\b/i.test(
          line
        )
      ) {
        type = 'concept';
      }

      if (type) {
        const key = `${type}:${line.toLowerCase().slice(0, 70)}`;
        if (!seen.has(key)) {
          seen.add(key);
          snippets.push({
            id: `snip-${page.pageNumber}-${snippets.length + 1}`,
            type,
            content: line,
            pageNumber: page.pageNumber,
          });
        }
      }
      if (snippets.length >= 120) break;
    }
    if (snippets.length >= 120) break;
  }

  return snippets;
}

export function detectSubjectAndChapterMatch(
  text: string,
  chapters: SyllabusChapter[]
): {
  subject: Subject | 'Unassigned';
  chapterId?: string;
  chapterName?: string;
  matchScore: number;
  matchedTopics: string[];
} {
  const lower = text.toLowerCase();

  const subjectHints: Record<Subject, string[]> = {
    Physics: [
      'kinematics',
      'newton',
      'electrostatics',
      'capacitor',
      'magnetic',
      'faraday',
      'optics',
      'thermodynamics',
      'rotational',
      'gravitation',
      'semiconductor',
      'velocity',
      'momentum',
      'ohm',
    ],
    Chemistry: [
      'molarity',
      'enthalpy',
      'gibbs',
      'equilibrium',
      'nernst',
      'hybridisation',
      'orbital',
      'organic',
      'alkane',
      'alkene',
      'aldehyde',
      'ketone',
      'coordination',
      'ligand',
      'oxidation',
    ],
    Mathematics: [
      'matrix',
      'determinant',
      'integral',
      'differential equation',
      'parabola',
      'ellipse',
      'hyperbola',
      'complex number',
      'permutation',
      'binomial',
      'probability',
      'trigonometry',
      'vector',
      'eigen',
    ],
  };

  let bestSubject: Subject | 'Unassigned' = 'Unassigned';
  let bestSubjectHits = 0;

  (Object.keys(subjectHints) as Subject[]).forEach((subj) => {
    const hits = subjectHints[subj].reduce(
      (acc, kw) => (lower.includes(kw) ? acc + 1 : acc),
      0
    );
    if (hits > bestSubjectHits) {
      bestSubjectHits = hits;
      bestSubject = subj;
    }
  });

  if (chapters.length === 0) {
    return {
      subject: bestSubject,
      matchScore: bestSubjectHits > 0 ? Math.min(40, bestSubjectHits * 8) : 0,
      matchedTopics: [],
    };
  }

  let bestChapter: SyllabusChapter | undefined;
  let bestMatchedTopics: string[] = [];
  let bestScore = 0;

  for (const ch of chapters) {
    let score = 0;
    const matched: string[] = [];
    const chWords = ch.name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);
    for (const w of chWords) {
      if (lower.includes(w)) score += 6;
    }
    for (const topic of ch.topics) {
      const topicWords = topic.name
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 3);
      const hits = topicWords.filter((w) => lower.includes(w)).length;
      if (hits >= Math.max(1, Math.floor(topicWords.length * 0.4))) {
        score += 10;
        matched.push(topic.name);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestChapter = ch;
      bestMatchedTopics = matched;
    }
  }

  if (bestChapter && bestScore >= 10) {
    return {
      subject: bestChapter.subject,
      chapterId: bestChapter.id,
      chapterName: bestChapter.name,
      matchScore: Math.min(100, bestScore),
      matchedTopics: bestMatchedTopics.slice(0, 12),
    };
  }

  return {
    subject: bestSubject,
    matchScore: Math.min(40, bestSubjectHits * 8),
    matchedTopics: [],
  };
}

export function parseSyllabusPdfText(rawText: string): SyllabusChapter[] {
  const lines = rawText
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 2 && !/^---\s*Page\s+\d+\s*---$/.test(l));

  const chapters: SyllabusChapter[] = [];
  let currentSubject: Subject | null = null;
  let currentBranch: ChemistryBranch | undefined = undefined;
  let currentChapter: SyllabusChapter | null = null;
  const unitCounters: Record<Subject, number> = {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
  };

  const pushChapter = () => {
    if (currentChapter) {
      if (currentChapter.topics.length === 0) {
        currentChapter.topics.push({
          id: `${currentChapter.id}-t1`,
          name: `${currentChapter.name} — Core Concepts`,
          completed: false,
          status: 'not_started',
          difficulty: 'JEE Main Standard',
          prerequisites: [],
          notesGeneratedCount: 0,
        });
      }
      chapters.push(currentChapter);
      currentChapter = null;
    }
  };

  for (const line of lines) {
    const upper = line.toUpperCase();

    if (/^PHYSICS\b/.test(upper) || /\bSYLLABUS\s+FOR\s+PHYSICS\b/.test(upper)) {
      pushChapter();
      currentSubject = 'Physics';
      currentBranch = undefined;
      continue;
    }
    if (
      /^CHEMISTRY\b/.test(upper) ||
      /\bSYLLABUS\s+FOR\s+CHEMISTRY\b/.test(upper)
    ) {
      pushChapter();
      currentSubject = 'Chemistry';
      currentBranch = 'Physical Chemistry';
      continue;
    }
    if (
      /^MATHEMATICS\b/.test(upper) ||
      /\bSYLLABUS\s+FOR\s+MATHEMATICS\b/.test(upper)
    ) {
      pushChapter();
      currentSubject = 'Mathematics';
      currentBranch = undefined;
      continue;
    }

    if (currentSubject === 'Chemistry') {
      if (/PHYSICAL\s+CHEMISTRY/i.test(line)) {
        currentBranch = 'Physical Chemistry';
        continue;
      }
      if (/INORGANIC\s+CHEMISTRY/i.test(line)) {
        currentBranch = 'Inorganic Chemistry';
        continue;
      }
      if (/ORGANIC\s+CHEMISTRY/i.test(line)) {
        currentBranch = 'Organic Chemistry';
        continue;
      }
    }

    const unitMatch = line.match(
      /^(?:UNIT|CHAPTER)\s*[-–:]?\s*(\d+)\s*[:.–-]?\s*(.+)$/i
    );
    if (unitMatch) {
      pushChapter();
      const subjectToUse: Subject = currentSubject ?? 'Physics';
      unitCounters[subjectToUse] += 1;
      const unitNum = parseInt(unitMatch[1], 10) || unitCounters[subjectToUse];
      const rawTitleAndRest = unitMatch[2].trim();
      const colonIdx = rawTitleAndRest.indexOf(':');
      const chapterName =
        colonIdx > 3 && colonIdx < 65
          ? rawTitleAndRest.slice(0, colonIdx).trim()
          : rawTitleAndRest.slice(0, 80).trim();
      const remainder =
        colonIdx > 3 && colonIdx < 65
          ? rawTitleAndRest.slice(colonIdx + 1).trim()
          : '';

      const chId = `pdf-${subjectToUse.toLowerCase().slice(0, 4)}-${chapters.length + 1}`;
      currentChapter = {
        id: chId,
        subject: subjectToUse,
        branch: subjectToUse === 'Chemistry' ? currentBranch : undefined,
        unitNumber: unitNum,
        name: chapterName,
        topics: [],
      };

      if (remainder) {
        const splitTopics = remainder
          .split(/[;,]/)
          .map((t) => t.trim())
          .filter((t) => t.length > 3);
        splitTopics.forEach((tName, idx) => {
          currentChapter!.topics.push({
            id: `${chId}-t${idx + 1}`,
            name: tName,
            completed: false,
            status: 'not_started',
            difficulty: 'JEE Main Standard',
            prerequisites: [],
            notesGeneratedCount: 0,
          });
        });
      }
      continue;
    }

    if (currentChapter) {
      const subParts = line
        .split(/[;•]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 4 && s.length < 140);
      for (const part of subParts) {
        if (currentChapter.topics.length < 18) {
          currentChapter.topics.push({
            id: `${currentChapter.id}-t${currentChapter.topics.length + 1}`,
            name: part.replace(/[.,]+$/, ''),
            completed: false,
            status: 'not_started',
            difficulty: 'JEE Main Standard',
            prerequisites: [],
            notesGeneratedCount: 0,
          });
        }
      }
    }
  }

  pushChapter();
  return chapters;
}

export function buildPdfDocumentRecord(
  file: File,
  extraction: PdfExtractionResult,
  chapters: SyllabusChapter[]
): PdfDocumentRecord {
  const snippets = extraction.isLikelyScanned
    ? []
    : extractStructuredSnippets(extraction.pages);
  const match = extraction.isLikelyScanned
    ? {
        subject: 'Unassigned' as const,
        matchScore: 0,
        matchedTopics: [],
      }
    : detectSubjectAndChapterMatch(extraction.fullText, chapters);

  return {
    id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fileName: file.name,
    fileSizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    pageCount: extraction.pageCount,
    pages: extraction.pages,
    fullText: extraction.fullText,
    isLikelyScanned: extraction.isLikelyScanned,
    assignedSubject: match.subject,
    assignedChapterId: match.chapterId,
    assignedChapterName: match.chapterName,
    snippets,
    syllabusMatchScore: match.matchScore,
    matchedTopics: match.matchedTopics,
  };
}
