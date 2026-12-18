import { RefreshCw } from 'lucide-react';
import type { HealthStatus } from '../types/chat';

interface AboutPanelProps {
  health: HealthStatus | null;
  healthError: string | null;
  onRefreshHealth: () => void;
  onBackToChat: () => void;
}

const PIPELINE_STEPS = [
  {
    title: '01. Text Normalization & Tokenization',
    detail:
      'Converts incoming student questions to lowercase, strips punctuation noise, normalizes campus abbreviations (such as UG, PG, CGPA, B.Tech), and splits text using Natural WordTokenizer.',
  },
  {
    title: '02. Stopword Filtering & Typo Tolerance',
    detail:
      'Removes English stopwords and conversational filler terms, then evaluates out-of-vocabulary words against the FAQ domain vocabulary using Levenshtein and Jaro-Winkler distance.',
  },
  {
    title: '03. Porter Stemming',
    detail:
      'Reduces inflected words to canonical stems with Natural PorterStemmer so variations like admissions/admitted or scholarships/scholarship align cleanly.',
  },
  {
    title: '04. TF-IDF Vectorization & Cosine Similarity',
    detail:
      'Builds L2-normalized TF-IDF document vectors via Natural TfIdf and computes exact cosine similarity against the query vector, enforcing a configurable confidence threshold before answering.',
  },
];

export function AboutPanel({
  health,
  healthError,
  onRefreshHealth,
  onBackToChat,
}: AboutPanelProps) {
  return (
    <div className="flex-1 overflow-y-auto smartfaq-scroll px-4 sm:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-4">
          <p className="text-xs font-medium text-cyan-300">
            CodeAlpha Artificial Intelligence Internship Project
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            About SmartFAQ
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            SmartFAQ is a full-stack college inquiry assistant built with React, TypeScript, Express,
            and the Natural NLP library. Instead of hardcoded keyword rules or external LLM APIs,
            every response is retrieved through a mathematical TF-IDF and cosine similarity pipeline.
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Note: All answers in the knowledge base represent illustrative sample college policies
            for demonstration and evaluation purposes.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBackToChat}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white gradient-action cursor-pointer whitespace-nowrap"
            >
              Return to Assistant
            </button>
          </div>
        </div>

        {/* Live backend diagnostics */}
        <section className="glass-card rounded-2xl p-6 space-y-4" aria-label="Backend status">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-white">
              NLP Engine Diagnostics
            </h2>
            <button
              type="button"
              onClick={onRefreshHealth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check Health</span>
            </button>
          </div>

          {healthError ? (
            <p className="text-sm text-rose-300">
              Backend unreachable: {healthError}
            </p>
          ) : health ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="block text-xs text-slate-400">Indexed FAQs</span>
                <span className="font-mono-tabular text-2xl font-bold text-white mt-1 block">
                  {health.faqCount}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="block text-xs text-slate-400">Categories</span>
                <span className="font-mono-tabular text-2xl font-bold text-cyan-300 mt-1 block">
                  {health.categoriesCount}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="block text-xs text-slate-400">Confidence Threshold</span>
                <span className="font-mono-tabular text-2xl font-bold text-violet-300 mt-1 block">
                  {Math.round(health.similarityThreshold * 100)}%
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Loading engine status...</p>
          )}
        </section>

        {/* NLP Pipeline steps */}
        <section className="space-y-3" aria-label="NLP matching pipeline">
          <h2 className="font-display text-base font-semibold text-white px-1">
            How Question Matching Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PIPELINE_STEPS.map((step) => (
              <div key={step.title} className="glass-card rounded-2xl p-5 space-y-2">
                <h3 className="font-display text-sm font-semibold text-cyan-200">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
