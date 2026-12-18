import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { TfidfFaqMatcher, type FaqItem } from './nlp/tfidfMatcher.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function loadFaqDataset(): FaqItem[] {
  const dataPath = path.resolve(__dirname, 'data', 'faqs.json');
  const raw = fs.readFileSync(dataPath, 'utf-8');
  const parsed = JSON.parse(raw) as FaqItem[];
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('FAQ dataset is empty or invalid.');
  }
  return parsed;
}

export interface CreateAppOptions {
  similarityThreshold?: number;
}

export function createApiApp(options: CreateAppOptions = {}) {
  const app = express();
  const faqs = loadFaqDataset();

  const envThreshold = process.env.SIMILARITY_THRESHOLD
    ? Number.parseFloat(process.env.SIMILARITY_THRESHOLD)
    : undefined;
  const threshold =
    options.similarityThreshold ??
    (envThreshold !== undefined && Number.isFinite(envThreshold) ? envThreshold : 0.33);

  const matcher = new TfidfFaqMatcher(faqs, { similarityThreshold: threshold });

  app.use(cors());
  app.use(express.json({ limit: '64kb' }));

  // Handle malformed JSON request bodies cleanly
  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: 'SmartFAQ API',
      faqCount: faqs.length,
      categoriesCount: matcher.getCategories().length,
      similarityThreshold: matcher.getThreshold(),
      timestamp: new Date().toISOString(),
    });
  });

  // Return all FAQs (with optional ?category=... and ?q=... filtering)
  app.get('/api/faqs', (req: Request, res: Response) => {
    const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const queryParam = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    let filtered = faqs;

    if (categoryParam && categoryParam.toLowerCase() !== 'all') {
      filtered = filtered.filter(
        (item) => item.category.toLowerCase() === categoryParam.toLowerCase(),
      );
    }

    if (queryParam) {
      filtered = filtered.filter(
        (item) =>
          item.question.toLowerCase().includes(queryParam) ||
          item.answer.toLowerCase().includes(queryParam) ||
          item.category.toLowerCase().includes(queryParam) ||
          (item.keywords ?? []).some((kw) => kw.toLowerCase().includes(queryParam)),
      );
    }

    res.status(200).json({
      faqs: filtered.map(({ id, category, question, answer, keywords }) => ({
        id,
        category,
        question,
        answer,
        keywords: keywords ?? [],
      })),
      categories: matcher.getCategories(),
      total: filtered.length,
    });
  });

  // Return suggested starter questions and per-category suggestions
  app.get('/api/suggestions', (req: Request, res: Response) => {
    const rawLimit = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : 6;
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 20) : 6;
    const categoryParam =
      typeof req.query.category === 'string' ? req.query.category.trim() : undefined;

    res.status(200).json({
      suggestions: matcher.getDefaultSuggestions(limit, categoryParam),
      byCategory: matcher.getSuggestionsByCategory(3),
    });
  });

  // Match user question via TF-IDF + Cosine Similarity
  app.post('/api/chat', (req: Request, res: Response) => {
    const { question } = (req.body ?? {}) as { question?: unknown };

    if (typeof question !== 'string') {
      res.status(400).json({
        error: 'The "question" field is required and must be a text string.',
      });
      return;
    }

    const trimmed = question.trim();
    if (!trimmed) {
      res.status(400).json({
        error: 'Please enter a valid non-empty question before sending.',
      });
      return;
    }

    if (trimmed.length > 500) {
      res.status(400).json({
        error: 'Question is too long. Please keep your question under 500 characters.',
      });
      return;
    }

    const result = matcher.match(trimmed);

    res.status(200).json({
      matched: result.matched,
      answer: result.answer,
      matchedQuestion: result.matchedQuestion,
      category: result.category,
      faqId: result.faqId,
      similarityScore: result.similarityScore,
      threshold: result.threshold,
      suggestions: result.suggestions,
      timestamp: new Date().toISOString(),
    });
  });

  return { app, matcher, faqs };
}
