import natural from 'natural';
import { extractDomainVocabulary, preprocessText } from './preprocessor.ts';

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  variations?: string[];
  keywords?: string[];
  answer: string;
}

export interface MatchCandidate {
  faq: FaqItem;
  similarityScore: number;
  bestPhrasingScore: number;
  documentScore: number;
  conceptScore: number;
  questionOverlap: number;
}

export interface MatchResult {
  matched: boolean;
  answer: string;
  matchedQuestion: string | null;
  category: string | null;
  faqId: string | null;
  similarityScore: number;
  threshold: number;
  preprocessedTokens: string[];
  suggestions: Array<{
    id: string;
    category: string;
    question: string;
  }>;
}

export interface MatcherConfig {
  similarityThreshold?: number;
  fallbackMessage?: string;
}

const DEFAULT_THRESHOLD = 0.33;

const DEFAULT_FALLBACK_MESSAGE =
  "Sorry, I couldn't find an accurate answer to your question. Please try asking about admissions, courses, fees, examinations, hostel, placements, or other college facilities.";

interface VectorNormPair {
  vector: Map<string, number>;
  norm: number;
}

interface IndexedDocument {
  faq: FaqItem;
  docVector: VectorNormPair;
  conceptVector: VectorNormPair;
  phrasingVectors: VectorNormPair[];
  primaryQuestionTokens: Set<string>;
}

/**
 * Genuine TF-IDF + Cosine Similarity FAQ matching engine powered by `natural.TfIdf`.
 * Performs two-pass matching: exact normalized+stemmed matching first, then safe typo-tolerant
 * matching if needed, comparing user queries against FAQ questions, alternative phrasings, and keywords.
 */
export class TfidfFaqMatcher {
  private readonly faqs: FaqItem[];
  private readonly similarityThreshold: number;
  private readonly fallbackMessage: string;
  private readonly tfidf: natural.TfIdf;
  private readonly vocabulary: Set<string>;
  private readonly stemVocabulary: Set<string>;
  private readonly indexedDocs: IndexedDocument[];
  private readonly unknownTermIdf: number;

  constructor(faqs: FaqItem[], config: MatcherConfig = {}) {
    if (!Array.isArray(faqs) || faqs.length === 0) {
      throw new Error('TfidfFaqMatcher requires a non-empty array of FAQ items.');
    }

    this.faqs = faqs;
    this.similarityThreshold = config.similarityThreshold ?? DEFAULT_THRESHOLD;
    this.fallbackMessage = config.fallbackMessage ?? DEFAULT_FALLBACK_MESSAGE;
    this.tfidf = new natural.TfIdf();

    // Build domain vocabulary and stem vocabulary for safe typo correction
    const allTexts: string[] = [];
    for (const faq of faqs) {
      allTexts.push(faq.question, faq.category);
      if (faq.variations) allTexts.push(...faq.variations);
      if (faq.keywords) allTexts.push(...faq.keywords);
    }
    const extracted = extractDomainVocabulary(allTexts);
    this.vocabulary = extracted.vocabulary;
    this.stemVocabulary = extracted.stemVocabulary;

    // Add each FAQ as a weighted document in Natural's TfIdf corpus
    const primaryTokenSets: Set<string>[] = [];
    const perFaqPhrasings: string[][][] = [];
    const perFaqConcepts: string[][] = [];

    for (const faq of faqs) {
      const qTokens = preprocessText(faq.question);
      const catTokens = preprocessText(faq.category);
      const variationTokenLists = (faq.variations ?? []).map((v) => preprocessText(v));
      const variationTokens = variationTokenLists.flat();
      const keywordTokens = (faq.keywords ?? []).flatMap((k) => preprocessText(k));

      const docTokens = [
        ...qTokens,
        ...qTokens,
        ...variationTokens,
        ...keywordTokens,
        ...catTokens,
      ];

      this.tfidf.addDocument(docTokens, faq.id);
      primaryTokenSets.push(new Set(qTokens));

      const phrasings = [qTokens, ...variationTokenLists].filter((list) => list.length > 0);
      perFaqPhrasings.push(phrasings);

      // Deduplicated concept signature combining primary question + keywords + category
      const uniqueConcepts = Array.from(new Set([...qTokens, ...keywordTokens, ...catTokens]));
      perFaqConcepts.push(uniqueConcepts);
    }

    // Standard Natural IDF for an unseen term in this corpus: 1 + ln(N)
    this.unknownTermIdf = 1 + Math.log(this.faqs.length);

    // Precompute TF-IDF vectors for combined FAQ docs, concept signatures, and individual phrasings
    this.indexedDocs = this.faqs.map((faq, docIdx) => {
      const terms = this.tfidf.listTerms(docIdx);
      const docMap = new Map<string, number>();
      let docSumSquares = 0;

      for (const entry of terms) {
        const weight = entry.tf * entry.idf;
        if (weight > 0) {
          docMap.set(entry.term, weight);
          docSumSquares += weight * weight;
        }
      }

      const phrasingVectors = perFaqPhrasings[docIdx].map((tokens) =>
        this.buildVectorFromTokens(tokens),
      );
      const conceptVector = this.buildVectorFromTokens(perFaqConcepts[docIdx]);

      return {
        faq,
        docVector: {
          vector: docMap,
          norm: Math.sqrt(docSumSquares),
        },
        conceptVector,
        phrasingVectors,
        primaryQuestionTokens: primaryTokenSets[docIdx],
      };
    });
  }

  public getThreshold(): number {
    return this.similarityThreshold;
  }

  public getCategories(): string[] {
    return Array.from(new Set(this.faqs.map((f) => f.category)));
  }

  public getFaqs(): FaqItem[] {
    return this.faqs;
  }

  /**
   * Build a TF-IDF vector from preprocessed tokens using the corpus IDF weights.
   * Out-of-vocabulary query tokens receive `unknownTermIdf` in the norm so unrelated
   * queries with off-topic words cannot score artificially high via a single stray token.
   */
  private buildVectorFromTokens(tokens: string[]): VectorNormPair {
    const termCounts = new Map<string, number>();
    for (const token of tokens) {
      termCounts.set(token, (termCounts.get(token) ?? 0) + 1);
    }

    const vector = new Map<string, number>();
    let sumSquares = 0;

    for (const [term, tf] of termCounts.entries()) {
      const idf = this.tfidf.idf(term);
      const effectiveIdf = Number.isFinite(idf) && idf > 0 ? idf : this.unknownTermIdf;
      const weight = tf * effectiveIdf;
      vector.set(term, weight);
      sumSquares += weight * weight;
    }

    return {
      vector,
      norm: Math.sqrt(sumSquares),
    };
  }

  /**
   * Compute cosine similarity between two TF-IDF vectors.
   */
  private computeCosineSimilarity(a: VectorNormPair, b: VectorNormPair): number {
    if (a.norm === 0 || b.norm === 0) {
      return 0;
    }

    let dotProduct = 0;
    for (const [term, aWeight] of a.vector.entries()) {
      const bWeight = b.vector.get(term);
      if (bWeight !== undefined) {
        dotProduct += aWeight * bWeight;
      }
    }

    if (dotProduct === 0) {
      return 0;
    }

    return Math.min(1, Math.max(0, dotProduct / (a.norm * b.norm)));
  }

  private rankWithTokens(tokens: string[]): MatchCandidate[] {
    if (tokens.length === 0) {
      return [];
    }

    const queryVec = this.buildVectorFromTokens(tokens);
    const queryTokenSet = new Set(tokens);

    const candidates: MatchCandidate[] = this.indexedDocs.map((doc) => {
      const documentScore = this.computeCosineSimilarity(queryVec, doc.docVector);
      const conceptScore = this.computeCosineSimilarity(queryVec, doc.conceptVector);

      let bestPhrasingScore = 0;
      for (const phrasingVec of doc.phrasingVectors) {
        const pScore = this.computeCosineSimilarity(queryVec, phrasingVec);
        if (pScore > bestPhrasingScore) {
          bestPhrasingScore = pScore;
        }
      }

      // Prioritize strongest phrasing or keyword-concept match combined with full document context
      const primarySignal = Math.max(bestPhrasingScore, conceptScore);
      const similarityScore = 0.72 * primarySignal + 0.28 * documentScore;

      let overlapCount = 0;
      for (const token of queryTokenSet) {
        if (doc.primaryQuestionTokens.has(token)) {
          overlapCount++;
        }
      }
      const questionOverlap = queryTokenSet.size > 0 ? overlapCount / queryTokenSet.size : 0;

      return {
        faq: doc.faq,
        similarityScore,
        bestPhrasingScore,
        documentScore,
        conceptScore,
        questionOverlap,
      };
    });

    candidates.sort((a, b) => {
      const diff = b.similarityScore - a.similarityScore;
      if (Math.abs(diff) <= 0.02) {
        if (b.questionOverlap !== a.questionOverlap) {
          return b.questionOverlap - a.questionOverlap;
        }
      }
      return diff;
    });

    return candidates;
  }

  /**
   * Rank all FAQs against the input question using two-pass TF-IDF + Cosine Similarity.
   */
  public rankMatches(rawQuestion: string): {
    tokens: string[];
    candidates: MatchCandidate[];
  } {
    // Pass 1: exact normalized + stemmed matching without fuzzy mutation
    const exactTokens = preprocessText(rawQuestion, { enableSpellCheck: false });
    const exactCandidates = this.rankWithTokens(exactTokens);
    const exactTop = exactCandidates[0];

    if (exactTop && exactTop.similarityScore >= this.similarityThreshold) {
      return { tokens: exactTokens, candidates: exactCandidates };
    }

    // Pass 2: safe typo-tolerant matching when Pass 1 falls below threshold
    const spellCheckedTokens = preprocessText(rawQuestion, {
      vocabulary: this.vocabulary,
      stemVocabulary: this.stemVocabulary,
      enableSpellCheck: true,
    });
    const spellCandidates = this.rankWithTokens(spellCheckedTokens);
    const spellTop = spellCandidates[0];

    if (
      spellTop &&
      (!exactTop || spellTop.similarityScore > exactTop.similarityScore)
    ) {
      return { tokens: spellCheckedTokens, candidates: spellCandidates };
    }

    return { tokens: exactTokens, candidates: exactCandidates };
  }

  /**
   * Match a user question against the FAQ knowledge base.
   * Returns the top FAQ answer only if similarity >= configured threshold.
   */
  public match(rawQuestion: string): MatchResult {
    const trimmed = typeof rawQuestion === 'string' ? rawQuestion.trim() : '';
    if (!trimmed) {
      return {
        matched: false,
        answer: this.fallbackMessage,
        matchedQuestion: null,
        category: null,
        faqId: null,
        similarityScore: 0,
        threshold: this.similarityThreshold,
        preprocessedTokens: [],
        suggestions: this.getDefaultSuggestions(3),
      };
    }

    const { tokens, candidates } = this.rankMatches(trimmed);
    const top = candidates[0];

    if (!top || top.similarityScore < this.similarityThreshold) {
      const roundedScore = top ? Number(top.similarityScore.toFixed(4)) : 0;
      const related = candidates
        .filter((c) => c.similarityScore > 0.08)
        .slice(0, 3)
        .map((c) => ({
          id: c.faq.id,
          category: c.faq.category,
          question: c.faq.question,
        }));

      return {
        matched: false,
        answer: this.fallbackMessage,
        matchedQuestion: null,
        category: null,
        faqId: null,
        similarityScore: roundedScore,
        threshold: this.similarityThreshold,
        preprocessedTokens: tokens,
        suggestions: related.length > 0 ? related : this.getDefaultSuggestions(3),
      };
    }

    // Provide up to 3 related follow-up questions from the same category
    const followUps = this.faqs
      .filter((f) => f.category === top.faq.category && f.id !== top.faq.id)
      .slice(0, 3)
      .map((f) => ({
        id: f.id,
        category: f.category,
        question: f.question,
      }));

    return {
      matched: true,
      answer: top.faq.answer,
      matchedQuestion: top.faq.question,
      category: top.faq.category,
      faqId: top.faq.id,
      similarityScore: Number(top.similarityScore.toFixed(4)),
      threshold: this.similarityThreshold,
      preprocessedTokens: tokens,
      suggestions: followUps,
    };
  }

  public getDefaultSuggestions(limit = 6, category?: string): Array<{
    id: string;
    category: string;
    question: string;
  }> {
    if (category && category.toLowerCase() !== 'all') {
      return this.faqs
        .filter((f) => f.category.toLowerCase() === category.toLowerCase())
        .slice(0, limit)
        .map((f) => ({
          id: f.id,
          category: f.category,
          question: f.question,
        }));
    }

    const seenCategories = new Set<string>();
    const picked: Array<{ id: string; category: string; question: string }> = [];

    for (const faq of this.faqs) {
      if (!seenCategories.has(faq.category)) {
        seenCategories.add(faq.category);
        picked.push({
          id: faq.id,
          category: faq.category,
          question: faq.question,
        });
      }
      if (picked.length >= limit) break;
    }

    return picked;
  }

  public getSuggestionsByCategory(perCategory = 3): Record<
    string,
    Array<{ id: string; category: string; question: string }>
  > {
    const grouped: Record<
      string,
      Array<{ id: string; category: string; question: string }>
    > = {};

    for (const faq of this.faqs) {
      if (!grouped[faq.category]) {
        grouped[faq.category] = [];
      }
      if (grouped[faq.category].length < perCategory) {
        grouped[faq.category].push({
          id: faq.id,
          category: faq.category,
          question: faq.question,
        });
      }
    }

    return grouped;
  }
}
