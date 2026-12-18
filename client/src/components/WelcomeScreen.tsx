import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { SmartFaqLogo } from '../assets/SmartFaqLogo';
import type { SuggestionItem } from '../types/chat';

interface WelcomeScreenProps {
  suggestions: SuggestionItem[];
  categorySuggestions: Record<string, SuggestionItem[]>;
  categories: string[];
  faqCount: number;
  isLoadingSuggestions: boolean;
  onSelectQuestion: (question: string) => void;
  onBrowseFaqs: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/smartfaq_assistant_hero_1797483884911.jpg';

export function WelcomeScreen({
  suggestions,
  categorySuggestions,
  categories,
  faqCount,
  isLoadingSuggestions,
  onSelectQuestion,
  onBrowseFaqs,
}: WelcomeScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [activeTopic, setActiveTopic] = useState<string>('Popular');

  const displayedSuggestions =
    activeTopic === 'Popular'
      ? suggestions
      : categorySuggestions[activeTopic] ?? suggestions;

  return (
    <div className="flex-1 overflow-y-auto smartfaq-scroll px-4 sm:px-8 py-6 sm:py-10">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Hero welcome card */}
        <section className="glass-card rounded-2xl p-6 sm:p-8 shadow-2xl shadow-blue-950/40">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4">
              <p className="text-xs font-medium text-cyan-300 tracking-wide">
                TF-IDF &amp; Cosine Similarity Assistant
              </p>

              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-balance gradient-heading">
                Your College Questions, Answered Instantly.
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                SmartFAQ analyzes your question using natural language preprocessing, Porter
                stemming, and TF-IDF cosine similarity to surface accurate answers across
                admissions, courses, fees, exams, scholarships, placements, hostel, transport, and
                campus support.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBrowseFaqs}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-100 bg-slate-800/80 border border-slate-700/80 hover:border-blue-400/50 hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer whitespace-nowrap"
                >
                  Browse {faqCount > 0 ? `${faqCount} ` : ''}College FAQs
                </button>
                <span className="text-xs text-slate-400">
                  {categories.length > 0 ? categories.length : 16} campus categories · Typo-tolerant
                  NLP matching
                </span>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-700/50 bg-slate-900/80">
                {!imgError ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="SmartFAQ crystalline neural lattice floating above an open academic book"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-900 p-6 text-center">
                    <SmartFaqLogo className="w-14 h-14" />
                    <span className="text-xs font-medium text-slate-300">
                      SmartFAQ Academic Knowledge Engine
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Suggested questions with per-category selector */}
        <section aria-label="Suggested college questions" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-semibold text-slate-100">
              Suggested Questions
            </h2>
            <span className="text-xs text-slate-400">
              Select a category or click any question to ask
            </span>
          </div>

          {categories.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter suggested questions by category"
              className="flex items-center gap-1.5 overflow-x-auto smartfaq-scroll pb-1"
            >
              {['Popular', ...categories].map((topic) => {
                const isActive = activeTopic === topic;
                return (
                  <button
                    key={topic}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => setActiveTopic(topic)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm'
                        : 'text-slate-300 bg-slate-900/60 border border-slate-800/80 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          )}

          {isLoadingSuggestions ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="glass-card rounded-xl p-4 h-28 animate-pulse bg-slate-800/40"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {displayedSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectQuestion(item.question)}
                  className="group glass-card-interactive rounded-xl p-4 text-left flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-cyan-300/90">
                      {item.category}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 transition-colors shrink-0" />
                  </div>
                  <p className="text-sm font-medium text-slate-100 leading-snug group-hover:text-white">
                    {item.question}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
