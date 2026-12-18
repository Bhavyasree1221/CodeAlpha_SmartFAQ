import natural from 'natural';

const tokenizer = new natural.WordTokenizer();
const stemmer = natural.PorterStemmer;

// Combine Natural's built-in English stopwords with conversational filler words
// that carry little intent in college FAQ queries, while preserving domain terms
// like "college", "campus", "hostel", "library", "bus", "lab", etc.
const CONVERSATIONAL_FILLERS = new Set([
  'hi',
  'hello',
  'hey',
  'please',
  'kindly',
  'tell',
  'explain',
  'know',
  'want',
  'need',
  'help',
  'thanks',
  'thank',
  'could',
  'would',
  'can',
  'may',
  'let',
  'give',
  'share',
  'info',
  'information',
  'details',
  'detail',
  'student',
  'students',
  'sir',
  'madam',
  'does',
  'your',
  'provided',
  'provide',
  'offered',
  'offer',
  'get',
]);

export const STOPWORDS = new Set<string>([
  ...natural.stopwords.map((w) => w.toLowerCase()),
  ...CONVERSATIONAL_FILLERS,
]);

// Lightweight domain normalization map for common academic abbreviations and variants
const NORMALIZATION_MAP: Record<string, string> = {
  btech: 'btech',
  'b.tech': 'btech',
  mtech: 'mtech',
  'm.tech': 'mtech',
  cse: 'computer science',
  ece: 'electronics communication',
  mech: 'mechanical',
  ug: 'undergraduate',
  pg: 'postgraduate',
  gpa: 'cgpa',
  sgpa: 'cgpa',
  dept: 'department',
  depts: 'department',
  doc: 'document',
  docs: 'documents',
  exam: 'examination',
  exams: 'examinations',
  sem: 'semester',
  sems: 'semesters',
  dorm: 'hostel',
  dorms: 'hostel',
  dormitory: 'hostel',
  dormitories: 'hostel',
  fee: 'fees',
  tuition: 'tuition',
  wifi: 'wifi',
  'wi-fi': 'wifi',
  ebook: 'ebook',
  ebooks: 'ebooks',
  'e-books': 'ebooks',
  'e-book': 'ebook',
  maths: 'mathematics',
  math: 'mathematics',
  compulsory: 'mandatory',
  arrear: 'backlog',
  arrears: 'backlog',
  marksheet: 'marks',
  marksheets: 'marks',
  hallticket: 'hall ticket',
  recheck: 'revaluation',
  rechecking: 'revaluation',
  reevaluation: 'revaluation',
  're-evaluation': 'revaluation',
  tpo: 'placement',
  placements: 'placement',
  scholarships: 'scholarship',
  admissions: 'admission',
  courses: 'course',
  hostels: 'hostel',
  libraries: 'library',
  books: 'book',
  lab: 'laboratory',
  labs: 'laboratory',
  laboratories: 'laboratory',
  bus: 'transport',
  buses: 'transport',
  shuttle: 'transport',
  transportation: 'transport',
  prof: 'faculty',
  professor: 'faculty',
  professors: 'faculty',
  teacher: 'faculty',
  teachers: 'faculty',
  lecturer: 'faculty',
  lecturers: 'faculty',
  counselling: 'counseling',
  canteen: 'cafeteria',
  antiragging: 'ragging',
  'anti-ragging': 'ragging',
  attendence: 'attendance',
  enrol: 'enrollment',
  enroll: 'enrollment',
  enrolment: 'enrollment',
  branches: 'branch',
  streams: 'branch',
  stream: 'branch',
};

export interface PreprocessOptions {
  /** Domain vocabulary (un-stemmed normalized words) for typo correction */
  vocabulary?: Set<string>;
  /** Domain stems (Porter-stemmed corpus words) to avoid mutating valid inflections like "park" */
  stemVocabulary?: Set<string>;
  /** Only run fuzzy edit-distance spell correction when explicitly enabled (Pass 2) */
  enableSpellCheck?: boolean;
}

/**
 * Clean and normalize raw input string before tokenization.
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/([a-z])\.([a-z])/g, '$1$2') // e.g., b.tech -> btech, m.sc -> msc
    .replace(/\bwi-fi\b/g, 'wifi')
    .replace(/\be-books?\b/g, (m) => (m.endsWith('s') ? 'ebooks' : 'ebook'))
    .replace(/[^a-z0-9%\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Attempt safe spell correction against the FAQ domain vocabulary
 * using Natural's LevenshteinDistance and JaroWinklerDistance for OOV tokens.
 * Guards against mutating valid words whose stem already exists in the corpus
 * or replacing unrelated words with a different starting character.
 */
export function correctTokenSpelling(
  token: string,
  vocabulary?: Set<string>,
  stemVocabulary?: Set<string>,
): string {
  if (!vocabulary || vocabulary.size === 0 || token.length < 4 || vocabulary.has(token)) {
    return token;
  }

  // Never alter a token whose Porter stem already appears in the FAQ corpus (e.g. "park" -> "parking")
  const tokenStem = stemmer.stem(token);
  if (stemVocabulary && stemVocabulary.has(tokenStem)) {
    return token;
  }

  // Require length >= 5 for fuzzy edits so short 4-letter words aren't distorted
  if (token.length < 5) {
    return token;
  }

  const maxEdits = token.length >= 6 ? 2 : 1;
  let bestWord = token;
  let bestDistance = maxEdits + 1;
  let bestJaro = 0;

  for (const candidate of vocabulary) {
    // Same starting letter prevents absurd cross-word matches like "president" -> "resident"
    if (candidate[0] !== token[0]) {
      continue;
    }
    if (Math.abs(candidate.length - token.length) > maxEdits) {
      continue;
    }
    const dist = natural.LevenshteinDistance(token, candidate);
    if (dist <= maxEdits) {
      const jaro = natural.JaroWinklerDistance(token, candidate);
      if (
        dist < bestDistance ||
        (dist === bestDistance && jaro > bestJaro)
      ) {
        bestDistance = dist;
        bestJaro = jaro;
        bestWord = candidate;
      }
    }
  }

  return bestJaro >= 0.84 ? bestWord : token;
}

/**
 * Tokenize, normalize, remove stopwords, optionally spell-correct, and stem text
 * using Natural's WordTokenizer and PorterStemmer.
 */
export function preprocessText(text: string, options: PreprocessOptions = {}): string[] {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const normalized = normalizeText(text);
  if (!normalized) {
    return [];
  }

  const rawTokens = tokenizer.tokenize(normalized) || [];
  const processedTokens: string[] = [];

  for (const raw of rawTokens) {
    const lower = raw.toLowerCase();
    if (!lower || lower.length < 2) {
      continue;
    }

    const mapped = NORMALIZATION_MAP[lower] ?? lower;
    const expandedParts = mapped.split(/\s+/);

    for (const part of expandedParts) {
      if (!part || part.length < 2 || STOPWORDS.has(part)) {
        continue;
      }

      const corrected = options.enableSpellCheck
        ? correctTokenSpelling(part, options.vocabulary, options.stemVocabulary)
        : part;
      const finalWord = NORMALIZATION_MAP[corrected] ?? corrected;

      if (STOPWORDS.has(finalWord)) {
        continue;
      }

      const stemmed = stemmer.stem(finalWord);
      if (stemmed && stemmed.length >= 2) {
        processedTokens.push(stemmed);
      }
    }
  }

  return processedTokens;
}

/**
 * Extract normalized un-stemmed vocabulary words and Porter-stemmed vocabulary
 * from a collection of strings (used to build safe spell-correction dictionaries).
 */
export function extractDomainVocabulary(texts: string[]): {
  vocabulary: Set<string>;
  stemVocabulary: Set<string>;
} {
  const vocabulary = new Set<string>();
  const stemVocabulary = new Set<string>();

  for (const text of texts) {
    const normalized = normalizeText(text);
    const tokens = tokenizer.tokenize(normalized) || [];
    for (const t of tokens) {
      const lower = t.toLowerCase();
      if (lower.length >= 3 && !STOPWORDS.has(lower)) {
        const mapped = NORMALIZATION_MAP[lower] ?? lower;
        for (const part of mapped.split(/\s+/)) {
          if (part.length >= 3 && !STOPWORDS.has(part)) {
            vocabulary.add(part);
            stemVocabulary.add(stemmer.stem(part));
          }
        }
      }
    }
  }

  return { vocabulary, stemVocabulary };
}
